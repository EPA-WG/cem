// Compare each observation with its untouched control. Count a matched
// pair only once, keeping ownership, rendering and runtime lookup separate.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key } from './registry-admission-review.mjs';

const locations = ['page', 'a', 'b', 'inner'];
const contains = (owner, location) => owner === 'page' || owner === location || (owner === 'a' && location === 'inner');
const results = [];
const workerFallback = [];
const findings = [];

for (const engine of ['chromium', 'firefox']) {
    for (const test of cases) {
        const id = key(engine, 'packed', test);
        async function load(mode) {
            const name = key(engine, mode, test);
            const row = JSON.parse(await readFile(join(process.argv[2], name + '.json'), 'utf8'));
            assert.deepEqual([row.engine, row.mode, row.test, row.errors], [engine, mode, test, []], name);
            return row;
        }
        const packed = await load('packed');
        const traced = await load('trace');
        assert.equal(traced.version, packed.version, id);
        assert.deepEqual(packed.trace, [], id);
        assert.deepEqual(traced.result, packed.result, id);
        assert.equal(traced.trace.length, 2, id);
        const [initial, claim] = traced.trace;
        const { relation, from, to, conflict } = test;
        const one = relation === 'one';
        const crossing = from !== to;
        const [first, second] = packed.result.registrations;
        assert.ok(first.started && second.started, id);
        if (first.diagnostics.length) {
            assert.equal(engine, 'firefox', id);
            assert.deepEqual(first.diagnostics.map(d => d.slice(0, 2)),
                [['warning', 'cem.processing_host.worker_startup_fallback']], id);
            workerFallback.push(id);
        }
        assert.deepEqual([initial.existing, initial.incoming, initial.action, initial.bound, initial.effectiveOwner],
            [false, from, 'define-browser-tag', true, from], id);
        assert.deepEqual([claim.existing, claim.incoming], [one, to], id);
        const liveDuplicate = !crossing && (one || (relation === 'shared' && from === 'page'));
        const accepted = claim.bound === true;
        if (liveDuplicate) assert.ok(claim.same && !accepted, id);
        if (conflict) assert.equal(claim.inherited, relation === 'child' && from === 'page', id);
        if (one && crossing) assert.equal(claim.action, undefined, id);
        if (accepted) {
            assert.ok(!one && !conflict, id);
            assert.equal(claim.effectiveOwner, from, id);
            assert.deepEqual(second.diagnostics, [], id);
            assert.ok(claim.browser && !claim.same, id);
            assert.equal(claim.action, claim.inherited ? 'reuse-inherited' : 'reuse-browser-tag', id);
        } else {
            const code = claim.same ? 'registry_same_scope_duplicate' :
                claim.inherited ? 'registry_inherited_collision' : 'browser_tag_collision';
            assert.deepEqual(second.diagnostics.map(d => d.slice(0, 2)), [['error', 'cem-element.' + code]], id);
            assert.equal(claim.action, one && crossing ? undefined : 'reject', id);
        }

        const snapshots = packed.result.snapshots;
        for (const phase of ['before', 'claimed', 'handoff', 'removed']) {
            const snapshot = snapshots[phase];
            const detached = phase === 'handoff' || phase === 'removed';
            const owner = !detached ? 'first' : phase === 'handoff' && accepted ? 'second' : null;
            assert.deepEqual([snapshot.stable, snapshot.count, snapshot.connected, snapshot.owner],
                [true, owner ? 1 : 0, !!owner, owner], id + ' ' + phase);
            const visible = location => contains(from, location) && (!detached || from === 'page');
            for (const group of phase === 'claimed' || phase === 'handoff' ? ['initial', 'fresh'] : ['initial']) {
                for (const location of locations) {
                    const host = snapshot[group][location];
                    const label = [id, phase, group, location].join(' ');
                    const rendered = group === 'initial' ? contains(from, location) : visible(location);
                    assert.equal(host.first, visible(location), label);
                    assert.equal(host.text, rendered ? 'Ready' : null, label);
                    assert.equal(host.color === 'rgb(1, 2, 3)', rendered && !!owner, label);
                    assert.deepEqual(host.diagnostics.map(d => d.slice(0, 2)),
                        rendered ? [] : [['error', 'cem-element.registry_unavailable']], label);
                    const peerVisible = phase !== 'before' && accepted
                        && (detached || (contains(from, to) && contains(from, location)));
                    assert.equal(host.second, one ? host.first : peerVisible, label);
                }
            }
        }
        const action = claim.action ?? 'dom-owner-refusal';
        const outcome = { id, action, accepted, crossing, conflict, inherited: !!claim.inherited,
            diagnostic: second.diagnostics[0]?.[1],
            handoff: snapshots.handoff.owner, renderedAfterRemoval: !!snapshots.handoff.fresh[from].text };
        results.push(outcome);
        if (accepted && crossing) findings.push({ id, reason: 'different DOM owners admitted' });
        if (accepted && !outcome.renderedAfterRemoval) findings.push({ id, reason: 'style moved, fresh host unavailable' });
    }
}
const accepted = results.filter(r => r.accepted);
const summary = {
    pairs: results.length, crossingAccepted: accepted.filter(r => r.crossing).length,
    styleTransfers: accepted.length, unavailableAfterTransfer: accepted.filter(r => !r.renderedAfterRemoval).length,
    conflictingRefusals: results.filter(r => r.conflict && !r.accepted).length,
    duplicateRefusals: results.filter(r => r.diagnostic === 'cem-element.registry_same_scope_duplicate').length,
};
console.log(JSON.stringify({ summary, results, findings, workerFallback }, null, 2));
if (findings.length) process.exitCode = 1;
