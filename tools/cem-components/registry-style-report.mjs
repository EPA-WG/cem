// Compare the uninstrumented lifecycle suite with the saved SSR commit run.
// Audit attribute delivery separately in the instrumented, stationary hosts.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const [directory, run, baseline = '01'] = process.argv.slice(2);
const read = async (group, name) => JSON.parse(await readFile(join(directory, group, name), 'utf8'));
const styled = 'rgb(1, 2, 3)';
const changed = [], workerFallback = [];
const reference = 'registry-ssr-commit-' + baseline;
const current = 'registry-style-lifecycle-' + run;
const files = async group => (await readdir(join(directory, group))).filter(f => f.endsWith('.json')).sort();
const names = await files(reference);
assert.equal(names.length, 76);
assert.deepEqual(await files(current), names);
for (const name of names) {
    const control = await read(reference, name);
    const filtered = await read(current, name);
    assert.deepEqual(filtered.errors, [], name);
    if (/^(chromium|firefox)-candidate-(rename|receipt)\.json$/.test(name)) {
        const previous = control.result.snapshots.changed;
        const next = filtered.result.snapshots.changed;
        assert.deepEqual(previous.beforeInsert, { attached: true, count: 1, color: styled }, name);
        assert.notEqual(next.first.color, styled, name);
        assert.deepEqual(next.beforeInsert, { attached: false, count: 0, color: next.first.color }, name);
        // Compare every other field, including the original packed results.
        previous.beforeInsert = next.beforeInsert;
        changed.push(name);
    }
    assert.deepEqual(filtered, control, name);
}
assert.equal(changed.length, 4);

const registry = 'data-cem-registry', receipt = 'data-cem-ssr-registry';
const totals = { pairs: 0, steps: 0, detachments: 0, restorations: 0, transfers: 0 };
for (const engine of ['chromium', 'firefox']) {
    for (const scenario of ['plain', 'receipt', 'alias']) {
        const alias = scenario === 'alias';
        const steps = {
            initial: [], unrelated: [], batch: [registry, registry],
            rename: [registry], restore: [registry], unset: [registry], reset: [registry],
            conflict: [registry], unique: [registry], receipt: [receipt],
            ...(alias && { neither: [receipt] }), restored: [receipt],
            ...(alias && { both: [receipt], handoff: [receipt], rejoin: [receipt], return: [receipt] }),
            dispose: [], afterDispose: [registry], afterReturn: [registry],
        };
        let control;
        for (const variant of ['control', 'filtered']) {
            const id = [engine, variant, scenario].join('-');
            const row = await read('registry-style-' + variant + '-' + run, id + '.json');
            control ??= row;
            const check = (value, expected, step = '') => assert.deepEqual(value, expected, id + ' ' + step);
            check([row.engine, row.version, row.mode, row.test, row.errors],
                [engine, control.version, 'candidate', { scenario, variant }, []]);
            const { diagnostics, snapshots } = row.result;
            check(diagnostics, control.result.diagnostics);
            const first = diagnostics[0];
            if (first.length) {
                check(engine, 'firefox');
                check(first, [['warning', 'cem.processing_host.worker_startup_fallback']]);
                workerFallback.push(id);
            }
            check(diagnostics.slice(1), alias ? [[]] : []);
            check(Object.keys(snapshots), Object.keys(steps));
            const size = control.result.snapshots.initial.size;
            assert.ok(size.length === 2 && size.every(n => n > 0), id);
            const expectedTrace = [];
            const filtered = variant === 'filtered';
            let previous = 'original';
            for (const [step, attributes] of Object.entries(steps)) {
                const state = snapshots[step];
                const disposed = ['dispose', 'afterDispose', 'afterReturn'].includes(step);
                const visible = !disposed && !['rename', 'unset', 'conflict', 'neither'].includes(step)
                    && (alias || step !== 'receipt');
                const peer = alias && ['receipt', 'handoff', 'rejoin'].includes(step);
                // The unfiltered control keeps its original style through all
                // attribute-only edits. Lookup is synchronous in both modes.
                const owner = disposed || (filtered && !visible) ? null : filtered && peer ? 'peer' : 'original';
                check(state.immediate, { visible, owner: disposed ? null : previous }, step);
                check([state.visible, state.owner, state.count, state.color === styled],
                    [visible, owner, Number(!!owner), !!owner], step);
                check([state.retained, state.stable, state.zone], [true, true, '0px'], step);
                assert.ok(state.size.length === 2 && state.size.every((n, i) => Math.abs(n - size[i]) < 0.1), id + ' ' + step);
                if (filtered && attributes.length) expectedTrace.push({ step, records: attributes });
                if (previous !== owner) {
                    const count = previous && owner ? 2 : 1;
                    expectedTrace.push({ step, records: Array(count).fill('childList') });
                    if (filtered && !disposed) {
                        if (!owner) totals.detachments++;
                        else if (!previous) totals.restorations++;
                        else totals.transfers++;
                    }
                }
                previous = owner;
                if (filtered) totals.steps++;
            }
            check(row.trace, expectedTrace);
        }
        totals.pairs++;
    }
}
console.log(JSON.stringify({ lifecycle: names.length, changed, totals, workerFallback }, null, 2));
