// Count a packed/trace pair once. Keep a failed host at remount separate
// from later connections, even if that very host eventually renders.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key } from './registry-remount-review.mjs';

const positions = ['page', 'a', 'b', 'inner'];
const codes = diagnostics => diagnostics.map(d => d.slice(0, 2));
const unavailable = ['error', 'cem-element.registry_unavailable'];
const results = [], failures = [], workerFallback = [];

for (const engine of ['chromium', 'firefox']) {
    for (const test of cases) {
        const id = key(engine, 'packed', test);
        const { location, route, kind } = test;
        const replaced = route === 'replacement';
        const page = location === 'page';
        const icon = kind === 'icon';
        async function load(mode) {
            const file = join(process.argv[2], key(engine, mode, test) + '.json');
            const row = JSON.parse(await readFile(file, 'utf8'));
            assert.deepEqual([row.engine, row.mode, row.test, row.errors], [engine, mode, test, []], id);
            return row;
        }
        const packed = await load('packed');
        const traced = await load('trace');
        assert.equal(traced.version, packed.version);
        assert.deepEqual(packed.trace, [], id);
        assert.deepEqual(traced.result, packed.result, id);
        const { registrations, snapshots, density } = packed.result;
        assert.equal(density, 'super-compact');
        const initial = codes(registrations.initial);
        if (initial.length) {
            assert.equal(engine, 'firefox');
            assert.deepEqual(initial, [['warning', 'cem.processing_host.worker_startup_fallback']], id);
            workerFallback.push(id);
        }
        assert.deepEqual(codes(registrations.remount), replaced ? [] : initial, id);
        if (replaced) {
            assert.deepEqual(codes(registrations.rejoin), initial, id);
            assert.deepEqual(codes(registrations.return), initial, id);
        }
        assert.deepEqual(codes(registrations.duplicate), [['error', 'cem-element.registry_same_scope_duplicate']], id);
        assert.deepEqual(codes(registrations.sibling), [['error', 'cem-element.browser_tag_collision']], id);

        const phases = ['initial', 'gap', 'remount', 'both', ...(replaced ? ['replacementOnly'] : []),
            'originalOnly', 'hostReconnect', 'end'];
        assert.deepEqual(Object.keys(snapshots), phases, id);
        assert.equal(traced.trace.length, phases.length * positions.length, id);
        const baseline = snapshots.initial.fresh[location].size;
        assert.ok(baseline.every(n => n > 0), id);
        for (const phase of phases) {
            const snapshot = snapshots[phase];
            const gap = phase === 'gap' || phase === 'end';
            const hasReplacement = replaced && ['remount', 'both', 'replacementOnly'].includes(phase);
            const hasOriginal = !gap && (!hasReplacement || phase === 'both');
            const owner = gap ? null : hasReplacement ? 'replacement' : 'original';
            assert.deepEqual([snapshot.stable, snapshot.count, snapshot.connected, snapshot.owner],
                [true, gap ? 0 : 1, !gap, owner], id + ' ' + phase);
            for (const name of positions) {
                const label = [id, phase, name].join(' ');
                const allowed = page || name === location || (location === 'a' && name === 'inner');
                const lookup = traced.trace.find(t => t.phase === phase && t.location === name);
                assert.ok(lookup.usesOriginal, label);
                function checkDeclaration(record, connected) {
                    assert.deepEqual(record, { connected, bound: true, recorded: location,
                        current: connected ? location : 'detached', visible: allowed && (page || connected) }, label);
                }
                checkDeclaration(lookup.original, hasOriginal);
                if (replaced && !['initial', 'gap'].includes(phase)) checkDeclaration(lookup.replacement, hasReplacement);
                else assert.equal(lookup.replacement, null, label);

                function checkHost(host, rendered, misses) {
                    assert.equal(host.visible, lookup.original.visible, label);
                    assert.equal(host.text, rendered ? icon ? '◐' : 'Ready' : null, label);
                    assert.equal(host.zone, '0px', label);
                    assert.deepEqual(codes(host.diagnostics), Array(misses).fill(unavailable), label);
                    if (!rendered) return;
                    if (icon) assert.equal(host.display, gap ? 'inline' : 'inline-flex', label);
                    else assert.equal(host.color === 'rgb(1, 2, 3)', !gap, label);
                    if (!gap) assert.ok(host.size.every((n, i) => Math.abs(n - baseline[i]) < 0.1), label);
                }
                checkHost(snapshot.initial[name], allowed, Number(!allowed));
                const visible = lookup.original.visible;
                checkHost(snapshot.fresh[name], visible, Number(!visible));
                if (!['initial', 'gap', 'remount'].includes(phase)) {
                    const reattached = phase === 'hostReconnect' || phase === 'end';
                    const missed = !allowed || (replaced && !page);
                    checkHost(snapshot.retained[name], reattached ? allowed : !missed,
                        Number(missed) + Number(reattached && !allowed));
                }
            }
        }
        const remounted = snapshots.remount.fresh[location];
        const summary = { id, rendered: !!remounted.text, size: remounted.size,
            afterOriginalReturn: !!snapshots.both.fresh[location].text,
            retainedBeforeReconnect: !!snapshots.originalOnly.retained[location].text,
            retainedAfterReconnect: !!snapshots.hostReconnect.retained[location].text };
        results.push(summary);
        if (!summary.rendered) failures.push(id);
    }
}
console.log(JSON.stringify({ pairs: results.length, failures, results, workerFallback }, null, 2));
if (failures.length) process.exitCode = 1;
