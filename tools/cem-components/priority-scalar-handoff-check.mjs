import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium, firefox } from 'playwright';
import { installLateChooser } from './priority-late-chooser.mjs';
import { installOriginalReplay } from './priority-original-replay.mjs';
import { model } from './priority-replay-model.mjs';

const bytes = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'f9ccf49dd2b5d7cbb8a5e8a3ec2430ba5a2b302a0bdd06a27136c7db110cd986');
const { setup, trace } = JSON.parse(bytes).rows[0];
const index = trace.findIndex(e => e.op === 'dense-scalar');
const read = trace[index], prefix = trace.slice(0, index);
const focus = prefix.findLast(e => e.step === 'focusin');
assert.ok(!focus.modal && focus.focus === 0 && focus.lists[0].live === 'normal' &&
    read.live === 'normal' && read.previous === 'normal' && read.raw === 'high' && !read.eligible &&
    trace[index + 1].valueRequest === null && trace[index + 2].local === 'high');
const saved = { events: setup.events, prefix: prefix.filter(e => e.step === 'write'), read };

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        for (const enabled of [false, true]) {
            const page = await browser.newPage();
            await page.setContent('<main><cem-select size="4"></cem-select><cem-dialog><cem-select size="3"></cem-select></cem-dialog></main>');
            await page.addScriptTag({ content: model });
            const observer = await page.evaluateHandle(() => {
                const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
                window.cemPlaygroundRuntime = {
                    sliceEventBindings: new Map([[owner.firstChild, binding], [owner.lastChild, binding]]),
                    instanceStates: new Map([[owner, { slices: {}, eventPayloads: {} }]])
                };
                const log = [];
                return { recording: true, log, start() { log.length = 0; }, write(e) { log.push(e); } };
            });
            const demo = page.locator('main');
            await demo.evaluate(installOriginalReplay, { observer, mode: 'guard', guardDialogCapture: true });
            await demo.evaluate(installLateChooser, { observer, mode: 'guard', denseScalar: 'guard',
                guardDenseEdits: true, guardOriginalCapture: true, initialAdmission: true, handoffScalar: enabled });
            const results = await observer.evaluate(replay, { ...saved, enabled });
            for (const [test, result] of Object.entries(results)) {
                const protectedRead = enabled && ['saved', 'newer-original', 'newer-dialog', 'follow'].includes(test);
                const value = protectedRead ? test.startsWith('newer-') ? 'low' : 'normal' :
                    test === 'typed' ? 'low' : 'high';
                assert.deepEqual(result.values, [value, value], test);
                assert.deepEqual(result.phases, protectedRead ? [] : ['before', 'after'], test);
                assert.deepEqual(result.skips, protectedRead ? [true, true] : test === 'request' ? [] : [false], test);
                if (protectedRead) assert.equal(result.origin, 1, test);
                if (test.startsWith('invalid-')) assert.equal(result.seeded, false, test);
                if (test === 'follow') assert.deepEqual(result.follow, ['high', 'high', 4, false], test);
            }
            console.log(type.name(), enabled ? 'on' : 'off', Object.keys(results).length, 'cases', results.saved);
            await page.close();
        }
    } finally {
        await browser.close();
    }
}

