// Audit candidate outcomes independently of the historical characterization
// reports. Their expected failures and diagnostics remain unchanged.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import * as admission from './registry-admission-review.mjs';
import * as remount from './registry-remount-review.mjs';

const [directory, run] = process.argv.slice(2);
const duplicate = 'registry_same_scope_duplicate', collision = 'browser_tag_collision';
const areas = ['page', 'a', 'b', 'inner'];
const inside = (a, b) => a === 'page' || a === b || (a === 'a' && b === 'inner');
const counts = {}, fallback = new Set();
let id;
async function read(group, name, mode = 'candidate') {
    id = name;
    const row = JSON.parse(await readFile(join(directory, 'registry-loader-' + group + '-' + run, name + '.json'), 'utf8'));
    assert.deepEqual([row.engine, row.mode, row.errors], [name.split('-')[0], mode, []], id);
    counts[group] = (counts[group] ?? 0) + 1;
    return row;
}
function check(diagnostics, code) {
    const entries = diagnostics.map(d => d.slice(0, 2));
    if (id.startsWith('firefox-') && entries[0]?.[1] === 'cem.processing_host.worker_startup_fallback') {
        assert.equal(entries.shift()[0], 'warning');
        fallback.add(id);
    }
    assert.deepEqual(entries, code ? [['error', 'cem-element.' + code]] : [], id);
}
function style(state, owner) {
    assert.equal(state.stable, true, id);
    assert.deepEqual([state.owner ?? null, state.count ?? state.styles, state.connected ?? state.original],
        [owner, Number(!!owner), !!owner], id);
}
const totals = { crossOwner: 0, incompatible: 0, duplicate: 0, compatible: 0 };
for (const engine of ['chromium', 'firefox']) {
    for (const test of admission.cases) {
        const row = await read('admission', admission.key(engine, 'candidate', test));
        assert.deepEqual(row.test, test, id);
        const { relation, from, to, conflict } = test;
        const { registrations, snapshots } = row.result;
        const single = relation === 'one';
        const outcome = conflict ? 'incompatible' : from !== to ? 'crossOwner' :
            single || relation === 'shared' ? 'duplicate' : 'compatible';
        totals[outcome]++;
        const admitted = outcome === 'compatible';
        check(registrations[0].diagnostics);
        check(registrations[1].diagnostics, admitted ? undefined : outcome === 'duplicate' ? duplicate :
            conflict && from === 'page' && relation === 'child' ? 'registry_inherited_collision' : collision);
        const [first, claim] = row.trace;
        assert.equal(first.action, 'define-browser-tag', id);
        assert.equal(first.effectiveOwner, from, id);
        assert.equal(!!claim.bound, admitted, id);
        if (admitted) assert.equal(claim.effectiveOwner, from, id);
        if (outcome === 'duplicate') assert.ok(claim.same && claim.action === 'reject', id);
        for (const phase of ['before', 'claimed', 'handoff', 'removed']) {
            const state = snapshots[phase];
            const owner = phase === 'removed' ? null : phase === 'handoff' ? (admitted ? 'second' : null) : 'first';
            style(state, owner);
            const groups = ['claimed', 'handoff'].includes(phase) ? ['initial', 'fresh'] : ['initial'];
            for (const group of groups) for (const name of areas) {
                const host = state[group][name];
                const visible = inside(from, name) && (from === 'page' || !!owner);
                const rendered = group === 'initial' ? inside(from, name) : visible;
                assert.equal(host.first, visible, id);
                assert.equal(host.second, visible && (single || (admitted && phase !== 'before')), id);
                assert.equal(host.text, rendered ? 'Ready' : null, id);
                assert.equal(host.color === 'rgb(1, 2, 3)', rendered && !!owner, id);
                check(host.diagnostics, rendered ? undefined : 'registry_unavailable');
            }
        }
    }

    for (const test of remount.cases) {
        const row = await read('remount', remount.key(engine, 'candidate', test));
        assert.deepEqual(row.test, test, id);
        const { location, route, kind } = test;
        const replaced = route === 'replacement';
        const { registrations, snapshots, density } = row.result;
        assert.equal(density, 'super-compact', id);
        for (const step of replaced ? ['initial', 'remount', 'rejoin', 'return'] : ['initial', 'remount']) check(registrations[step]);
        check(registrations.duplicate, duplicate);
        check(registrations.sibling, collision);
        const baseline = snapshots.initial.fresh[location].size;
        assert.ok(baseline.every(n => n > 0), id);
        for (const phase of ['initial', 'gap', 'remount', 'both', ...(replaced ? ['replacementOnly'] : []),
            'originalOnly', 'hostReconnect', 'end']) {
            const state = snapshots[phase];
            const gap = ['gap', 'end'].includes(phase);
            style(state, gap ? null : replaced && ['remount', 'both', 'replacementOnly'].includes(phase) ? 'replacement' : 'original');
            const groups = ['initial', 'gap', 'remount'].includes(phase) ? ['initial', 'fresh'] : ['initial', 'fresh', 'retained'];
            for (const group of groups) for (const name of areas) {
                const host = state[group][name];
                const visible = inside(location, name) && (!gap || location === 'page');
                const rendered = group === 'fresh' ? visible : inside(location, name);
                assert.equal(host.visible, visible, id);
                assert.equal(host.text, rendered ? (kind === 'icon' ? '◐' : 'Ready') : null, id);
                assert.equal(host.zone, '0px', id);
                const misses = group === 'retained' && ['hostReconnect', 'end'].includes(phase) ? 2 : 1;
                assert.deepEqual(host.diagnostics.map(d => d[1]), Array(rendered ? 0 : misses).fill('cem-element.registry_unavailable'), id);
                if (!rendered || gap) continue;
                assert.ok(host.size.every((n, i) => Math.abs(n - baseline[i]) < 0.1), id);
                if (kind === 'icon') assert.equal(host.display, 'inline-flex', id);
                else assert.equal(host.color, 'rgb(1, 2, 3)', id);
            }
        }
    }

    for (const scenario of ['story', 'inline-parent', 'inline-child', 'icon-parent', 'icon-child',
        'named', 'boundaries', 'move', 'peer-move', 'cross-named', 'cross-page']) {
        const { result } = await read('alias', engine + '-candidate-' + scenario);
        if (scenario === 'story') {
            assert.equal(result.passed, true, id);
            continue;
        }
        const events = Object.fromEntries(result.events.map(e => [e.step, e]));
        const verify = (name, code) => check(events[name].diagnostics, code);
        for (const event of result.events) assert.ok(event.stable, id);
        verify(scenario === 'boundaries' ? 'named' : 'first');
        if (scenario === 'named') {
            verify('replacement');
            style(events.replacement, 'replacement');
            assert.equal(events.after.content, 'Ready', id);
        } else if (scenario === 'boundaries') {
            for (const step of ['outside', 'sibling', 'moved']) verify(step, collision);
            for (const step of ['outside-host', 'moved-host']) verify(step, 'registry_unavailable');
            style(events['moved-host'], null);
            verify('named-remount');
            assert.equal(events['replacement-host'].content, 'Ready', id);
        } else if (scenario.startsWith('cross-')) {
            verify('same-runtime', collision);
            verify('cross-runtime', collision);
            verify('replacement', scenario === 'cross-named' ? collision : undefined);
            assert.equal(events.outside.visible, scenario === 'cross-page', id);
        } else if (scenario.endsWith('move')) {
            verify('alias');
            verify('while-moved', collision);
            verify(scenario === 'move' ? 'after-return' : 'after-removal');
        } else {
            verify('alias');
            for (const step of ['local-duplicate', 'live-duplicate', 'incompatible']) verify(step, duplicate);
            verify('replacement');
            style(events.handoff, 'replacement');
            style(events.after, 'replacement');
            assert.equal(events.after.content, scenario.startsWith('icon') ? '◐' : 'Ready', id);
            style(events.removed, null);
            style(events.reconnected, 'alias');
            verify('local-remount');
            style(events['child-disposed'], scenario.endsWith('child') ? null : 'local-remount');
            verify('disposed', 'scope_disposed');
            style(events['parent-disposed'], null);
        }
    }

    for (const scenario of ['immediate', 'compiled', 'reserved', 'receipt', 'reused', 'delayed', 'individual', 'bundle']) {
        const get = mode => read('controls', engine + '-' + mode + '-' + scenario, mode);
        const control = await get('packed');
        const { result } = await get('candidate');
        if (scenario === 'immediate' || scenario === 'compiled') {
            const [first, replacement, remount, reverse, disposed] = result;
            check(first.codes);
            check(replacement.codes);
            assert.equal(control.result[2].visible, false, id);
            assert.deepEqual(remount, { step: 'remount', gap: false, text: 'Ready', stable: true,
                style: true, visible: true, sibling: false }, id);
            assert.ok(reverse.immediate && reverse.style, id);
            assert.ok(!disposed.visible && !disposed.styled && !disposed.reconnect, id);
            check(disposed.codes, 'scope_ancestor_disposed');
        } else if (scenario === 'delayed') {
            assert.equal(control.result[1].defined, true, id);
            check(result[0].codes, 'registry_unavailable');
            assert.equal(result[1].defined, false, id);
        } else {
            assert.deepEqual(result, control.result, id);
            if (scenario === 'reserved') {
                check(result[0].codes);
                check(result[1].codes, duplicate);
                check(result[3].codes);
            } else if (scenario === 'receipt') {
                check(result[0].codes, 'scope_invalid');
                assert.equal(result[1].defined, false, id);
            } else if (scenario === 'reused') {
                check(result[0].codes);
                check(result[1].codes, collision);
                assert.equal(result[2].visible, false, id);
            } else {
                check(result[0].codes);
                check(result[1].codes);
                const path = result.slice(2);
                assert.deepEqual(path.map(e => e.focus), ['Before', 'Change theme', 'Save', 'Save', 'Change theme'], id);
                assert.deepEqual(path.map(e => e.open), [false, false, true, false, false], id);
                assert.ok(path.every(e => e.authored && !e.supplemental && e.zone === '0px'), id);
                assert.equal(path[1].glyph, '◐', id);
                assert.ok(path[1].size.every(n => n > 0), id);
            }
        }
    }
}
assert.deepEqual(totals, { crossOwner: 40, incompatible: 12, duplicate: 8, compatible: 8 });
console.log(JSON.stringify({ counts, totals, workerFallback: [...fallback] }, null, 2));
