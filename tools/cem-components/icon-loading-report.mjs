// Characterize actual outcomes. A matched failure is evidence against
// adoption, even when both controls receive the intended keyboard sequence.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, fallbackPath, key } from './icon-loading-cases.mjs';
import { source, icon, button } from './icon-source-cases.mjs';

const [directory, linkRepeat] = process.argv.slice(2);
const styleKeys = new Map();
const blockedLink = ({ kind, policy }, mode) => kind === 'link' &&
    (policy === 'allowed' || (policy === 'denied' && mode === 'packed'));
const versions = {};
const totals = { pairs: 0, earlySkips: 0, applicationLinkRefusals: 0, deniedWithoutTransport: 0, tooltipEscapes: 0, linkActivations: 0 };
const counts = () => ({ loaded: 0, zeroAtInsertion: 0, zeroAtSuccessfulInsertion: 0, trustedClicks: 0,
    slow: {}, missing: {}, denied: {} });
const outcomes = { packed: counts(), candidate: counts() };
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);
const positive = size => size?.every(n => n > 0);
const empty = size => size?.every(n => n === 0);

function reads({ mode, test, result, trace }) {
    const { profile, policy, iconPath, path } = test;
    const { samples, transport, attempts, events, declarations, hosts } = result;
    const packed = mode === 'packed';
    const application = ['allowed', 'denied'].includes(policy);
    const denied = policy === 'denied';
    const missing = policy === 'missing';
    const unavailable = missing || denied;
    const projected = profile === 'projected';
    const blocked = blockedLink(test, mode);
    const paths = blocked && packed ? [path] : [path, iconPath];
    if (!blocked && packed && unavailable) paths.push(fallbackPath);
    const records = paths.map((url, i) => {
        const entry = { path: url, authorizedTransport: application };
        if (!i || !unavailable) entry.resolved = url;
        else entry.error = denied ? ['NotAllowedError', 'Application network operation denied']
            : ['Error', 'HTTP 404 for http://127.0.0.1' + url];
        return entry;
    });
    if (projected) {
        const url = source('cem-tooltip');
        records.unshift({ path: url, authorizedTransport: false, resolved: url });
    }
    check(attempts, records);
    const actual = denied ? [path] : paths;
    check(events.filter(e => e[0] === 'hop'), application ? actual.map(url => ['hop', url, 'GET', 'omit']) : []);
    const expected = [];
    for (const url of actual) {
        expected.push(['request', url]);
        if ((policy === 'early' && url === path) || (policy === 'slow' && url === iconPath)) {
            expected.push(['hold', url]);
            for (const [stage, state] of Object.entries(samples)) {
                if (stage === 'held' || stage.startsWith('pending')) check(state.transportLength, expected.length);
            }
            expected.push(['release', url]);
        }
        expected.push(['response', url, missing && url !== path ? 404 : 200]);
    }
    check(transport, expected);
    check(samples.settled.transportLength, expected.length);
    if (denied && paths.includes(iconPath)) totals.deniedWithoutTransport++;
    const defined = packed || !unavailable;
    const root = [button, defined, defined ? [] : ['fixture.dependency_unavailable']];
    const child = [icon, !unavailable, unavailable ? ['cem-element.src_load_failed'] : []];
    check(declarations, packed && !blocked ? [child, root] : [root]);
    const renderFailure = 'cem-element.processing_host_render_failed';
    if (blocked) {
        totals.applicationLinkRefusals++;
        check(result.hostDiagnostics, [[renderFailure, 'Unmanaged browser network load in application output']]);
    }
    check(hosts, [...(projected ? [['cem-tooltip', []]] : []),
        [button, blocked ? [renderFailure] : []], ...(defined && !blocked ? [[icon, []]] : [])]);
    if (!packed) {
        const measured = trace.filter(e => [button, icon].includes(e.tag));
        check(measured.filter(e => e.phase === 'publish').map(e => e.tag), defined ? [icon, button] : []);
        check(measured.filter(e => e.phase === 'handle').map(e => [e.from, e.tag]), defined ? [[button, icon]] : []);
        check(measured.filter(e => e.phase === 'settled').map(e => e.diagnostics), [child[2]]);
    }
}

