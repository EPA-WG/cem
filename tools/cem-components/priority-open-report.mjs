// Replay complete open-chooser profiles. Keep the page-wide and ordered
// samples distinct even if both eventually show the expected value.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyOpenChooser } from './priority-open-chooser.mjs';

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass one or more open-chooser.json files');
const profiles = [];
for (const path of paths) {
    const { engine, width, pace, fourthEdit, rows } = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(!fourthEdit && ['rapid', 'page', 'ordered'].includes(pace) && rows.length === 24, path);
    const stats = { engine, width, pace, attempts: rows.length, published: 0, oldMarkers: 0,
        staleArrows: 0, staleArrowsAccepted: 0, clippedAtStart: 0, clippedAtNextKey: 0,
        revertedAtEscape: 0, originalBehindAtReturn: 0, originalLiveBehind: 0,
        pageFinal: 0, orderedFinal: 0, passed: 0, failures: {} };
    const cases = new Map();
    for (const row of rows) {
        const result = classifyOpenChooser(row);
        assert.deepEqual(result, row.result, path);
        const { trace, first, second, third, relative } = row;
        const id = [first, second, third, relative].join('/');
        cases.set(id, (cases.get(id) ?? 0) + 1);
        const keys = trace.filter(e => e.step === 'keydown' && e.trusted);
        const list = keys[1]?.lists[1];
        const old = result.atThird.delivered && result.atThird.live && list.selected.join() === first &&
            list.active.join() === first && list.descendant === first;
        if (result.published.every(Boolean)) stats.published++;
        if (old) stats.oldMarkers++;
        if (old && relative) {
            stats.staleArrows++;
            if (result.published[1]) stats.staleArrowsAccepted++;
        }
        if (!result.atSecond.visible) stats.clippedAtStart++;
        if (!result.atThird.visible) stats.clippedAtNextKey++;
        if (result.published[1] && keys[2].lists[1].live === second) stats.revertedAtEscape++;
        if (!result.denseAtReturn) stats.originalBehindAtReturn++;
        const returned = trace.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
        if (returned && returned.lists[0].live !== third) stats.originalLiveBehind++;
        if (result.pageFinal) stats.pageFinal++;
        if (result.final) stats.orderedFinal++;
        if (!result.failures.length) stats.passed++;
        for (const reason of result.failures) stats.failures[reason] = (stats.failures[reason] ?? 0) + 1;
    }
    assert.ok(cases.size === 8 && [...cases.values()].every(n => n === 3), path);
    profiles.push(stats);
}
console.log(JSON.stringify(profiles, null, 2));
