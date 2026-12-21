// Review complete changed-choice profiles offline. The table separates
// key delivery, publication and convergence from the strict fixture verdict.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyGuardedEntry } from './priority-guarded-entry.mjs';

const groups = {}, targets = {}, timing = {}, failures = {};
const consecutive = {};
let consecutiveRun;
const increment = (counts, name) => counts[name] = (counts[name] ?? 0) + 1;
const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass one or more guarded --entry-edit ps01.json files');

for (const path of paths) {
    const report = JSON.parse(await readFile(path, 'utf8'));
    const { engine, processing, settleNormal, entryEdit, initialFocus, rows } = report;
    assert.ok(report.ps01 === 'guarded-entry' && entryEdit && rows.length === 12, path);
    consecutiveRun ??= !!report.consecutive;
    assert.equal(!!report.consecutive, consecutiveRun, 'Review two-key and three-key profiles separately');
    const profile = [settleNormal ? 'settled' : 'rapid', processing, initialFocus, entryEdit].join('/');
    const group = groups[profile] ??= { attempts: 0, reached: 0, accepted: 0, overwritten: 0,
        missedWithCorrectFinal: 0, final: 0, beforeTask: 0, passed: 0 };

    for (const row of rows) {
        const { trace, first, second, retained, diagnostics, stillOpen, change } = row;
        const replay = { trace, first, second, retained, diagnostics, stillOpen, failures: [] };
        if (consecutiveRun) Object.assign(replay, { third: row.third, thirdKey: row.thirdKey });
        classifyGuardedEntry(replay, report);
        assert.deepEqual(JSON.parse(JSON.stringify(replay)), row, path);
        group.attempts++;
        if (change.reached) group.reached++;
        if (change.accepted) group.accepted++;
        if (change.overwritten) group.overwritten++;
        if (change.final) group.final++;
        if (row.beforeTask) group.beforeTask++;
        if (!row.failures.length) group.passed++;
        for (const failure of row.failures) increment(failures, failure);
        if (!change.reached) {
            increment(targets, change.target === 0 ? 'original' : change.target);
            if (change.final) group.missedWithCorrectFinal++;
        }
        if (consecutiveRun) {
            // Count a key on the launcher or original as a miss even if the
            // next key reaches the dialog and the final value looks right.
            const key = row.consecutive;
            const id = [engine, entryEdit, key.relative ? 'relative' : 'absolute'].join('/');
            const stats = consecutive[id] ??= { attempts: 0, secondMiss: 0, thirdMiss: 0, bothReached: 0,
                beforeTask: 0, stale: 0, staleAccepted: 0, oldOutline: 0, clipped: 0,
                bothAccepted: 0, settled: 0, chooserLagAtClose: 0, passed: 0 };
            stats.attempts++;
            if (!change.reached) stats.secondMiss++;
            if (!key.reached) stats.thirdMiss++;
            if (change.reached && key.reached) stats.bothReached++;
            if (!change.accepted || !key.reached) continue;
            if (key.beforeTask) stats.beforeTask++;
            if (key.live && key.oldMarkers) {
                stats.stale++;
                if (key.accepted) stats.staleAccepted++;
            }
            if (key.oldOutline) stats.oldOutline++;
            if (!key.visible) stats.clipped++;
            if (key.accepted) {
                stats.bothAccepted++;
                if (change.final) stats.settled++;
                if (!change.chooserAtClose) stats.chooserLagAtClose++;
            }
            if (!row.failures.length) stats.passed++;
            continue;
        }
        if (!change.accepted) continue;

        // The earlier pair task checks admission. This one belongs to the
        // second publication and can finish after the native close boundary.
        const stats = timing[engine + '/' + entryEdit] ??= { accepted: 0, escapeBeforeTask: 0,
            closeBeforeTask: 0, oldMarkersAtClose: 0, denseAtReturn: 0, chooserAtReturn: 0,
            afterEditFrames: 0, oldOutline: 0 };
        stats.accepted++;
        const keys = trace.filter(e => e.step === 'keydown' && e.trusted);
        const escape = keys.find(e => e.key === 'Escape');
        const edit = keys[keys.indexOf(escape) - 1];
        const after = trace.slice(trace.indexOf(edit) + 1);
        const publication = after.find(e => e.step === 'capture');
        const task = after.find(e => e.step === 'task-end' && e.rev >= publication.rev);
        const close = after.find(e => e.step === 'before-close');
        if (task && after.indexOf(escape) < after.indexOf(task)) stats.escapeBeforeTask++;
        if (task && close && after.indexOf(close) < after.indexOf(task)) stats.closeBeforeTask++;
        const list = close?.lists[1];
        if (list?.live === second && list.selected.join() === first && list.active.join() === first &&
            list.descendant === first) stats.oldMarkersAtClose++;
        if (change.denseAtReturn) stats.denseAtReturn++;
        if (change.chooserAtReturn) stats.chooserAtReturn++;
        const frame = after.find(e => e.step === 'frame' && e.modal);
        if (frame) {
            stats.afterEditFrames++;
            if (frame.paint.some(p => p.name === first && p.outline === 'solid' && p.width > 0 &&
                p.color !== 'rgba(0, 0, 0, 0)')) stats.oldOutline++;
        }
    }
}

const result = consecutiveRun ? { groups, targets, consecutive, failures } : { groups, targets, timing, failures };
console.log(JSON.stringify(result, null, 2));
