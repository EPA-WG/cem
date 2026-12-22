// Run the disposable model against controlled publication metadata so
// both engines exercise the race independently of keyboard timing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { checkDenseScalars, recordDenseScalars, recordSecondReturn } from './priority-dense-scalar-check.mjs';
import { recordedHigh } from './priority-high-entry.mjs';
import { installLateChooser } from './priority-late-chooser.mjs';
import { traceChoiceModule } from './priority-chooser-writes.mjs';
import { installOriginalReplay, originalReplayModule } from './priority-original-replay.mjs';

const source = originalReplayModule(traceChoiceModule(await readFile(
    'packages/cem-elements/dist/lib/choice-select-capability.js', 'utf8')), 'guard');
function functions(first, end) {
    const start = source.indexOf('function ' + first + '(');
    const stop = source.indexOf('function ' + end + '(', start);
    assert.ok(start >= 0 && stop > start, first);
    return source.slice(start, stop);
}
const model = functions('synchronizeModel', 'renderSlices') +
    functions('firstSelectedOrEnabledIndex', 'isEnabledIndex') + functions('isDisabled', 'hasExternalFocus');

// Previous profiles are read-only. Replay each decision independently,
// with the second-return recovery checked on the same model as its conflict.
const scalars = { chromium: [], firefox: [] };
const recorded = { chromium: [], firefox: [] };
const guardDenseEdits = process.argv.includes('--guard-dense-edits');
const guardOriginalCapture = process.argv.includes('--guard-original-capture');
const second = [];
const queue = [];
for (const path of process.argv.slice(2).filter(arg => arg !== '--guard-dense-edits' && arg !== '--guard-original-capture')) {
    const profile = JSON.parse(await readFile(path, 'utf8'));
    const { engine, originalReplay, lateChooser, closeReconcile, denseScalar, secondReturn, guardDenseEdits: recordedGuard, rows } = profile;
    if (profile.queueHigh) {
        assert.ok(guardOriginalCapture && !profile.guardOriginalCapture && rows.length === 8);
        assert.deepEqual(profile.highEntry, await recordedHigh('recorded'));
        const token = 'recorded-' + profile.highEntry.chain[1].renderToken;
        assert.equal(rows.filter(row => row.phase === 'queued').length, 4);
        for (const { phase, trace } of rows) {
            if (phase !== 'queued') continue;
            const read = trace.find(e => e.op === 'chooser-read' && e.ownerToken === token);
            const capture = trace.slice(0, trace.indexOf(read)).findLast(e => e.op === 'capture');
            assert.ok(capture.sourceTag === 'cem-select' && capture.rev === 4 && capture.value === 'low');
            assert.ok(read.eligible && !read.skip && read.rev === capture.rev && read.live === capture.value && read.raw === 'high' &&
                read.request === '1' && trace[trace.indexOf(read) + 2].local === read.raw);
            queue.push({ capture, read });
        }
        continue;
    }
    if (secondReturn) {
        assert.ok(originalReplay === 'guard' && lateChooser === 'guard' && ['observe', 'guard'].includes(denseScalar) &&
            ['apply', 'veto'].includes(closeReconcile) && rows.length === 24, path);
        for (const [i, row] of rows.entries())
            recordSecondReturn([...row.trace, ...row.reopened.trace.slice(1)], second, guardDenseEdits, path + '#' + i, recordedGuard);
        continue;
    }
    assert.ok(originalReplay && (!lateChooser || closeReconcile) && !denseScalar && rows.length === 24, path);
    for (const row of rows) {
        const history = [...row.trace, ...row.reopened.trace.slice(1)];
        if (closeReconcile) {
            recordDenseScalars(history, scalars[engine]);
            continue;
        }
        const i = history.findIndex(e => e.host === 'chooser' && e.op === 'model-before' && e.valueRequested);
        if (i < 0) continue;
        const read = history[i], after = history[i + 1];
        assert.ok(read.initialized && !read.typed && !read.modeChanged && !read.payloadChanged);
        assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.local === read.raw);
        const events = history.slice(0, i).filter(e => ['capture', 'snapshot', 'attribute'].includes(e.op));
        recorded[engine].push({ events, read, reversed: read.local === read.value && after.local !== read.value });
    }
}

