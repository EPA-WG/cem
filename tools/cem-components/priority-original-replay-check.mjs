// Run the disposable model against controlled publication metadata so
// both engines exercise the race independently of keyboard timing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { traceChoiceModule } from './priority-chooser-writes.mjs';
import { installOriginalReplay, originalReplayModule } from './priority-original-replay.mjs';

const source = originalReplayModule(traceChoiceModule(await readFile(
    'packages/cem-elements/dist/lib/choice-select-capability.js', 'utf8')));
function functions(first, end) {
    const start = source.indexOf('function ' + first + '(');
    const stop = source.indexOf('function ' + end + '(', start);
    assert.ok(start >= 0 && stop > start, first);
    return source.slice(start, stop);
}
const model = functions('synchronizeModel', 'renderSlices') +
    functions('firstSelectedOrEnabledIndex', 'isEnabledIndex') + functions('isDisabled', 'hasExternalFocus');

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select size="4"></cem-select><cem-dialog><cem-select></cem-select></cem-dialog></main>');
        await page.addScriptTag({ content: model });
        const observer = await page.evaluateHandle(() => {
            const original = document.querySelector('cem-select'), dialog = document.querySelector('cem-dialog');
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[original, binding], [dialog, binding]]),
                instanceStates: new Map([[owner, { slices: {}, eventPayloads: {} }]]),
            };
            const reads = [];
            return { recording: true, reads, start() { reads.length = 0; },
                write(e) { if (e.op === 'original-read') reads.push([e.fresh, e.skip]); } };
        });
        await page.locator('main').evaluate(installOriginalReplay, { observer, mode: 'guard' });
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
    } finally {
        await browser.close();
    }
}
