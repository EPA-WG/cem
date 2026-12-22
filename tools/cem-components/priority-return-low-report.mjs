import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { selection } from './priority-list-state.mjs';

const record = JSON.parse(readFileSync(new URL('./priority-return-low.json', import.meta.url)));
const args = process.argv.slice(2);
const handoff = args[0] === '--handoff-scalar-320';
if (handoff) args.shift();
const guarded = args[0] === '--guard-dialog-capture';
if (guarded) args.shift();
const [source, diagnostic, ...paths] = args;
const bytes = readFileSync(source);
assert.equal(createHash('sha256').update(bytes).digest('hex'), record.digest);
const saved = JSON.parse(bytes).rows[2];
const chain = saved.trace.filter(e => e.rev === 2 && (e.op === 'capture' ||
    (e.op === 'snapshot' && e.host === 'owner') ||
    (e.op === 'attribute' && e.host === 'original' && ['value', 'value-request'].includes(e.name))));
assert.deepEqual(record, { digest: record.digest, chain, value: 'low', request: '2' });
assert.equal(chain.length, 4);
assert.ok(chain[1].rendered === 'low' && chain[2].to === 'low' && chain[3].to === '2' &&
    chain.slice(2).every(e => e.source === 'owner' && e.renderToken === chain[1].renderToken));

