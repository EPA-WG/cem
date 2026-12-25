// Validate the observations independently of whether early Tab found a usable target.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { auditOrder } from './gallery-header-order.mjs';
import { activationRoutes, auditActivation, dropdownRoutes } from './gallery-header-activation.mjs';

const trials = Number(process.argv[3] ?? 2);
assert.ok(Number.isInteger(trials) && trials > 0 && trials <= 10);
const baseline = process.argv[4];
const activation = process.argv.includes('--activation');
const earlier = process.argv.includes('--page-dropdown');
const dropdownFirst = process.argv.includes('--dropdown-first');
const ordered = earlier || dropdownFirst;
const [priorActivation, priorNavigation] = process.argv.slice(5).filter(arg => !arg.startsWith('--'));
if (ordered) assert.ok(priorActivation && priorNavigation, 'supply both reference trace directories');
const rows = [];
const dispatches = { pair: ['link'], theme: ['link', 'theme'], upgrade: ['upgrade'], settled: [] };
const zero = node => node?.width === 0 && node.height === 0;
const ms = value => Math.round(value * 10) / 10;

function checkDelivery({ delivery, gallery, requests, resources, declarations }) {
    const prefix = delivery === 'source' ? '/packages/' : '/node_modules/@epa-wg/';
    assert.ok(requests.every(path => path.startsWith(prefix)));
    assert.deepEqual(resources.map(([path]) => path).sort(), [...requests].sort());
    assert.ok(resources.every(([, start, end]) => start >= 0 && end >= start));
    const icon = resources.find(([path]) => path === prefix + 'cem-components/src/components/cem-icon/cem-icon.xhtml');
    assert.ok(icon);
    const owners = {};
    for (const tag of ['cem-icon', 'cem-icon-button']) {
        const nodes = declarations.filter(n => n.tag === tag);
        assert.equal(nodes.length, tag === 'cem-icon' ? 8 : gallery === 'slider' ? 3 : 2);
        const accepted = nodes.filter(n => !n.diagnostics.length);
        assert.equal(accepted.length, 1);
        owners[tag] = accepted[0].owner;
        for (const node of nodes) {
            if (node !== accepted[0]) assert.deepEqual(node.diagnostics, ['cem-element.registry_same_scope_duplicate']);
        }
    }
    assert.equal(owners['cem-icon'], 'cem-icon-button');
    if (gallery === 'slider') assert.ok(declarations.some(n => n.owner === owners['cem-icon-button']
        && n.src.startsWith('@epa-wg/cem-components/')));
    else assert.equal(owners['cem-icon-button'], 'cem-gallery-page');
    return icon[2];
}

function checkReady({ link, theme }) {
    assert.ok(link.text && link.glyph === '⌂' && theme.glyph === '◐' && theme.bound);
    for (const node of [link, theme]) {
        assert.ok(node.visible && node.hit && node.enabled && !node.inert);
        assert.equal(node.density, 'super-compact');
        assert.equal(node.zone, '0px');
        assert.equal(node.minHeight, '0px');
        assert.equal(node.height, node === link ? 19 : 16);
        assert.ok(Math.abs(node.width - (node === link ? 104.1 : 14)) < 0.1);
    }
}

function classify(event, key) {
    if (event.target !== key) return event[key] ? 'skipped' : 'absent';
    const node = event[key];
    assert.ok(node.focused && node.ring && node.enabled && !node.inert);
    assert.equal(node.name, key === 'link' ? 'Component playground' : 'Change theme');
    if (zero(node)) {
        assert.ok(!node.visible && !node.hit && !node.text && !node.glyph);
        return 'zero';
    }
    return node.visible && node.hit && (node.text || node.glyph || node.literal) ? 'visible' : 'other';
}

