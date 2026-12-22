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
const guardDialogCapture = process.argv.includes('--guard-dialog-capture');
const guardOriginalCapture = process.argv.includes('--guard-original-capture');
const second = [];
const queue = [], returns = [];
for (const path of process.argv.slice(2).filter(arg => arg !== '--guard-dialog-capture' && arg !== '--guard-dense-edits' && arg !== '--guard-original-capture')) {
    const profile = JSON.parse(await readFile(path, 'utf8'));
    const { engine, originalReplay, lateChooser, closeReconcile, denseScalar, secondReturn, guardDenseEdits: recordedGuard, rows } = profile;
    if (guardDialogCapture && profile.correctHighReturn && !profile.returnLow) {
        for (const row of rows) {
            if (row.pass !== false) continue;
            const start = row.trace.findIndex(e => e.step === 'close-ready');
            const index = row.trace.findIndex(e => e.op === 'original-read' && e.origin === 2 && e.rev === 3);
            assert.ok(start >= 0 && index > start && index < row.trace.findIndex(e => e.step === 'return-down'));
            const read = row.trace[index], prefix = row.trace.slice(0, index);
            const sample = prefix.findLast(e => e.lists);
            assert.ok(read.eligible && !read.skip && read.live === 'normal' && read.raw === 'low' &&
                sample.lists[1].live === 'normal' && row.trace[index + 2].local === 'low');
            returns.push({ read, chooserValue: sample.lists[1].live,
                events: prefix.filter(e => ['capture', 'snapshot', 'attribute'].includes(e.op)) });
        }
        continue;
    }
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

if (guardDialogCapture) assert.equal(returns.length, 3, 'Supply both original lost-click reports');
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
        await page.locator('main').evaluate(installOriginalReplay, { observer, mode: 'guard', guardDialogCapture });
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
        if (guardDialogCapture) {
            const cases = await observer.evaluate(checkDialogCapture, returns);
            for (const [test, [first, second, stamp, reads]] of Object.entries(cases)) {
                const blocked = test.startsWith('saved-') || ['late', 'early', 'newer-original', 'newer-dialog', 'current-followup'].includes(test);
                const follow = test === 'current-followup';
                assert.equal(first, blocked ? 'normal' : 'low', test);
                assert.equal(second, follow ? 'low' : test.startsWith('newer-') ? 'high' : first, test);
                assert.equal(stamp, follow ? '4' : '2', test);
                assert.deepEqual(reads, blocked ? [[true, true], [follow, !follow]] : [[true, false]], test);
            }
            console.log(type.name(), Object.keys(cases).length, 'controlled dialog capture checks passed');
        }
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

// Exercise synchronization itself, including the repeated scalar after a
// consumed stamp. Negative cases keep ordinary model handling authoritative.
function checkDialogCapture(probe, returns) {
    const owner = document.querySelector('main'), [dense, chooser] = owner.querySelectorAll('cem-select');
    const dialog = chooser.parentNode, runtime = window.cemPlaygroundRuntime;
    const state = runtime.instanceStates.get(owner), binding = runtime.sliceEventBindings.get(dialog);
    const outcomes = {};
    for (const test of [...returns.map((_, i) => 'saved-' + i),
        'early', 'late', 'current', 'current-followup', 'newer-original', 'newer-dialog',
        'missing-scalar', 'scalar-token', 'scalar-source', 'scalar-value', 'stamp-token', 'stamp-source',
        'stamp-value', 'snapshot', 'old-source', 'capture-host', 'capture-source', 'event-source',
        'revision', 'owner-value', 'live', 'chooser', 'binding', 'detached', 'multiple', 'typed',
        'pending', 'reset', 'missing-snapshot', 'missing-stamp', 'same-value', 'zero-token', 'bad-token', 'stamp-first']) {
        probe.start();
        const local = { initialized: true, mode: 'single-listbox', radio: false,
            context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
            options: ['low', 'normal', 'high'].map(value => ({ value })),
            selection: new Set([test === 'live' ? 'high' : 'normal']), authoredValue: 'high' };
        Object.defineProperty(dense, 'value', { configurable: true, get: () => [...local.selection][0] });
        Object.defineProperty(chooser, 'value', { configurable: true, writable: true, value: 'low' });
        const capture = (rev, value, sourceTag = 'cem-dialog') => {
            state.slices.priority = value;
            state.eventPayloads.priority = { revision: rev, currentTarget: { tag: sourceTag } };
            if (sourceTag === 'cem-dialog') chooser.value = value;
            probe.write({ op: 'capture', host: test === 'capture-host' && rev === 3 ? 'dialog' : 'owner',
                rev, value, sourceTag });
        };
        const update = () => capture(3, test === 'same-value' ? 'low' : 'normal',
            test === 'capture-source' ? 'unknown' : 'cem-dialog');
        const publish = rev => {
            const renderToken = test === 'zero-token' ? 0 : test === 'bad-token' ? 'invalid' : rev + 10;
            if (test !== 'missing-snapshot') probe.write({ op: 'snapshot', host: 'owner', rev, value: 'low',
                rendered: test === 'snapshot' ? 'normal' : 'low', renderToken });
            if (test === 'late') update();
            const attrs = [['scalar', 'value', 'low'], ['stamp', 'value-request', String(rev)]];
            if (test === 'stamp-first') attrs.reverse();
            for (const [key, name, to] of attrs) {
                dense.setAttribute(name, to);
                if (test !== 'missing-' + key) probe.write({ op: 'attribute', host: 'original', name, to,
                    attempted: test === key + '-value' ? 'other' : to,
                    source: test === key + '-source' ? 'dialog' : 'owner',
                    renderToken: test === key + '-token' ? 99 : renderToken });
            }
        };
        if (test.startsWith('saved-')) {
            const { read, events, chooserValue } = returns[Number(test.slice(6))];
            for (const event of events) probe.write(event);
            const latest = events.findLast(e => e.op === 'capture');
            state.slices.priority = read.value;
            state.eventPayloads.priority = { revision: read.rev, currentTarget: { tag: latest.sourceTag } };
            chooser.value = chooserValue;
            local.authoredValue = read.previous;
            local.selection = new Set([read.live]);
            dense.setAttribute('value', read.raw);
            dense.setAttribute('value-request', read.request);
        } else {
            capture(2, 'low', test === 'old-source' ? 'unknown' : 'cem-dialog');
            publish(2);
            if (!['late', 'current'].includes(test)) update();
        }
        if (test === 'event-source') state.eventPayloads.priority.currentTarget.tag = 'cem-select';
        if (test === 'revision') state.eventPayloads.priority.revision++;
        if (test === 'owner-value') state.slices.priority = 'high';
        if (test === 'chooser') chooser.value = 'high';
        if (test === 'binding') runtime.sliceEventBindings.delete(dialog);
        if (test === 'detached') chooser.remove();
        if (test === 'multiple') chooser.multiple = true;
        if (test === 'pending') local.pendingValues = ['low'];
        if (test === 'reset') probe.start();
        const prepared = test === 'typed' ? { input: { values: ['low'] }, equal: true } : undefined;
        window.synchronizeModel(dense, local, prepared);
        const first = dense.value;
        if (test.startsWith('newer-')) {
            local.selection = new Set(['high']);
            capture(4, 'high', test === 'newer-original' ? 'cem-select' : 'cem-dialog');
        }
        if (test === 'current-followup') {
            capture(4, 'low');
            publish(4);
        }
        window.synchronizeModel(dense, local, prepared);
        outcomes[test] = [first, dense.value, local.valueRequest, [...probe.reads]];
        if (test === 'binding') runtime.sliceEventBindings.set(dialog, binding);
        if (test === 'detached') dialog.append(chooser);
        if (test === 'multiple') delete chooser.multiple;
    }
    return outcomes;
}