if (guardDenseEdits) assert.ok(second.some(entry => entry.follow),
    'Pass second-return profiles containing dense-to-dense conflicts');

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select size="4"></cem-select><cem-dialog><cem-select size="3"></cem-select></cem-dialog></main>');
        await page.addScriptTag({ content: model });
        const observer = await page.evaluateHandle(() => {
            const original = document.querySelector('cem-select'), dialog = document.querySelector('cem-dialog');
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[original, binding], [dialog, binding]]),
                instanceStates: new Map([[owner, { slices: {}, eventPayloads: {} }]]),
            };
            const reads = [], scalars = [];
            return { recording: true, reads, scalars, start() { reads.length = scalars.length = 0; },
                write(e) {
                    if (e.op === 'original-read' || e.op === 'chooser-read') reads.push([e.fresh, e.skip]);
                    if (e.op === 'dense-scalar') scalars.push(e);
                } };
        });
        await page.locator('main').evaluate(installOriginalReplay, { observer, mode: 'guard' });
        await page.locator('main').evaluate(installLateChooser, { observer, mode: 'guard', denseScalar: 'guard', guardDenseEdits, guardOriginalCapture });
        const results = await observer.evaluate(probe => {
            const owner = document.querySelector('main'), original = owner.querySelector('cem-select');
            const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
            const outcomes = {};
            for (const test of ['early', 'late', 'current', 'unchanged', 'wrong-token', 'wrong-source',
                'different-live', 'pending', 'typed', 'detached', 'reset']) {
                probe.start();
                const local = { initialized: true, mode: 'single-listbox', radio: false,
                    context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
                    options: ['low', 'normal', 'high'].map(value => ({ value })),
                    selection: new Set([test === 'different-live' ? 'low' : 'high']),
                    authoredValue: test === 'unchanged' ? 'normal' : 'low' };
                Object.defineProperty(original, 'value', { configurable: true, get: () => [...local.selection][0] });
                const capture = (sourceTag, rev, value) => {
                    state.slices.priority = value;
                    state.eventPayloads.priority = { revision: rev };
                    probe.write({ op: 'capture', sourceTag, rev, value });
                };
                capture('cem-dialog', 2, 'normal');
                probe.write({ op: 'snapshot', host: 'owner', renderToken: 7, rendered: 'normal', rev: 2, value: 'normal' });
                if (test === 'late') capture('cem-select', 3, 'high');
                original.setAttribute('value', 'normal');
                original.setAttribute('value-request', '2');
                probe.write({ op: 'attribute', host: 'original', name: 'value-request', attempted: '2', to: '2',
                    source: test === 'wrong-source' ? 'dialog' : 'owner', renderToken: test === 'wrong-token' ? 8 : 7 });
                if (test === 'reset') probe.start();
                if (!['current', 'unchanged', 'late'].includes(test)) capture('cem-select', 3, 'high');
                if (test === 'pending') local.pendingValues = ['normal'];
                if (test === 'detached') original.remove();
                const prepared = test === 'typed' ? { input: { values: ['normal'] }, equal: true } : undefined;
                window.synchronizeModel(original, local, prepared);
                const first = original.value;
                window.synchronizeModel(original, local, prepared);
                outcomes[test] = [first, original.value, local.valueRequest, [...probe.reads]];
                if (test === 'detached') owner.prepend(original);
            }
            return outcomes;
        });
        for (const [test, result] of Object.entries(results)) {
            const guard = test === 'early' || test === 'late';
            const value = guard ? 'high' : 'normal';
            assert.deepEqual(result, [value, value, '2', guard ? [[true, true], [false, true]] : [[true, false]]], test);
        }
        console.log(type.name(), Object.keys(results).length, 'controlled original replay checks passed');
        const chooser = await observer.evaluate(checkChooser);
        for (const [test, result] of Object.entries(chooser)) {
            const guarded = ['before-write', 'after-write', 'before-payload', 'same-scalar'].includes(test);
            const value = guarded ? 'high' : 'low';
            const reads = guarded ? [[true, true]] : [[true, false]];
            if (guarded && test !== 'same-scalar') reads.push([false, true]);
            assert.deepEqual(result, [value, value, '3', reads], test);
        }
        console.log(type.name(), Object.keys(chooser).length, 'controlled late chooser checks passed');
        if (guardOriginalCapture) {
            await observer.evaluate(p => { p.fromOriginal = true; });
            const original = await observer.evaluate(checkChooser);
            for (const [test, result] of Object.entries(original)) {
                const protectedRead = ['before-write', 'after-write', 'before-payload', 'same-scalar', 'newer-local', 'newer-original'].includes(test);
                const first = protectedRead ? 'high' : 'low';
                const second = test.startsWith('newer-') ? 'normal' : first;
                const reads = [[true, protectedRead]];
                if (protectedRead && test !== 'same-scalar') reads.push([false, true]);
                assert.deepEqual(result, [first, second, '3', reads], test);
            }
            console.log(type.name(), Object.keys(original).length, 'controlled original capture checks passed');
        }
        if (queue.length) {
            const fixture = await recordedHigh('recorded');
            const outcomes = await observer.evaluate(replayQueue, { queue, fixture });
            for (const [i, outcome] of outcomes.entries()) {
                const { read } = queue[i];
                assert.deepEqual(outcome, ['low', 'low', '1', [[read.fresh, true], [false, true]]]);
            }
            console.log(type.name(), outcomes.length, 'recorded queued reversals prevented');
        }
        await checkDenseScalars(observer, scalars[type.name()], type.name());
        // Run the same recorded inputs in both engines, independent of
        // which browser happened to encounter a particular ordering.
        if (second.length) await checkDenseScalars(observer, second, type.name(), guardDenseEdits);
        const cases = recorded[type.name()];
        if (cases.length) {
            const skips = await observer.evaluate((probe, cases) => {
                const owner = document.querySelector('main'), chooser = owner.querySelector('cem-dialog cem-select');
                const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
                return cases.map(({ events, read }) => {
                    probe.start();
                    for (const event of events) probe.write(event);
                    const last = events.findLast(e => e.op === 'capture');
                    state.slices.priority = last.value;
                    state.eventPayloads.priority = { revision: last.rev, currentTarget: { tag: last.sourceTag } };
                    Object.defineProperty(chooser, 'value', { configurable: true, value: read.local });
                    // This decision does not depend on the previous scalar.
                    return window.priorityReplayRequest(chooser, read.valueRequest, true, read.raw, undefined, true);
                });
            }, cases);
            assert.deepEqual(skips, cases.map(c => c.reversed));
            console.log(type.name(), skips.filter(Boolean).length, 'reversals identified in', cases.length, 'prior reads');
        }
    } finally {
        await browser.close();
    }
}

