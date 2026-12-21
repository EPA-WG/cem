// Read-only attribution of unpaired Priority model writes. Render tokens
// belong to a specific host. A dialog's data revision links its payload
// back to the owner commit even when a newer edit has already arrived.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyOpenChooser } from './priority-open-chooser.mjs';

function explain(row) {
    const { trace, second, third } = row;
    const index = e => trace.indexOf(e);
    const prior = (event, match) => trace.slice(0, index(event)).findLast(match);
    const snapshot = (event, host) => prior(event, e =>
        e.op === 'snapshot' && e.host === host && e.renderToken === event.renderToken);
    const captures = trace.filter(e => e.op === 'capture');
    const [, key, escape] = trace.filter(e => e.step === 'keydown' && e.trusted);
    assert.deepEqual(captures.map(e => e.value), [second, third]);
    assert.ok(index(captures[0]) < index(key) && index(key) < index(captures[1]) &&
        index(captures[1]) < index(escape) && captures[1].rev === captures[0].rev + 1);
    const returned = trace.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
    const page = trace.find(e => e.step === 'page-return');
    assert.ok(returned && page && index(escape) < index(returned) && index(returned) < index(page));
    const phase = event => index(event) < index(escape) ? 'beforeEscape' :
        index(event) < index(returned) ? 'beforeReturn' :
        index(event) < index(page) ? 'beforePageSample' : 'duringOrderedWait';

    function chain(before) {
        const after = trace[index(before) + 1];
        const write = prior(before, e => e.op === 'attribute' && e.host === 'chooser' && e.name === 'value');
        assert.ok(write?.source === 'dialog' && write.to === before.raw && write.attempted === write.to);
        const dialog = snapshot(write, 'dialog');
        assert.ok(dialog?.rendered === write.to);
        const payload = prior(dialog, e => e.op === 'attribute' && e.host === 'dialog' && e.name === 'data-cem-data-revision');
        assert.ok(payload?.source === 'owner' && payload.to === dialog.dataRevision);
        const owner = snapshot(payload, 'owner');
        assert.ok(owner?.rendered === dialog.rendered);
        const capture = prior(owner, e => e.op === 'capture');
        assert.ok(capture?.rev === owner.rev && capture.value === owner.rendered);
        assert.ok(before.initialized && before.authoredValueChanged && !before.typed && !before.valueRequested &&
            !before.payloadChanged && !before.modeChanged && before.attribute === write.to);
        assert.deepEqual(before.requested, [write.to]);
        assert.deepEqual(before.normalized, [write.to]);
        assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.token === before.token &&
            after.rev === before.rev && after.live === write.to && after.local === after.live);
        return { sourceRevision: capture.rev, writeRevision: write.rev, consumedRevision: before.rev,
            from: before.live, to: after.live, phase: phase(after),
            indices: [capture, owner, payload, dialog, write, before, after].map(index) };
    }

    const models = trace.filter(e => e.op === 'model-before' && e.host === 'chooser');
    const changes = models.filter(e => {
        const after = trace[index(e) + 1];
        assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.live === e.normalized[0]);
        return index(e) > index(captures[1]) && e.live !== after.live;
    });
    const atEscape = escape.lists[1].live !== third;
    if (!changes.length) {
        assert.ok(!atEscape, 'Live rollback without an observed assignment');
        return;
    }
    const [rollback, recovery] = changes.map(chain);
    assert.ok(changes.length === 2 && rollback.sourceRevision === captures[0].rev &&
        rollback.from === third && rollback.to === second && rollback.consumedRevision === captures[1].rev &&
        recovery.sourceRevision === captures[1].rev && recovery.from === second && recovery.to === third &&
        recovery.consumedRevision === captures[1].rev);
    assert.equal(atEscape, rollback.phase === 'beforeEscape' && recovery.phase !== 'beforeEscape');
    const assignedAt = link => trace[link.indices.at(-1)].at;
    return { rollback, recovery, atEscape, staleAtWrite: rollback.writeRevision !== rollback.sourceRevision,
        durationMs: +(assignedAt(recovery) - assignedAt(rollback)).toFixed(2) };
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass complete --trace-writes open-chooser.json files');
const profiles = [];
for (const path of paths) {
    const { engine, width, pace, traceWrites, rows } = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(traceWrites && rows.length === 24, path);
    assert.ok(rows.some(row => row.trace.some(e => e.op === 'model-before' && e.host === 'chooser')),
        'Missing chooser model instrumentation');
    const stats = { engine, width, pace, attempts: rows.length, staleAtWrite: 0, staleAtReadOnly: 0,
        atEscape: 0, recovered: {}, witnesses: [] };
    for (const [i, row] of rows.entries()) {
        assert.deepEqual(classifyOpenChooser(row), row.result, path);
        const evidence = explain(row);
        if (!evidence) continue;
        if (evidence.staleAtWrite) stats.staleAtWrite++;
        else stats.staleAtReadOnly++;
        if (evidence.atEscape) stats.atEscape++;
        const phase = evidence.recovery.phase;
        stats.recovered[phase] = (stats.recovered[phase] ?? 0) + 1;
        stats.witnesses.push({ row: i, ...evidence });
    }
    profiles.push(stats);
}
console.log(JSON.stringify(profiles, null, 2));