// Compare only matching documents. A skipped Tab is a finding even when
// every sample of the control after attachment is visible.
function compare(row, original) {
    assert.equal(row.fallback, true);
    assert.ok(!original.fallback);
    assert.equal(activationRoutes[row.route] ?? row.route, original.route);
    for (const key of ['engine', 'version', 'delivery', 'gallery', 'trial', 'declarations']) {
        assert.deepEqual(row[key], original[key]);
    }
    const expectedRequests = [...original.requests];
    if (row.earlier) {
        const dropdown = expectedRequests.filter(path => path.endsWith('/cem-dropdown/cem-dropdown.xhtml'));
        assert.equal(dropdown.length, 1);
        expectedRequests.push(...dropdown);
    }
    assert.deepEqual([...row.requests].sort(), expectedRequests.sort());
    const previous = audit(original);
    for (const key of ['link', 'theme']) {
        const link = key === 'link';
        const final = original.events.at(-1)[key];
        const initial = link ? original.events.find(e => e.link?.text && !e.link.glyph)?.link : final;
        let attached = false, enhanced = false;
        for (const event of row.events) {
            const mutation = event.type === 'dom' && event.key === key;
            if (!mutation && !(key in event)) continue;
            const node = mutation ? event.sample : event[key];
            if (!node) {
                assert.ok(!attached && !mutation, 'lost ' + key);
                continue;
            }
            if (mutation) assert.equal(node.id, event.node);
            if (!attached) assert.ok(!node.glyph, 'missing initial fallback');
            if (enhanced) assert.ok(node.glyph, 'lost enhanced glyph');
            attached = true;
            enhanced = !!node.glyph;
            assert.ok(node.hit && node.visible && node.enabled && !node.inert);
            for (const prop of ['density', 'minHeight', 'zone', 'name', 'height']) assert.equal(node[prop], final[prop]);
            // Some original visits collapsed before a text-only frame.
            // Both browsers measured the plain link within 0.1px of 90.
            const expectedWidth = enhanced ? final.width : initial?.width ?? 90;
            assert.ok(Math.abs(node.width - expectedWidth) < 0.1);
            assert.equal(node.glyph, enhanced ? final.glyph : null);
            assert.equal(node.glyphs, link && !enhanced ? 0 : 1);
            assert.equal(node.independent, link);
            assert.equal(node.text, link);
            assert.equal(node.literal, link || enhanced ? null : '◐');
            if (!link) assert.equal(node.literalHidden, 'true');
        }
        const frames = row.events.filter(e => e.type === 'frame' && e[key]);
        assert.ok(attached && enhanced && row.frames[key] >= frames.length);
        assert.ok(frames.some(e => !e[key].glyph) && frames.some(e => e[key].glyph),
            'expected animation-frame observations before and after ' + key + ' handoff');
    }
    return { originalLink: previous.linkFocus, originalTheme: previous.themeFocus, frames: row.frames };
}

function audit(row) {
    const { events, route } = row;
    assert.deepEqual(row.errors, []);
    const response = checkDelivery(row);
    const of = type => events.filter(e => e.type === type);
    const reference = activationRoutes[route] ?? route;
    assert.deepEqual(of('dispatch').map(e => e.key), dispatches[reference]);
    if (activationRoutes[route]) {
        const focus = of('focusin');
        checkReady(events.at(-1));
        assert.equal(of('focusout').length, focus.length - 1);
        return {
            linkFocus: classify(focus[0], 'link'), themeFocus: classify(focus[1], 'theme'),
            ...auditActivation(row),
        };
    }
    const reverse = route === 'settled';
    const keys = reverse ? ['Tab', 'Tab', 'Shift', 'Tab'] : route === 'upgrade' ? ['Tab'] : ['Tab', 'Tab'];
    assert.deepEqual(of('keydown').map(e => e.key), keys);
    assert.deepEqual(of('keyup').map(e => e.key), reverse ? ['Tab', 'Tab', 'Tab', 'Shift'] : keys);
    assert.deepEqual(of('keydown').filter(e => e.key === 'Tab').map(e => e.shift),
        reverse ? [false, false, true] : keys.map(() => false));
    assert.equal(of('click').length, 0);
    const focus = of('focusin');
    assert.equal(focus.length, keys.filter(k => k === 'Tab').length);
    assert.equal(of('focusout').length, focus.length - 1);
    assert.ok(events.filter(e => /^(focus|key)/.test(e.type)).every(e => e.trusted));
    const [settled] = of('settled');
    assert.equal(of('settled').length, 1);
    assert.equal(events.at(-1).type, 'end');
    assert.equal(events.at(-1).active, focus.at(-1).target);
    checkReady(settled);
    checkReady(events.at(-1));
    if (reverse) {
        assert.ok(settled.at <= of('keydown')[0].at);
        assert.deepEqual(focus.map(e => e.target), ['link', 'theme', 'link']);
        for (const event of focus) {
            checkReady(event);
            assert.equal(classify(event, event.target), 'visible');
        }
    } else {
        assert.ok(focus.at(-1).at <= settled.at);
        assert.equal(settled.active, focus.at(-1).target);
    }

    const definition = of('defined').find(e => e.tag === 'cem-icon').at;
    of('dispatch').forEach((event, index) => {
        assert.ok(event.at <= of('keydown')[index].at);
        if (event.key === 'upgrade') assert.ok(definition <= event.at);
    });
    const dom = key => of('dom').filter(e => e.key === key);
    const link = dom('link'), theme = dom('theme');
    for (const changes of [link, theme]) {
        const { key, node, icon } = changes[0];
        assert.ok(node && icon && changes.every(e => e.node === node && e.icon === icon));
        assert.ok(events.every(e => !e[key] || e[key].id === node));
    }
    const empty = link.find(e => e.text === '');
    const restored = link.find(e => e.glyph && e.text.includes('Playground'));
    const glyph = theme.find(e => e.glyph);
    assert.equal(link[0].text, 'Playground');
    assert.ok(response <= definition);
    if (row.fallback) {
        assert.ok(!empty && link.every(e => e.text.includes('Playground')));
        assert.equal(theme[0].text, '◐');
    } else {
        assert.equal(theme[0].text, '');
        assert.ok(link[0].at <= empty.at && empty.at <= restored.at);
    }
    const frames = of('frame');
    assert.ok(frames.some(e => e.link?.text && e.link.glyph && e.theme?.glyph && e.theme.bound));
    const bound = frames.find(e => e.theme?.bound);
    const second = of('keydown')[1];
    return {
        linkFocus: classify(focus[0], 'link'),
        themeFocus: route === 'upgrade' ? null : classify(focus[1], 'theme'),
        absentAtSecondTab: !!second && !second.theme,
        linkZeroFrame: frames.some(e => zero(e.link)),
        themeZeroFrame: frames.some(e => zero(e.theme)),
        linkZeroWhileFocused: frames.some(e => e.link?.focused && zero(e.link)),
        themeBoundAtFocus: focus[1]?.target === 'theme' ? focus[1].theme.bound : null,
        themeBoundWhileZero: frames.some(e => e.theme?.bound && zero(e.theme)),
        responseFromInsertion: ms(response - link[0].at),
        definitionFromResponse: ms(definition - response),
        linkFocusFromResponse: ms(focus[0].at - response),
        themeFocusFromResponse: focus[1]?.target === 'theme' ? ms(focus[1].at - response) : null,
        ...(row.fallback ? {
            linkTextOnly: ms(restored.at - link[0].at),
            themeLiteralOnly: ms(glyph.at - theme[0].at),
            themeLiteralAtFocus: focus[1]?.target === 'theme' ? !!focus[1].theme.literal : null,
        } : {
            captureFromDefinition: ms(empty.at - definition),
            linkEmpty: ms(restored.at - empty.at),
            themeEmpty: ms(glyph.at - theme[0].at),
        }),
        firstBoundFrameFromInsertion: ms(bound.at - theme[0].at),
        requests: row.requests.length,
    };
}

