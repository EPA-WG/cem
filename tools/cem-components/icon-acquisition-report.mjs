// Compare only matched pairs. Historical characterization reports stay independent.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key } from './icon-acquisition-cases.mjs';

const directory = process.argv[2];
const icon = 'cem-icon', button = 'cem-icon-button';
const tags = [icon, button];
const duplicate = 'cem-element.registry_same_scope_duplicate';
const base = 'http://127.0.0.1/node_modules/@epa-wg/cem-components/';
const url = tag => base + (tag.startsWith('cem-gallery-') ? 'dist/' + tag : 'src/components/' + tag + '/' + tag) + '.xhtml';
const totals = { pairs: 0, controls: 0, reversed: 0, shared: 0, handles: 0, late: 0, challenges: 0,
    packedDuplicates: 0, packedLateRefusals: 0 };
const versions = {};
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);
const style = (snapshot, tag) => {
    const matches = snapshot.styles.filter(s => s.tag === tag);
    check(matches.length, 1);
    const [node] = matches;
    assert.ok(node.id && node.key && node.owner, id);
    return node;
};
const firstKind = order => order === 'automatic-first' || order === 'explicit-fast' ? 'automatic' : 'explicit';

function inspectTrace(trace, { target, layout, order }) {
    const phases = (phase, tag) => trace.filter(e => e.phase === phase && (!tag || e.tag === tag));
    const consumers = target === button ? ['cem-nav', 'cem-theme-switch', 'cem-gallery-page', 'cem-gallery-nav'] :
        layout.startsWith('cem-gallery-') ? [layout, 'cem-theme-switch'] : [];
    const edges = new Map([[button, icon], ...consumers.map(t => [t, button])]);
    // Theme may still be loading unrelated popup declarations at capture.
    // Require every reservation in the measured dependency graph to settle.
    const measured = e => edges.has(e.tag) || e.tag === icon;
    const sources = phases('source').filter(measured);
    check(sources.map(e => e.tag).sort(), phases('reserve').filter(measured).map(e => e.tag).sort());
    for (const { tag, base, edge } of sources) {
        check(base, url(tag));
        const dep = edges.get(tag);
        check(edge, dep ? url(dep) + '#' + dep : null);
    }
    check(phases('handle').length, edges.size);
    check(phases('settled').length, edges.size);
    for (const entry of phases('settled')) check(entry.diagnostics, []);
    for (const tag of tags) {
        const handles = phases('handle', tag);
        const expected = tag === button ? consumers : [button];
        check(handles.map(h => h.from).sort(), [...expected].sort());
        check(handles.map(h => h.count), expected.map((_, i) => i + 1));
        check(phases('source', tag).filter(e => e.kind === 'automatic').length, expected.length);
        totals.handles += expected.length;
        const publications = phases('publish', tag);
        const initial = target === tag || layout === 'shared' ? firstKind(order)
            : tag === button && !consumers.length ? 'explicit' : 'automatic';
        check(publications.map(e => [e.kind, e.action]), initial === 'explicit' ?
            [['explicit', 'define-browser-tag']] :
            [['automatic', 'define-browser-tag'], ['explicit', 'reuse-browser-tag']]);
    }
    if (order?.endsWith('-fast')) {
        const slow = firstKind(order), fast = order.split('-')[0];
        check(phases('reserve', target).slice(0, 2).map(e => [e.kind, e.queued]), [[slow, false], [fast, true]]);
        check(phases('source', target).slice(0, 2).map(e => e.kind), [fast, slow]);
        totals.reversed++;
    }
}