// Reconstruct only through the recorded read. Any continuation is a
// separate controlled edit, never a replay of the old timeline after a skip.
function replay(probe, saved) {
    const owner = document.querySelector('main'), dense = owner.firstChild, dialog = owner.lastChild;
    const runtime = window.cemPlaygroundRuntime, state = runtime.instanceStates.get(owner);
    const binding = runtime.sliceEventBindings.get(dialog), outcomes = {};
    const tests = ['saved', 'current', 'newer-original', 'newer-dialog', 'follow', 'replacement', 'reset',
        'owner', 'target', 'revision', 'live', 'request', 'pending', 'typed', 'detached',
        ...['capture', 'source', 'snapshot', 'snapshot-value', 'token', 'zero', 'order', 'duplicate',
            'attempt', 'value', 'rev', 'stamp', 'binding', 'owner', 'attribute'].map(k => 'invalid-' + k)];
    for (const test of saved.enabled ? tests : ['saved']) {
        const { events, prefix, read } = structuredClone(saved);
        const capture = events.find(e => e.op === 'capture');
        const plan = events.find(e => e.op === 'snapshot' && e.host === 'owner');
        const attr = events.find(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
        function current(revision, value, tag) {
            state.slices.priority = value;
            state.eventPayloads.priority = { revision, currentTarget: { tag } };
        }
        probe.start();
        current(1, 'high', 'cem-select');
        dense.removeAttribute('value-request');
        dense.setAttribute('value', read.raw);
        if (test === 'invalid-capture') capture.sourceTag = 'cem-dialog';
        if (test === 'invalid-source') attr.source = 'dialog';
        if (test === 'invalid-snapshot') events.splice(events.indexOf(plan), 1);
        if (test === 'invalid-snapshot-value') plan.rendered = 'normal';
        if (test === 'invalid-token') attr.renderToken++;
        if (test === 'invalid-zero') plan.token = plan.renderToken = attr.renderToken = 0;
        if (test === 'invalid-order') events.reverse();
        if (test === 'invalid-duplicate') events.push({ ...plan });
        if (test === 'invalid-attempt') attr.attempted = 'low';
        if (test === 'invalid-value') attr.to = 'low';
        if (test === 'invalid-rev') attr.rev++;
        if (test === 'invalid-stamp') events.push({ ...attr, name: 'value-request' });
        if (test === 'invalid-binding') runtime.sliceEventBindings.delete(dialog);
        if (test === 'invalid-owner') state.slices.priority = 'normal';
        if (test === 'invalid-attribute') dense.setAttribute('value', 'low');
        probe.seedChooser(events);
        runtime.sliceEventBindings.set(dialog, binding);
        dense.setAttribute('value', read.raw);
        const seeded = !!probe.log.find(e => e.op === 'scalar-handoff')?.setupScalar;
        if (test === 'reset') probe.start();
        if (test !== 'current') for (const e of prefix) {
            if (e.op === 'capture') current(e.rev, e.value, e.sourceTag);
            probe.write(e);
        }
        const edit = (value, sourceTag) => {
            current(4, value, sourceTag);
            probe.write({ op: 'capture', host: 'owner', rev: 4, value, sourceTag });
        };
        const publish = () => {
            probe.write({ op: 'snapshot', host: 'owner', rev: 4, value: 'high', rendered: 'high', renderToken: 15 });
            probe.write({ ...attr, renderToken: 15, rev: 4 });
        };
        if (test.startsWith('newer-')) edit('low', test === 'newer-dialog' ? 'cem-dialog' : 'cem-select');
        if (test === 'replacement') probe.write({ ...attr, renderToken: 22 });
        if (test === 'owner') state.slices.priority = 'low';
        if (test === 'target') state.eventPayloads.priority.currentTarget.tag = 'cem-select';
        if (test === 'revision') state.eventPayloads.priority.revision++;
        if (test === 'request') dense.setAttribute('value-request', '1');
        if (test === 'detached') dense.remove();
        const local = { initialized: true, mode: 'single-listbox', radio: false, authoredValue: read.previous,
            context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
            options: ['low', 'normal', 'high'].map(value => ({ value })),
            selection: new Set([test.startsWith('newer-') || test === 'live' ? 'low' : read.live]) };
        Object.defineProperty(dense, 'value', { configurable: true, get: () => [...local.selection][0] });
        if (test === 'pending') local.pendingValues = ['high'];
        const prepared = test === 'typed' ? { input: { values: ['low'], value: {} }, equal: true } : undefined;
        const phases = [];
        window.priorityModelWrite = (_, phase) => phases.push(phase);
        const values = [];
        for (let i = 0; i < 2; i++) {
            window.synchronizeModel(dense, local, prepared);
            local.authoredSelection = prepared?.input.value;
            values.push(dense.value);
        }
        const reads = probe.log.filter(e => e.op === 'dense-scalar');
        const result = outcomes[test] = { values, seeded, phases: [...phases], origin: reads[0]?.origin,
            skips: reads.map(e => e.skip) };
        if (test === 'follow') {
            edit('high', 'cem-select');
            publish();
            window.synchronizeModel(dense, local);
            const last = probe.log.at(-1);
            result.follow = [dense.value, local.authoredValue, last.origin, last.skip];
        }
        if (test === 'detached') owner.prepend(dense);
    }
    return outcomes;
}