// Supply distinct owner and dialog tokens and an unrelated payload counter.
// A matching scalar alone must never be enough to suppress an assignment.
function checkChooser(probe) {
    const owner = document.querySelector('main'), dialog = owner.querySelector('cem-dialog');
    const chooser = dialog.querySelector('cem-select');
    const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
    const dense = owner.querySelector('cem-select');
    const extra = probe.fromOriginal ? ['missing-scalar', 'scalar-source', 'scalar-token', 'scalar-value',
        'different-dense', 'different-revision', 'different-source', 'newer-local', 'newer-original'] : [];
    const outcomes = {};
    for (const test of ['before-write', 'after-write', 'before-payload', 'same-scalar', 'current',
        'current-unchanged', 'wrong-origin', 'owner-token', 'payload', 'dialog-token', 'wrong-request',
        'wrong-source', 'different-live', 'different-owner', 'pending', 'typed', 'detached', 'reset', ...extra]) {
        probe.start();
        const local = { initialized: true, mode: 'single-listbox', radio: false,
            context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
            options: ['low', 'normal', 'high'].map(value => ({ value })),
            selection: new Set([test === 'different-live' ? 'normal' : 'high']),
            authoredValue: ['same-scalar', 'current-unchanged'].includes(test) ? 'low' : 'high' };
        Object.defineProperty(chooser, 'value', { configurable: true, get: () => [...local.selection][0] });
        const capture = (sourceTag, rev, value) => {
            state.slices.priority = value;
            state.eventPayloads.priority = { revision: rev, currentTarget: { tag: sourceTag } };
            probe.write({ op: 'capture', sourceTag, rev, value });
        };
        const edit = () => {
            if (probe.fromOriginal) {
                Object.defineProperty(dense, 'value', { configurable: true, value: test === 'different-dense' ? 'normal' : 'high' });
                capture('cem-select', 4, 'high');
            } else capture('cem-dialog', 4, 'high');
        };
        capture(test === 'wrong-origin' ? 'cem-dialog' : 'cem-select', 3, 'low');
        probe.write({ op: 'snapshot', host: 'owner', renderToken: 7, rendered: 'low', rev: 3, value: 'low' });
        if (test === 'before-payload') edit();
        probe.write({ op: 'attribute', host: 'dialog', source: 'owner', name: 'data-cem-data-revision',
            attempted: '31', to: '31', renderToken: test === 'owner-token' ? 8 : 7 });
        probe.write({ op: 'snapshot', host: 'dialog', renderToken: 19, dataRevision: test === 'payload' ? '32' : '31',
            rendered: 'low', request: test === 'wrong-request' ? '2' : '3' });
        if (test === 'before-write') edit();
        chooser.setAttribute('value', 'low');
        if (probe.fromOriginal && test !== 'missing-scalar')
            probe.write({ op: 'attribute', host: 'chooser', source: test === 'scalar-source' ? 'owner' : 'dialog',
                name: 'value', attempted: 'low', to: test === 'scalar-value' ? 'normal' : 'low',
                renderToken: test === 'scalar-token' ? 20 : 19 });
        chooser.setAttribute('value-request', '3');
        probe.write({ op: 'attribute', host: 'chooser', source: test === 'wrong-source' ? 'owner' : 'dialog',
            name: 'value-request', attempted: '3', to: '3', renderToken: test === 'dialog-token' ? 20 : 19 });
        if (test === 'reset') probe.start();
        if (!['before-payload', 'before-write', 'current', 'current-unchanged'].includes(test)) edit();
        if (test === 'different-revision') state.eventPayloads.priority.revision++;
        if (test === 'different-source') state.eventPayloads.priority.currentTarget.tag = 'cem-dialog';
        if (test === 'different-owner') state.slices.priority = 'normal';
        if (test === 'pending') local.pendingValues = ['low'];
        if (test === 'detached') chooser.remove();
        const prepared = test === 'typed' ? { input: { values: ['low'] }, equal: true } : undefined;
        window.synchronizeModel(chooser, local, prepared);
        const first = chooser.value;
        if (test.startsWith('newer-')) {
            local.selection = new Set(['normal']);
            if (test === 'newer-original')
                Object.defineProperty(dense, 'value', { configurable: true, value: 'normal' });
            capture(test === 'newer-local' ? 'cem-dialog' : 'cem-select', 5, 'normal');
        }
        window.synchronizeModel(chooser, local, prepared);
        outcomes[test] = [first, chooser.value, local.valueRequest, [...probe.reads]];
        if (test === 'detached') dialog.append(chooser);
    }
    return outcomes;
}

