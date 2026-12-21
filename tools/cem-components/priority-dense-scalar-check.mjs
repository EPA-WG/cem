import assert from 'node:assert/strict';

// Reconstruct only the state at the plain scalar read. Later events
// belong to the historical run and cannot predict a guarded timeline.
export function recordDenseScalars(history, cases) {
    for (const [i, read] of history.entries()) {
        if (read.op !== 'model-before' || read.host !== 'original' || read.valueRequest !== null) continue;
        const prefix = history.slice(0, i);
        const previous = prefix.findLast(e => e.op === 'model-after' && e.host === 'original');
        const after = history[i + 1];
        assert.ok(read.initialized && read.authoredValueChanged && !read.typed && !read.payloadChanged &&
            !read.modeChanged && !read.valueRequested && previous && previous.raw !== read.raw);
        assert.ok(after.op === 'model-after' && after.host === 'original' && after.local === read.raw);
        const events = prefix.filter(e => ['capture', 'snapshot', 'attribute'].includes(e.op));
        cases.push({ events, raw: read.raw, live: read.local, previous: previous.raw,
            skip: read.local === read.value && after.local !== read.value });
    }
}

export async function checkDenseScalars(observer, recorded, engine) {
    const controls = ['early', 'late', 'other-end', 'current', 'same-value', 'not-yet-live',
        'wrong-source', 'wrong-token', 'wrong-origin', 'wrong-target', 'wrong-revision',
        'wrong-snapshot', 'different-owner', 'selected-values', 'pending', 'typed',
        'detached', 'reset', 'request'].map(test => {
        const raw = test === 'other-end' ? 'low' : 'high', previous = raw === 'low' ? 'high' : 'low';
        const capture = { op: 'capture', sourceTag: test === 'wrong-origin' ? 'cem-dialog' : 'cem-select', rev: 3, value: raw };
        const snapshot = { op: 'snapshot', host: 'owner', renderToken: 17,
            rev: test === 'wrong-snapshot' ? 2 : 3, value: raw, rendered: raw };
        const write = { op: 'attribute', host: 'original', name: 'value', attempted: raw, to: raw,
            source: test === 'wrong-source' ? 'dialog' : 'owner', renderToken: test === 'wrong-token' ? 18 : 17 };
        const edit = { op: 'capture', sourceTag: 'cem-dialog', rev: 4, value: test === 'same-value' ? raw : previous };
        const events = [capture, snapshot, write];
        if (test === 'late') events.splice(2, 0, edit);
        else if (test !== 'current') events.push(edit);
        return { test, events, raw, previous, live: test === 'not-yet-live' ? raw : previous,
            skip: ['early', 'late', 'other-end'].includes(test) };
    });
    const cases = [...controls, ...recorded];
    const results = await observer.evaluate((probe, cases) => {
        const owner = document.querySelector('main'), dense = owner.querySelector('cem-select');
        const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
        return cases.map(({ test, events, raw, previous, live }) => {
            probe.start();
            for (const event of events) probe.write(event);
            if (test === 'reset') probe.start();
            const latest = events.findLast(e => e.op === 'capture');
            state.slices.priority = test === 'different-owner' ? 'normal' : latest.value;
            state.eventPayloads.priority = { revision: test === 'wrong-revision' ? 5 : latest.rev,
                currentTarget: { tag: test === 'wrong-target' ? 'cem-select' : latest.sourceTag } };
            const local = { initialized: true, mode: 'single-listbox', radio: false,
                context: { snapshot: () => ({ payload: { nodes: [] } }) }, payloadSignature: '[]',
                options: ['low', 'normal', 'high'].map(value => ({ value })),
                selection: new Set([live]), authoredValue: previous };
            Object.defineProperty(dense, 'value', { configurable: true, get: () => [...local.selection][0] });
            dense.setAttribute('value', raw);
            dense.removeAttribute('value-request');
            dense.toggleAttribute('selected-values', test === 'selected-values');
            if (test === 'request') dense.setAttribute('value-request', '3');
            if (test === 'pending') local.pendingValues = [raw];
            if (test === 'detached') dense.remove();
            const prepared = test === 'typed' ? { input: { values: [raw] } } : undefined;
            window.synchronizeModel(dense, local, prepared);
            const result = [dense.value, local.authoredValue];
            if (test) window.synchronizeModel(dense, local, prepared);
            if (test === 'detached') owner.prepend(dense);
            return [...result, dense.value, probe.scalars.map(e => e.skip), probe.scalars[0]?.eligible];
        });
    }, cases);
    for (const [i, { test, raw, live, previous, skip }] of cases.entries()) {
        const expected = skip ? live : raw;
        const reads = skip && test ? [true, true] : test === 'request' ? [] : [skip];
        assert.deepEqual(results[i].slice(0, 4), [expected, skip ? previous : raw, expected, reads], test ?? String(i));
        if (!test) assert.equal(results[i][4], true);
    }
    console.log(engine, controls.length, 'controlled dense scalar checks passed,',
        recorded.filter(e => e.skip).length, 'reversals prevented in', recorded.length, 'historical model reads');
}
