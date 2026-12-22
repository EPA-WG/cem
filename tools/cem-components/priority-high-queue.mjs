import assert from 'node:assert/strict';
import { selection } from './priority-list-state.mjs';

// Count a read only when the chooser actually assigned High. An attribute
// write, a queued render and a request superseded by Low are distinct.
export function auditHighQueue({ guardOriginalCapture, trace, mode, replay, shown, edit, click, one, ordered, count, check }) {
    const queued = mode === 'queued';
    const between = (a, b) => trace.slice(trace.indexOf(a) + 1, trace.indexOf(b));
    const chooser = op => e => e.host === 'chooser' && e.op === op;
    const historical = e => e.request === '1' && e.raw === 'high';
    const tasks = trace.slice(trace.indexOf(shown) + 1);
    assert.ok(ordered(shown, edit) && shown.modal && edit.modal);
    assert.ok(!trace.some(e => e.step.startsWith('replay-')));
    if (queued) {
        const start = one('queue-start'), end = one('queue-end');
        assert.ok(ordered(shown, start, end, edit));
        assert.ok([start, end].every(e => e.modal && e.rev === 4 && selection(e, 'low').aligned));
        const pending = between(start, end);
        assert.deepEqual(pending.filter(chooser('attribute')).map(e => [e.name, e.attempted, e.to]),
            [['value', replay.value, replay.value], ['value-request', replay.request, replay.request]]);
        assert.ok(pending.some(chooser('request')) && !pending.some(chooser('perform')));
        assert.equal(end.lists[1].request, replay.request);
    } else {
        assert.ok(!trace.some(e => e.step.startsWith('queue-')));
    }

    const reads = tasks.filter(e => chooser('chooser-read')(e) && historical(e));
    const injected = reads.find(e => e.ownerToken === 'recorded-' + replay.chain[1].renderToken);
    assert.ok(queued || !injected);
    if (queued) check(!!injected && ordered(injected, edit) && injected.skip === guardOriginalCapture,
        guardOriginalCapture ? 'recorded refusal before pointerdown' : 'recorded read before pointerdown');
    for (const read of reads) {
        const perform = tasks.slice(0, tasks.indexOf(read)).findLast(chooser('perform'));
        assert.ok(perform && read.origin === 1 && read.eligible);
        if (read === injected) {
            assert.ok(ordered(one('queue-end'), perform, read));
            assert.equal(read.dialogToken, 'recorded-' + replay.chain[3].renderToken);
            assert.equal(read.dataRevision, replay.chain[2].to);
        }
        if (guardOriginalCapture && read.originalCapture) {
            assert.ok(read.eligible && read.rev === 4 && read.live === 'low' && read.value === read.live);
            const next = tasks[tasks.indexOf(read) + 1];
            check(read.skip && read.stale && !chooser('model-before')(next), 'original capture protected');
        }
        if (guardOriginalCapture && read === injected && ordered(read, edit))
            assert.ok(read.originalCapture && read.request === '1' && (read.fresh || read.previous !== read.raw));
        const timing = ordered(read, edit) ? 'before pointerdown' : read.at < click.at ? 'during click' : 'at or after click';
        const kind = read.fresh ? 'fresh' : 'echo';
        if (read.skip) {
            assert.ok(read.stale);
            count(kind + ' refused ' + timing);
            continue;
        }
        const index = tasks.indexOf(read);
        const before = tasks[index + 1], after = tasks[index + 2];
        assert.ok(chooser('model-before')(before) && before.valueRequest === '1' &&
            before.valueRequested === read.fresh && before.raw === 'high' && before.normalized.join() === 'high' &&
            chooser('model-after')(after) && after.raw === 'high' && after.local === 'high');
        count(kind + ' assigned ' + timing);
        if (read.value === 'high' && read.live === 'high') count('matching High at revision ' + read.rev);
        if (!ordered(after, edit)) continue;
        assert.ok(read.value === 'low' && read.rev === 4);
        const recovery = between(after, edit).find(e => chooser('chooser-read')(e) &&
            e.origin === 4 && e.request === '4' && e.raw === 'low' && !e.skip);
        if (recovery) {
            const applied = tasks[tasks.indexOf(recovery) + 2];
            assert.ok(chooser('model-after')(applied) && applied.local === 'low' && ordered(applied, edit));
            count('Low restored before pointerdown');
        }
    }
    if (queued && !injected) {
        const low = tasks.find(e => chooser('attribute')(e) && e.name === 'value-request' && e.to === '4');
        const perform = tasks.find(chooser('perform'));
        count(low && perform && ordered(low, perform) ? 'superseded before render' : 'no recorded read');
    }
    for (const low of tasks.filter(e => chooser('chooser-read')(e) && e.origin === 4 &&
        e.request === '4' && e.raw === 'low')) {
        const timing = ordered(low, edit) ? 'before pointerdown' : 'after pointerdown';
        if (!low.skip) {
            const applied = tasks[tasks.indexOf(low) + 2];
            assert.ok(chooser('model-after')(applied) && applied.local === 'low');
        }
        count('revision 4 ' + (low.skip ? 'refused ' : 'applied ') + timing);
    }
    count('pointerdown live ' + edit.lists[1].live);
    count('pointerdown selected ' + edit.lists[1].selected.join());
    check(selection(edit, 'low').markers && edit.paint?.filter(p => p.outlined).map(p => p.name).join() === 'low' &&
        edit.paint.some(p => p.name === 'low' && p.visible), 'Low markers and outline at pointerdown');
    return injected;
}