async function read(engine, mode, test) {
    id = key(engine, mode, test);
    const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
    check([row.engine, row.mode, row.test, row.errors], [engine, mode, test, []]);
    assert.ok(row.version, id);
    versions[engine] ??= row.version;
    check(row.version, versions[engine]);
    const { events, first, ready, controls, challenges, final, density, zone } = row.result;
    const { layout, target, order } = test;
    const candidate = mode === 'candidate';
    const shared = layout === 'shared';
    const header = layout.startsWith('cem-gallery-');
    check([density, zone], ['super-compact', '0px']);
    check(events.filter(([step]) => step === 'ready').length, 1);
    const before = events.slice(0, events.findIndex(([step]) => step === 'ready'));
    const definitions = before.filter(([step, tag]) => step === 'defined' && tags.includes(tag)).map(e => e[1]);
    check([...definitions].sort(), tags);
    if (candidate) {
        check(definitions, tags);
        inspectTrace(row.trace, test);
        const reads = before.filter(([step]) => step.endsWith('read')).map(e => e[1]);
        const bundles = reads.filter(path => path === new URL('dist/components.xhtml', base).pathname);
        check(bundles.length, Number(!!target || test.source === 'bundle'));
        for (const tag of tags) {
            const count = reads.filter(path => path === new URL(url(tag)).pathname).length;
            check(count, tag === button && test.source === 'bundle' ? 0 : 1);
        }
        if (shared) {
            const expected = [new URL('dist/components.xhtml', base).pathname];
            if (order === 'explicit-first') expected.push(new URL(url(icon)).pathname);
            check(before.filter(([step]) => step === 'peer-read').map(e => e[1]), expected);
            totals.shared++;
        }
    }
    if (order?.endsWith('-fast')) {
        const fast = order.split('-')[0], slow = firstKind(order);
        check(before.filter(([step]) => ['held', 'returned', 'selected'].includes(step)),
            [['held', slow], ['held', fast], ['returned', fast], ['selected', fast, url(target)],
                ['returned', slow], ['selected', slow, url(target)]]);
        if (candidate) assert.ok(before.findLastIndex(e => e[0] === 'selected') < before.findIndex(e =>
            e[0] === 'defined' && e[1] === target), id);
    }
    check(!!first, !!order?.endsWith('-first'));
    if (first) {
        assert.ok(first.constructors[tags.indexOf(target)], id);
        check(first.declarations.some(d => d.label === 'explicit'), order === 'explicit-first');
        for (const tag of tags) {
            const index = tags.indexOf(tag);
            if (!first.constructors[index]) continue;
            check(first.constructors[index], ready.constructors[index]);
            // Retained styles mount on first use. Explicit-first has no hosts yet.
            if (order === 'automatic-first') check(style(first, tag).id, style(ready, tag).id);
        }
    }
    check(ready.constructors, final.constructors);
    assert.ok(ready.constructors.every(Boolean) && new Set(ready.constructors).size === 2, id);
    const failures = ready.declarations.filter(d => d.codes.length);
    for (const d of failures) {
        assert.ok(tags.includes(d.tag), id);
        check(d.codes, [duplicate]);
    }
    const packedCount = shared ? 4 : target === button ? 3 : target || header ? 2 : layout === 'siblings' ? 1 : 0;
    check(failures.length, candidate ? 0 : packedCount);
    if (!candidate) totals.packedDuplicates += failures.length;
    const expectedChallenges = [];
    for (const tag of [button, icon]) {
        const explicit = shared || tag === target || (tag === button && !header && target !== button);
        const declarations = ready.declarations.filter(d => d.tag === tag);
        check(declarations.filter(d => d.label !== 'nested').length, Number(explicit));
        for (const claim of declarations) check(claim.accepted, !claim.codes.length);
        check(declarations.filter(d => d.accepted).length, candidate ? Number(explicit) : 1);
        if (candidate) check(declarations.length, Number(explicit));
        const atReady = style(ready, tag), after = style(final, tag);
        check([after.id, after.key], [atReady.id, atReady.key]);
        const finalClaims = final.declarations.filter(d => d.tag === tag);
        check(finalClaims.filter(d => d.accepted).length, 1);
        for (const claim of finalClaims) check(claim.accepted, !claim.codes.length);
        check(finalClaims.filter(d => d.label === 'duplicate-' + tag).map(d => d.codes), [[duplicate]]);
        if (candidate) {
            const actualOwner = tag === icon && shared ? 'explicit-icon' :
                tag === target || target === button ? 'explicit' : 'requester';
            check(atReady.owner, actualOwner);
            check(after.owner, explicit ? actualOwner : 'late-' + tag);
            check(finalClaims.find(d => d.accepted).label, after.owner);
        }
        if (!explicit) {
            expectedChallenges.push({ step: 'late', tag, codes: candidate ? [] : [duplicate] });
            if (candidate) totals.late++;
            else totals.packedLateRefusals++;
        }
        expectedChallenges.push({ step: 'duplicate', tag, codes: [duplicate] });
        if (candidate) totals.challenges++;
    }
    check(challenges, expectedChallenges);
    const labels = [['button', 'Change theme', '◐']];
    if (target === button) labels.unshift(['button', 'Sections', '▴']);
    else if (layout !== 'single') labels.unshift(['a', 'Component playground', '⌂']);
    check(controls.map(c => [c.element, c.label, c.glyph]), labels);
    for (const control of controls) {
        check([control.base, control.childBase, control.codes], [url(button), url(icon), []]);
        assert.ok(control.size.length === 2 && control.size.every(v => v > 0), id);
    }
    return controls;
}

for (const engine of ['chromium', 'firefox']) {
    for (const test of cases) {
        const packed = await read(engine, 'packed', test);
        const candidate = await read(engine, 'candidate', test);
        for (const [i, control] of candidate.entries()) {
            assert.ok(control.size.every((n, j) => Math.abs(n - packed[i].size[j]) < 0.1), id);
            totals.controls++;
        }
        totals.pairs++;
    }
}
console.log(JSON.stringify({ versions, totals }, null, 2));