function keyboard({ mode, test, result }) {
    const { samples: s, events, forced, density, zone } = result;
    const { kind, policy, profile } = test;
    const packed = mode === 'packed', link = kind === 'link', projected = kind === 'projected';
    const slow = policy === 'slow', early = policy === 'early';
    const failed = ['missing', 'denied'].includes(policy);
    const override = projected || profile === 'forced';
    const count = outcomes[mode];
    const blocked = blockedLink(test, mode);
    check([forced, density, zone], [profile === 'forced', 'super-compact', '0px']);
    check([s.before.active, s.before.id], ['before', null]);
    const insertions = events.filter(e => e[0] === 'insert').map(e => e[1]);
    check(insertions.length, !blocked && (packed || !failed) ? 1 : 0);
    if (empty(insertions[0]?.size)) {
        count.zeroAtInsertion++;
        if (!failed) count.zeroAtSuccessfulInsertion++;
    }
    const stages = ['before'];
    const clicks = [];
    function exercise(stage, available, glyph) {
        const state = s[stage];
        stages.push(stage);
        check([state.active, state.named], available ? ['control', 1] : ['after', 0]);
        const from = events.findIndex(e => e[0] === 'stage' && e[1] === stages.at(-2));
        const to = events.findIndex(e => e[0] === 'stage' && e[1] === stage);
        const route = events.slice(from + 1, to);
        check(route.filter(e => e[0] === 'keydown').map(e => e.slice(1, 4)), [['before', 'Tab', true]]);
        const focus = route.find(e => e[0] === 'focusin');
        assert.ok(focus, id);
        check(focus.slice(1, 5), [state.active, null, true, state.id]);
        check(focus[5], state.size);
        check(state.defined, blocked ? (packed ? [button] : [button, icon]) :
            glyph ? [button, icon] : available ? [button] : []);
        if (!glyph && !early && !blocked) {
            const outcome = !available ? 'skipped' : empty(state.size) ? 'zero' : 'visible';
            count[policy][outcome] = (count[policy][outcome] ?? 0) + 1;
        }
        if (!available) {
            check([state.id, state.size, state.glyphSize], [null, null, null]);
            if (projected) check(state.tooltip, ['Opens details', false]);
            return;
        }
        check([state.id, state.element, state.label, state.focusVisible],
            [insertions[0].id, link ? 'a' : 'button', projected ? null : 'Inspect', true]);
        const expectedText = [glyph && '◐', (projected || (glyph && kind === 'label')) && 'Inspect'].filter(Boolean);
        check(state.text.replace(/\s/g, ''), expectedText.join(''));
        if (forced) {
            check(state.outline[0], 'solid');
            assert.ok(parseFloat(state.outline[1]) > 0 && state.outline[2] !== 'rgba(0, 0, 0, 0)', id);
        }
        if (glyph || projected) assert.ok(positive(state.size), id);
        else check(state.size, [0, 0]);
        if (glyph) {
            count.loaded++;
            check(state.glyph, '◐');
            assert.ok(positive(state.glyphSize), id);
            check(state.glyphFont, override ? '24px' : '16px');
            if (override) check(state.iconSize, '1.5rem');
        } else check(state.glyphSize, null);
        if (projected) {
            check([state.description, state.tooltip], [true, ['Opens details', true]]);
            const escape = stage + '-escape';
            stages.push(escape);
            check([s[escape].active, s[escape].id, s[escape].tooltip], ['control', state.id, ['Opens details', false]]);
            totals.tooltipEscapes++;
        }
        for (const key of link ? ['enter'] : ['enter', 'space']) {
            const after = stage + '-' + key;
            stages.push(after);
            check(s[after].id, state.id);
            if (link) {
                check(s[after].hash, '#destination');
                totals.linkActivations++;
            } else check(s[after].active, 'control');
            const from = events.findIndex(e => e[0] === 'stage' && e[1] === stages.at(-2));
            const to = events.findIndex(e => e[0] === 'stage' && e[1] === after);
            const action = events.slice(from + 1, to).filter(e => ['keydown', 'keyup', 'click'].includes(e[0]));
            const value = key === 'enter' ? 'Enter' : ' ';
            check(action.map(e => [e[0], e[2]]), key === 'enter'
                ? [['keydown', value], ['click', null], ['keyup', value]]
                : [['keydown', value], ['keyup', value], ['click', null]]);
            check(action.find(e => e[0] === 'click').slice(1, 5), ['control', null, true, state.id]);
            clicks.push(state.id);
        }
    }
    if (slow || early) {
        stages.push('held');
        check(s.held.active, 'before');
        exercise('pending', slow && packed, false);
        if (early) totals.earlySkips++;
        if (slow && packed) check(s.settled.id, s.pending.id);
        check(s.reverse.active, 'before');
    }
    stages.push('settled');
    if (slow || early) stages.push('reverse');
    if (!link || s.pending?.active !== 'control') {
        check(s.settled.active, early || (slow && !packed) ? 'after' : slow ? 'control' : 'before');
    }
    exercise('ready', !blocked && (packed || !failed), !blocked && !failed);
    // The transformed button template has a distinct cache key. Verify each
    // template against its own normal run and the common icon independently.
    const styles = s.ready.styles.filter(([, tag]) => tag !== 'cem-tooltip');
    const owners = blocked ? [button] : failed ? (packed ? [button] : []) :
        packed ? [icon, button] : [button, button];
    check(styles.map(([, tag]) => tag), owners);
    const names = blocked || failed ? [mode] : packed ? [icon, mode] : [mode, icon];
    styles.forEach(([node, , key], i) => {
        assert.ok(node && key, id);
        if (!styleKeys.has(names[i])) styleKeys.set(names[i], key);
        check(key, styleKeys.get(names[i]));
    });
    check(s.next.styles, s.ready.styles);
    stages.push('next');
    if (s.ready.id && !link) check(s.next.active, 'after');
    check(events.filter(e => e[0] === 'click').map(e => e[4]), clicks);
    assert.ok(events.filter(e => ['keydown', 'keyup', 'click', 'focusin'].includes(e[0])).every(e => e[3]), id);
    count.trustedClicks += clicks.length;
    check(events.filter(e => e[0] === 'stage').map(e => e[1]), stages);
    check(Object.keys(s), stages);
}

