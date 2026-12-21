// Read-only attribution of unpaired Priority model writes. Render tokens
// belong to a specific host. A dialog's data revision links its payload
// back to the owner commit even when a newer edit has already arrived.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { explainChooserWrite } from './priority-chooser-writes.mjs';
import { classifyOpenChooser } from './priority-open-chooser.mjs';

function explain(row) {
    const { trace, second, third } = row;
    const index = e => trace.indexOf(e);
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
    const [rollback, recovery] = changes.map(before => explainChooserWrite(trace, before, phase));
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
    const { engine, width, pace, traceWrites, fourthEdit, rows } = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(!fourthEdit && traceWrites && rows.length === 24, path);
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
