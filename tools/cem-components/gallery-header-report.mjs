// Validate the observations independently of whether early Tab found a usable target.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const trials = Number(process.argv[3] ?? 2);
assert.ok(Number.isInteger(trials) && trials > 0 && trials <= 10);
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
    return node.visible && node.hit && (node.text || node.glyph) ? 'visible' : 'other';
}

function audit(row) {
    const { events, route } = row;
    assert.deepEqual(row.errors, []);
    const response = checkDelivery(row);
    const of = type => events.filter(e => e.type === type);
    assert.deepEqual(of('dispatch').map(e => e.key), dispatches[route]);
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
    assert.equal(theme[0].text, '');
    assert.ok(response <= definition && link[0].at <= empty.at && empty.at <= restored.at);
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
        captureFromDefinition: ms(empty.at - definition),
        linkEmpty: ms(restored.at - empty.at),
        themeEmpty: ms(glyph.at - theme[0].at),
        firstBoundFrameFromInsertion: ms(bound.at - theme[0].at),
        requests: row.requests.length,
    };
}

for (const engine of ['chromium', 'firefox']) for (const delivery of ['source', 'packed']) {
    for (const gallery of ['slider', 'action']) for (const route of Object.keys(dispatches)) {
        for (let trial = 1; trial <= (route === 'settled' ? 1 : trials); trial++) {
            const name = [engine, delivery, gallery, route, trial].join('-');
            const row = JSON.parse(await readFile(join(process.argv[2], name + '.json'), 'utf8'));
            assert.deepEqual([row.engine, row.delivery, row.gallery, row.route, row.trial],
                [engine, delivery, gallery, route, trial]);
            try { rows.push({ name, ...audit(row) }); }
            catch (error) { throw new Error(name, { cause: error }); }
        }
    }
}
const count = key => rows.reduce((tally, row) => {
    if (row[key] != null) tally[row[key]] = (tally[row[key]] ?? 0) + 1;
    return tally;
}, {});
console.log(JSON.stringify({ visits: rows.length, link: count('linkFocus'), theme: count('themeFocus'), rows }, null, 2));
