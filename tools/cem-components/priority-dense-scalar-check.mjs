import assert from 'node:assert/strict';
import { auditDenseFollowUp } from './priority-dense-scalar-audit.mjs';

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

// Use the actual read boundary, including decisions with no model assignment.
// Only continue a rollback through the next write if there is no intervening
// edit. Never feed a historical post-rollback selection into the guarded run.
export function recordSecondReturn(history, cases, guardDenseEdits, label, recordedGuard = false) {
    const metadata = e => ['capture', 'snapshot', 'attribute'].includes(e.op);
    for (const [i, read] of history.entries()) {
        if (read.op !== 'dense-scalar') continue;
        const { raw, previous, live, origin, rev, value } = read;
        const events = history.slice(0, i).filter(metadata);
        const latest = events.findLast(e => e.op === 'capture');
        assert.ok(latest.rev === rev && latest.value === value && read.eligible && raw !== previous &&
            ['cem-select', 'cem-dialog'].includes(latest.sourceTag), label);
        const conflict = origin < rev && raw !== value && live === value;
        const sameRoute = conflict && latest.sourceTag === 'cem-select';
        const entry = { label, events, raw, previous, live, skip: conflict && (!sameRoute || guardDenseEdits) };
        if (sameRoute) assert.equal(read.skip, recordedGuard, label);
        if (sameRoute && recordedGuard) {
            // The current value needed no second model assignment in the
            // live run. Replay through its attribute write in both modes.
            const later = history.slice(i + 1);
            const write = auditDenseFollowUp(later, read);
            entry.follow = later.slice(0, later.indexOf(write) + 1).filter(metadata);
        } else if (sameRoute) {
            const before = history[i + 1], after = history[i + 2];
            assert.ok(before.op === 'model-before' && before.host === 'original' && before.raw === raw &&
                before.local === live && before.valueRequest === null && !read.skip &&
                after.op === 'model-after' && after.host === 'original' && after.local === raw &&
                after.token === before.token, label);
            const tail = history.slice(i + 3);
            const next = tail.find(e => e.op === 'dense-scalar');
            assert.ok(next && next.origin === rev && next.rev === rev && next.raw === value && next.live === raw, label);
            entry.follow = tail.slice(0, tail.indexOf(next)).filter(metadata);
            const write = entry.follow.findLast(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
            assert.ok(!entry.follow.some(e => e.op === 'capture') && write?.to === value &&
                write.source === 'owner' && write.renderToken === next.ownerToken, label);
        }
        cases.push(entry);
    }
}

export async function checkDenseScalars(observer, recorded, engine, guardDenseEdits) {
    const denseBatch = guardDenseEdits !== undefined;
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
        const edit = { op: 'capture', sourceTag: denseBatch ? 'cem-select' : 'cem-dialog',
            rev: 4, value: test === 'same-value' ? raw : previous };
        const events = [capture, snapshot, write];
        if (test === 'late') events.splice(2, 0, edit);
        else if (test !== 'current') events.push(edit);
        return { test, events, raw, previous, live: test === 'not-yet-live' ? raw : previous,
            skip: (!denseBatch || guardDenseEdits) && ['early', 'late', 'other-end'].includes(test) };
    });
    const cases = [...controls, ...recorded];
    const results = await observer.evaluate((probe, cases) => {
        const owner = document.querySelector('main'), dense = owner.querySelector('cem-select');
        const state = window.cemPlaygroundRuntime.instanceStates.get(owner);
        return cases.map(({ test, events, raw, previous, live, follow }) => {
            probe.start();
            for (const event of events) probe.write(event);
            if (test === 'reset') probe.start();
            const latest = events.findLast(e => e.op === 'capture');
            state.slices.priority = test === 'different-owner' ? 'normal' : latest.value;
            state.eventPayloads.priority = { revision: test === 'wrong-revision' ? 5 : latest.rev,
                currentTarget: { tag: test !== 'wrong-target' ? latest.sourceTag :
                    latest.sourceTag === 'cem-select' ? 'cem-dialog' : 'cem-select' } };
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
            const result = { live: dense.value, authored: local.authoredValue };
            if (test) window.synchronizeModel(dense, local, prepared);
            if (test === 'detached') owner.prepend(dense);
            result.repeated = dense.value;
            result.skips = probe.scalars.map(e => e.skip);
            result.eligible = probe.scalars[0]?.eligible;
            if (follow) {
                for (const event of follow) {
                    probe.write(event);
                    if (event.op === 'attribute' && event.host === 'original' && event.name === 'value')
                        dense.setAttribute('value', event.to);
                }
                window.synchronizeModel(dense, local);
                result.current = { raw: dense.getAttribute('value'), live: dense.value,
                    authored: local.authoredValue, skips: probe.scalars.map(e => e.skip) };

                // Separate controlled continuation. The recorded write is
                // already current after a skip. Return to the old endpoint
                // at a new revision to require a real authored assignment.
                const rev = latest.rev + 1;
                const renderToken = follow.findLast(e => e.host === 'original' && e.name === 'value').renderToken + 1;
                local.selection = new Set([raw]);
                state.slices.priority = raw;
                state.eventPayloads.priority = { revision: rev, currentTarget: { tag: 'cem-select' } };
                probe.write({ op: 'capture', sourceTag: 'cem-select', rev, value: raw });
                probe.write({ op: 'snapshot', host: 'owner', renderToken, rev, value: raw, rendered: raw });
                dense.setAttribute('value', raw);
                probe.write({ op: 'attribute', host: 'original', name: 'value', source: 'owner',
                    renderToken, attempted: raw, to: raw });
                const phases = [];
                window.priorityModelWrite = (host, phase) => { if (host === dense) phases.push(phase); };
                try { window.synchronizeModel(dense, local); }
                finally { delete window.priorityModelWrite; }
                const decision = probe.scalars.at(-1);
                result.returned = { live: dense.value, authored: local.authoredValue, phases,
                    current: decision.origin === rev, eligible: decision.eligible, skip: decision.skip };
            }
            return result;
        });
    }, cases);
    for (const [i, { test, raw, live, previous, skip, follow, label }] of cases.entries()) {
        const expected = skip ? live : raw;
        const reads = skip && test ? [true, true] : test === 'request' ? [] : [skip];
        const { current, returned, eligible, ...initial } = results[i];
        assert.deepEqual(initial, { live: expected, authored: skip ? previous : raw, repeated: expected, skips: reads },
            test ?? label ?? String(i));
        if (!test) assert.equal(eligible, true, label);
        if (follow) {
            assert.deepEqual(current, { raw: live, live, authored: live, skips: skip ? [true] : [false, false] }, label);
            assert.deepEqual(returned, { live: raw, authored: raw, phases: ['before', 'after'],
                current: true, eligible: true, skip: false }, label);
            console.log(engine, label, skip ? 'prevented' : 'reproduced', live, '→', raw,
                'current write and controlled return passed');
        }
    }
    console.log(engine, controls.length, 'controlled dense scalar checks passed,',
        recorded.filter(e => e.skip).length, 'reversals prevented in', recorded.length, 'historical model reads');
}
