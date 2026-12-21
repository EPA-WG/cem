// Compare intent against the live value at the trusted key, independently
// of paint, return focus and the final value (a repeat can republish).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { explainChooserWrite } from './priority-chooser-writes.mjs';
import { classifyOpenChooser, fourthSequence } from './priority-open-chooser.mjs';

function verifyWrites(row, keys) {
    const { trace, second, third, fourth, result: { outcome } } = row;
    const captures = trace.filter(e => e.op === 'capture');
    const expected = outcome.emitted ? [second, third, fourth] : [second, third];
    assert.deepEqual(captures.map(e => e.value), expected);
    for (const [i, event] of captures.entries()) {
        assert.ok(trace.indexOf(keys[i]) < trace.indexOf(event) && trace.indexOf(event) < trace.indexOf(keys[i + 1]));
        assert.equal(event.rev, keys[i + 1].rev);
    }
    if (outcome.state !== 'rollback') return;
    const window = trace.slice(trace.indexOf(captures[1]) + 1, trace.indexOf(keys[2]));
    const before = window.findLast(e => e.op === 'model-before' && e.host === 'chooser' && e.live !== e.normalized[0]);
    assert.ok(before, 'Rollback without a chooser assignment');
    const link = explainChooserWrite(trace, before, () => 'beforeFourth');
    assert.equal(link.indices[0], trace.indexOf(captures[0]));
    assert.equal(link.consumedRevision, keys[2].rev);
    assert.deepEqual([link.from, link.to], [third, second]);
    return link;
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass complete fourth-edit.json files');
const profiles = [];
for (const path of paths) {
    const { engine, width, pace, revision, candidate, fourthEdit, traceWrites, consumption, rows } = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(fourthEdit && ['rapid', 'page', 'ordered'].includes(pace) && rows.length === 24, path);
    const stats = { engine, width, pace, revision, candidate, consumption, traceWrites: !!traceWrites,
        attempts: rows.length, groups: {}, failures: {}, witnesses: [] };
    for (const [i, row] of rows.entries()) {
        for (const [name, value] of Object.entries(fourthSequence(i))) assert.deepEqual(row[name], value, path);
        const result = classifyOpenChooser(row);
        assert.deepEqual(result, row.result, path);
        const keys = row.trace.filter(e => e.step === 'keydown' && e.trusted);
        const { outcome } = result;
        const id = (row.repeat ? 'repeat/' : 'edit/') + outcome.state;
        const group = stats.groups[id] ??= { attempts: 0, silent: 0, emitted: 0, lost: 0, duplicate: 0,
            overwritten: 0, pageFinal: 0, final: 0, passed: 0 };
        group.attempts++;
        for (const flag of ['silent', 'emitted', 'lost', 'duplicate', 'overwritten']) if (outcome[flag]) group[flag]++;
        if (result.pageFinal) group.pageFinal++;
        if (result.final) group.final++;
        if (!result.failures.length) group.passed++;
        for (const reason of result.failures) stats.failures[reason] = (stats.failures[reason] ?? 0) + 1;
        if (traceWrites && (outcome.silent || outcome.emitted)) {
            const link = verifyWrites(row, keys);
            if (link) stats.witnesses.push({ row: i, group: id, ...link });
        }
    }
    profiles.push(stats);
}
console.log(JSON.stringify(profiles, null, 2));