for (const engine of ['chromium', 'firefox']) for (const test of cases) {
    const pair = [];
    for (const mode of ['packed', 'candidate']) {
        id = key(engine, mode, test);
        const folder = test.kind === 'link' && linkRepeat ? linkRepeat : directory;
        const row = JSON.parse(await readFile(join(folder, id + '.json'), 'utf8'));
        assert.ok(row.version, id);
        versions[engine] ??= row.version;
        check([row.engine, row.version, row.mode, row.test, row.errors], [engine, versions[engine], mode, test, []]);
        if (linkRepeat && test.kind === 'link') {
            // Validate the retained first run separately. Two reverse Tabs
            // reached the link itself after fragment navigation.
            const original = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
            const { hostDiagnostics, ...repeat } = row.result;
            if (mode === 'packed' && test.policy === 'slow') {
                const raw = original.result;
                check(original.errors, []);
                check(raw.transport, repeat.transport);
                check(raw.attempts, repeat.attempts);
                for (const stage of ['before', 'held', 'pending', 'pending-enter', 'settled']) {
                    check(raw.samples[stage], repeat.samples[stage]);
                }
                check([raw.samples.reverse.active, raw.samples.ready.active], ['control', 'after']);
                check(raw.events.filter(e => e[0] === 'click').length, 1);
            } else check(original, { ...row, result: repeat });
        }
        reads(row);
        keyboard(row);
        pair.push(row.result.samples.ready);
    }
    const [a, b] = pair;
    if (b.id) {
        for (const field of ['text', 'label', 'glyph', 'iconSize', 'description', 'tooltip']) check(b[field], a[field]);
        for (const field of ['size', 'glyphSize']) {
            assert.ok(b[field].every((n, i) => Math.abs(n - a[field][i]) < 0.01), id);
        }
        check(b.styles.length, a.styles.length);
    }
    totals.pairs++;
}
check(new Set(styleKeys.values()).size, 3);
console.log(JSON.stringify({ versions, totals, outcomes }, null, 2));