// Reuse the actual initial stamp state for each historical failure. The
// second read checks the scalar echo after the stamp has been consumed.
function replayQueue(probe, { queue, fixture }) {
    const owner = document.querySelector('main'), dense = owner.querySelector('cem-select');
    const chooser = owner.querySelector('cem-dialog cem-select');
    const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
    return queue.map(({ read, capture }) => {
        probe.start();
        for (const event of fixture.chain) probe.write(event);
        probe.write(capture);
        state.slices.priority = capture.value;
        state.eventPayloads.priority = { revision: capture.rev, currentTarget: { tag: capture.sourceTag } };
        const local = { initialized: true, mode: 'single-listbox', radio: false,
            context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
            options: ['low', 'normal', 'high'].map(value => ({ value })),
            selection: new Set([read.live]), authoredValue: read.previous,
            valueRequest: read.fresh ? null : read.request };
        Object.defineProperty(chooser, 'value', { configurable: true, get: () => [...local.selection][0] });
        Object.defineProperty(dense, 'value', { configurable: true, value: capture.value });
        chooser.setAttribute('value', read.raw);
        chooser.setAttribute('value-request', read.request);
        window.synchronizeModel(chooser, local);
        const first = chooser.value;
        window.synchronizeModel(chooser, local);
        return [first, chooser.value, local.valueRequest, [...probe.reads]];
    });
}