const routes = ordered ? dropdownRoutes
    : Object.keys(activation ? activationRoutes : dispatches);
const readTrace = async (dir, name) => JSON.parse(await readFile(join(dir, name + '.json'), 'utf8'));

for (const engine of ['chromium', 'firefox']) for (const delivery of ['source', 'packed']) {
    for (const gallery of earlier ? ['action'] : ['slider', 'action']) for (const route of routes) {
        for (let trial = 1; trial <= (route.startsWith('settled') ? 1 : trials); trial++) {
            const name = [engine, delivery, gallery, route, trial].join('-');
            const row = await readTrace(process.argv[2], name);
            assert.deepEqual([row.engine, row.delivery, row.gallery, row.route, row.trial],
                [engine, delivery, gallery, route, trial]);
            try {
                assert.equal(!!row.fallback, !!baseline, 'supply the baseline directory for the fallback comparison');
                const reference = [engine, delivery, gallery, activationRoutes[route] ?? route, trial].join('-');
                assert.equal(!!row.earlier, earlier);
                assert.equal(!!row.dropdownFirst, dropdownFirst);
                const original = baseline && await readTrace(baseline, reference);
                const match = original && compare(row, original);
                const outcome = { name, ...audit(row), ...match };
                if (ordered) {
                    const prior = await readTrace(activationRoutes[route] ? priorActivation : priorNavigation, name);
                    compare(prior, original);
                    Object.assign(outcome, auditOrder(row, prior, audit(prior)));
                }
                rows.push(outcome);
            } catch (error) { throw new Error(name, { cause: error }); }
        }
    }
}
const count = key => rows.reduce((tally, row) => {
    if (row[key] != null) tally[row[key]] = (tally[row[key]] ?? 0) + 1;
    return tally;
}, {});
const comparison = ordered ? {
    popupAtInsertion: count('popupAtInsertion'), boundAtInsertion: count('boundAtInsertion'),
    priorThemeFocus: count('priorThemeFocus'), priorOpened: count('priorOpened'), opened: count('opened'),
} : activation ? {
    boundAtClick: count('boundAtClick'), opened: count('opened'), literalAtClick: count('literalAtClick'),
} : baseline && {
    originalLink: count('originalLink'), originalTheme: count('originalTheme'),
    themeBoundAtFocus: count('themeBoundAtFocus'), themeLiteralAtFocus: count('themeLiteralAtFocus'),
};
console.log(JSON.stringify({
    visits: rows.length, link: count('linkFocus'), theme: count('themeFocus'), ...comparison, rows,
}, null, 2));