const profiles = new Set(), counts = {}, failures = [];
const mismatches = [];
const launcher = 'Larger priority choices';
function audit(row, timing, id) {
    const { trace, launch } = row;
    if (handoff && timing !== 'saved') {
        const events = row.setup.events;
        const receipts = trace.filter(e => e.op === 'scalar-handoff');
        assert.equal(receipts.length, 1);
        const [receipt] = receipts;
        const attrs = events.filter(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
        if (attrs.length) {
            const [attr] = attrs;
            const edit = events.find(e => e.op === 'capture');
            const plan = events.find(e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === attr.renderToken);
            assert.ok(attrs.length === 1 && edit.rev === 1 && edit.sourceTag === 'cem-select' && edit.value === 'high' &&
                events.indexOf(edit) < events.indexOf(plan) && events.indexOf(plan) < events.indexOf(attr) &&
                plan.rev === 1 && plan.rendered === 'high' && attr.source === 'owner' && attr.to === 'high' &&
                attr.attempted === attr.to && receipt.setupScalar && receipt.origin === 1 &&
                receipt.ownerToken === plan.renderToken && receipt.scalar === attr.to, id);
        } else assert.ok(!receipt.setupScalar && receipt.origin === undefined && receipt.scalar === undefined, id);
        const key = attrs.length ? 'setup High retained' : 'no setup value write';
        counts[key] = (counts[key] ?? 0) + 1;
        for (const read of trace.filter(e => e.op === 'dense-scalar' && e.setupScalar)) {
            assert.ok(receipt.setupScalar && read.ownerToken === receipt.ownerToken && read.raw === 'high' && read.origin === 1);
            const prefix = trace.slice(0, trace.indexOf(read));
            assert.ok(!prefix.some(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value'));
            const latest = prefix.findLast(e => e.op === 'capture');
            if (latest) assert.ok(latest.rev === read.rev && latest.value === read.value);
            const stale = read.eligible && read.rev > read.origin && read.raw !== read.value && read.live === read.value;
            assert.equal(read.skip, stale, id);
            const outcome = read.skip ? 'setup read refused' : 'setup read accepted';
            counts[outcome] = (counts[outcome] ?? 0) + 1;
        }
    }
    const ready = trace.find(e => e.step === 'close-ready');
    const tab = trace.find(e => e.step === 'keydown' && e.key === 'Tab' && e.shift);
    const focus = trace.find(e => e.step === 'focus' && !e.modal && e.focus === 0);
    const down = trace.find(e => e.step === 'return-down');
    const next = trace.find(e => e.step === 'relaunch-down');
    const ordered = (...events) => events.every((e, i) => e && (!i || trace.indexOf(events[i - 1]) < trace.indexOf(e)));
    const restored = trace.find(e => e.step === 'focus' && !e.modal && e.button === launcher);
    assert.ok(ordered(ready, restored, tab, focus, down, next) && tab.trusted && focus.trusted && down.trusted &&
        ready.rev === 3 && selection(ready, 'normal', 0).aligned && down.focus === 0 && !down.modal, id);
    const capture = trace.filter(e => e.op === 'capture').map(e => [e.rev, e.value, e.sourceTag]);
    assert.deepEqual(capture.slice(0, 2), [[2, 'low', 'cem-dialog'], [3, 'normal', 'cem-dialog']]);
    const injected = timing === 'before' || timing === 'after';
    const bounds = trace.filter(e => ['low-before', 'low-after'].includes(e.op));
    assert.equal(bounds.length, injected ? 2 : 0);
    if (injected) {
        const [start, end] = bounds;
        assert.ok(start.op === 'low-before' && end.op === 'low-after' && bounds.every(e => e.timing === timing));
        assert.ok(timing === 'before' ? ordered(restored, start, end, tab) : ordered(focus, start, end, down));
        const samples = launch.filter(e => ['low-before', 'low-after'].includes(e.step));
        assert.deepEqual(samples.map(e => e.step), ['low-before', 'low-after']);
        const expected = guarded ? 'normal' : 'low';
        assert.equal(samples[1].original.value, expected);
        assert.deepEqual({ ...samples[0].original, value: expected }, samples[1].original);
        assert.ok(samples.every(e => e.trusted && !e.modal && e.target === e.focus &&
            e.target === (timing === 'before' ? launcher : 'original')));
    }
    const reads = injected ? trace.slice(trace.indexOf(bounds[0]) + 1, trace.indexOf(bounds[1])) :
        trace.slice(trace.indexOf(ready), trace.indexOf(down));
    const read = reads.find(e => e.op === 'original-read' && e.origin === 2 && e.rev === 3);
    // A real revision 2 publication may already have consumed both
    // inputs while Low was current. An identical read then bypasses
    // the guard. Never credit that silent repeat as a rejection.
    const repeat = guarded && injected && !reads.length;
    if (repeat) {
        const prefix = trace.slice(0, trace.indexOf(bounds[0]));
        const prior = prefix.findLast(e => e.op === 'original-read');
        const applied = prefix.findLast(e => e.op === 'model-after' && e.host === 'original');
        const normal = prefix.find(e => e.op === 'capture' && e.rev === 3);
        assert.ok(prior?.eligible && prior.fresh && !prior.skip && prior.origin === 2 && prior.rev === 2 &&
            prior.request === '2' && prior.raw === 'low' && prior.value === 'low' &&
            applied?.local === 'low' && applied.rev === 2 && ordered(prior, applied, normal, ready) &&
            selection(focus, 'normal', 0).aligned && focus.lists[0].request === '2', id);
    } else if (injected || timing === 'saved') {
        if (timing === 'saved') assert.ok(ordered(ready, read, down));
        if (injected) assert.equal(read?.live, 'normal', id);
        assert.ok(read?.eligible && read.request === '2' && read.raw === 'low' && read.value === 'normal', id);
        if (guarded && injected) {
            assert.ok(read.dialogCapture && read.stale && read.skip, id);
            assert.deepEqual(reads.map(e => e.op), ['original-read'], id);
        } else {
            const i = reads.indexOf(read), before = reads[i + 1], after = reads[i + 2];
            assert.ok(!read.stale && !read.skip && before.op === 'model-before' &&
                before.valueRequested === read.fresh && after.op === 'model-after' &&
                after.host === 'original' && after.local === 'low', id);
        }
    }
    const hits = launch.filter(e => e.target === 'original:Low');
    assert.deepEqual(hits.map(e => e.step), ['pointerdown', 'pointerup', 'click']);
    assert.ok(hits.every(e => e.trusted && !e.modal));
    const click = hits[2], reopen = launch.findLast(e => e.step === 'pointerdown' && e.target === launcher);
    assert.ok(launch.indexOf(reopen) > launch.indexOf(click));
    const events = launch.slice(launch.indexOf(click) + 1, launch.indexOf(reopen))
        .filter(e => ['input', 'change'].includes(e.step));
    assert.ok(reopen.trusted && !reopen.modal);
    const lost = click.original.value === 'low';
    assert.deepEqual(events.map(e => e.step), lost ? [] : ['input', 'change']);
    assert.ok(events.every(e => e.target === 'original' && e.original.value === 'low'));
    assert.deepEqual(capture.slice(2), lost ? [[4, 'high', 'cem-dialog']] :
        [[4, 'low', 'cem-select'], [5, 'high', 'cem-dialog']]);
    assert.equal(next.rev, lost ? 3 : 4);
    assert.equal(next.value, lost ? 'normal' : 'low');
    assert.equal(row.pass, !lost);
    if (injected && !repeat) {
        if (guarded) assert.equal(typeof read.fresh, 'boolean');
        else assert.equal(read.fresh, true);
    }
    const { selected, active, descendant } = click.original;
    const markers = selected.join();
    assert.ok(markers === active.join() && markers === descendant);
    if (injected && markers === 'High') {
        const publish = trace.find(e => e.op === 'publish' && e.host === 'original' && ordered(bounds[1], e, down));
        const patch = row.denseMarkers.publications.find(p => p.token === publish?.renderToken);
        assert.ok(patch?.status === 'applied' && patch.before[2]['aria-selected'] === 'true' &&
            patch.after[3]['aria-selected'] === 'true' && patch.after[3]['data-active'] === 'true' &&
            (guarded || down.lists[0].live === 'low') && selection(down, 'high', 0).markers, id);
    }
    const key = [timing, repeat ? 'consumed' : read?.fresh ?? 'none', click.original.value, markers, lost ? 'lost' : 'published'].join('/');
    counts[key] = (counts[key] ?? 0) + 1;
    if (timing === 'saved') {
        assert.ok(lost && markers === 'Normal' && read.live === 'normal');
        return trace.indexOf(read) < trace.indexOf(focus) ? 'before' : 'after';
    }
    if (guarded) {
        for (const sample of [restored, focus, down]) {
            if (selection(sample, 'normal', 0).aligned && sample.rev === 3) continue;
            mismatches.push({ id, step: sample === restored ? 'launcher' : sample.step,
                live: sample.lists[0].live, selected: sample.lists[0].selected });
        }
        if (click.original.value !== 'normal' || markers !== 'Normal')
            mismatches.push({ id, step: 'click', live: click.original.value, selected });
    }
    if (lost) failures.push(id);
}
const other = JSON.parse(readFileSync(diagnostic)).rows;
assert.deepEqual([saved, other[0], other[4]].map(row => audit(row, 'saved', 'saved')),
    ['before', 'before', 'after']);
for (const path of paths) {
    const p = JSON.parse(readFileSync(path));
    assert.equal(!!p.handoffScalar, handoff);
    if (handoff) assert.ok(p.width === 320 && p.guardDialogCapture && p.guardDenseEdits);
    assert.equal(!!p.guardDialogCapture, guarded);
    assert.deepEqual(p.returnLow, record);
    assert.ok(p.correctHighReturn && p.guardOriginalCapture && p.queueHigh && p.originalReplay === 'guard' &&
        p.lateChooser === 'guard' && p.denseScalar === 'guard' && p.guardDenseEdits && p.closeReconcile === 'apply');
    assert.ok(['chromium', 'firefox'].includes(p.engine) && [320, 1280].includes(p.width) && ['fine', 'coarse'].includes(p.pointer));
    profiles.add([p.engine, p.width, p.pointer].join());
    assert.equal(p.rows.length, 8);
    p.rows.forEach((row, i) => {
        assert.equal(row.timing, i < 4 ? 'control' : i < 6 ? 'before' : 'after');
        assert.equal(row.dismiss, i % 2 ? 'done' : 'escape');
        audit(row, row.timing, path + '#' + i);
    });
}
assert.equal(profiles.size, handoff ? 4 : 8);
assert.equal(paths.length, profiles.size);
console.log(JSON.stringify({ counts, failures, mismatches: guarded ? mismatches : undefined }, null, 2));
if (failures.length || mismatches.length) process.exitCode = 1;
