// Feed the same recorded post-key publications to both fixture policies.
// This isolates revision checks from timing. Live runs cover real input.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { installDenseMarkerCorrection } from './priority-dense-marker-correction.mjs';
import { auditDenseMarkers } from './priority-dense-marker-report.mjs';
import { auditActiveMarkers } from './priority-marker-report.mjs';

const cases = [];
for (const file of process.argv.slice(2)) {
    const profile = JSON.parse(await readFile(file, 'utf8'));
    assert.ok(profile.activeMarkers && !profile.protectSilentRepeat && profile.rows.length === 24);
    for (const [i, row] of profile.rows.entries()) {
        const group = {};
        auditActiveMarkers(row, { activeMarkers: true });
        auditDenseMarkers(row, group, i, true, true, true);
        const { rollbackBeforeKeyup, rollbackAfterKeyup } = group.original;
        if (!rollbackBeforeKeyup && !rollbackAfterKeyup) continue;
        const { trace, denseMarkers: m } = row.reopened;
        const key = trace.findLastIndex(e => e.step === 'keydown');
        const pub = trace.findIndex((e, j) => j > key && e.op === 'publish' && e.host === 'original');
        const event = m.publications.find(p => p.token === trace[pub].renderToken);
        assert.equal(event.ops.length, 7);
        assert.deepEqual(event.before, m.closes.at(-1).after);
        const current = m.publications.at(-1);
        assert.equal(m.publications.at(-2), event);
        assert.deepEqual(current.after, event.before);
        assert.equal(current.ops.length, 7);
        const history = [...row.trace, ...trace.slice(1, pub)];
        const capture = history.findLast(e => e.op === 'capture');
        const snapshot = history.find(e => e.op === 'snapshot' && e.host === 'original' && e.renderToken === event.token);
        const previous = history.slice(0, history.indexOf(snapshot)).findLast(e => e.op === 'capture');
        const planFor = id => m.plans[id].map((n, j) => ({ key: m.ids[j], id: n.id, role: n.role,
            selected: n['aria-selected'], active: n['data-active'], descendant: n['aria-activedescendant'] }));
        const markers = { ids: m.ids, closes: m.closes, outside: m.outside,
            publications: m.publications.slice(0, m.publications.indexOf(event)) };
        cases.push({ label: file + '#' + i, markers, plan: planFor(event.next), event, capture, previous, snapshot,
            current, currentPlan: planFor(current.next),
            currentSnapshot: trace.find(e => e.op === 'snapshot' && e.host === 'original' && e.renderToken === current.token),
            tail: trace.slice(key, pub), beforeUp: !!rollbackBeforeKeyup });
    }
}
assert.ok(cases.some(c => c.beforeUp) && cases.some(c => !c.beforeUp), 'Pass baseline profiles spanning keyup');
const refusals = ['no-close', 'untrusted', 'wrong-key', 'wrong-focus', 'wrong-revision', 'no-setter',
    'silent-setter', 'different-setter', 'missing-local', 'local-write', 'input', 'change', 'later-key',
    'later-capture', 'newer-same-value', 'newer-snapshot', 'owner-revision', 'owner-replaced',
    'focus-left', 'reopened', 'replaced-row', 'failed', 'wrong-token', 'outside', 'reset'];
for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        for (const enabled of [false, true]) {
            const page = await browser.newPage();
            await page.setContent('<main><cem-select><div tabindex="0" role="listbox">' +
                ['Low', 'Normal', 'High'].map(v => '<div role="option">' + v + '</div>').join('') +
                '</div></cem-select><cem-dialog><dialog><cem-select></cem-select></dialog></cem-dialog></main>');
            const observer = await page.evaluateHandle(() => {
                window.cemPlaygroundRuntime = { sliceEventBindings: new Map(), instanceStates: new Map(),
                    processingRenderPlans: new Map(), renderTokens: new Map() };
                const owner = document.querySelector('main');
                for (const host of owner.children)
                    window.cemPlaygroundRuntime.sliceEventBindings.set(host, { instance: new WeakRef(owner) });
                return { start() {}, write() {}, repeatSample() {} };
            });
            await page.locator('main').evaluate(installDenseMarkerCorrection,
                { observer, protectLateMarkers: true, protectSilentRepeat: enabled });
            const results = await observer.evaluate((probe, { cases, refusals }) => {
                const owner = document.querySelector('main'), dense = owner.firstChild, list = dense.firstChild;
                const nodes = [list, ...list.children], runtime = window.cemPlaygroundRuntime;
                const binding = runtime.sliceEventBindings.get(dense);
                const changes = new MutationObserver(() => {});
                changes.observe(list, { subtree: true, attributeOldValue: true });
                function run(input, test) {
                    const { markers, plan, event, capture, previous, snapshot, tail,
                        current, currentPlan, currentSnapshot } = structuredClone(input);
                    const key = tail[0], live = key.lists[0];
                    const priority = { revision: capture.rev, currentTarget: { tag: capture.sourceTag } };
                    runtime.sliceEventBindings.set(dense, binding);
                    runtime.instanceStates.set(owner, { slices: { priority: capture.value }, eventPayloads: { priority } });
                    runtime.processingRenderPlans.set(dense, { renderPlanId: event.next, priorityMarkers: plan });
                    runtime.renderTokens.set(dense, event.token);
                    Object.assign(dense, { value: live.live, selectedIndex: live.index, selectedValues: live.values });
                    owner.querySelector('dialog').open = false;
                    list.focus();
                    const paint = state => nodes.forEach((node, i) => {
                        node.id = plan[i].id;
                        node.setAttribute('data-cem-render-node-id', markers.ids[i]);
                        for (const [name, value] of Object.entries(state[i])) node.setAttribute(name, value);
                    });
                    paint(event.before);
                    probe.start();
                    for (const e of [previous, snapshot, capture]) probe.write(e);
                    if (test !== 'no-close') probe.closeRevision();
                    // Exercise the original keydown cutoff. The new policy
                    // consumes the recorded trusted sample, not this event.
                    list.dispatchEvent(new KeyboardEvent('keydown', { key: key.key }));
                    if (test === 'untrusted') key.trusted = false;
                    if (test === 'wrong-key') key.key = key.key === 'Home' ? 'End' : 'Home';
                    if (test === 'wrong-focus') key.focus = 1;
                    if (test === 'wrong-revision') key.rev++;
                    for (const e of tail) {
                        if (e.op === 'slices') {
                            if (test === 'no-setter') continue;
                            if (test === 'silent-setter') e.silent = true;
                            if (test === 'different-setter') e.incoming = 'normal';
                        }
                        if (e.op === 'local-markers') {
                            if (test === 'missing-local') continue;
                            if (test === 'local-write') e.writes.push({});
                        }
                        if (e.op) probe.write(e);
                        else probe.repeatSample(e);
                    }
                    const replacement = nodes[2].cloneNode(true);
                    switch (test) {
                        case 'input': case 'change': probe.repeatSample({ step: test }); break;
                        case 'later-key': probe.repeatSample({ ...key, key: 'ArrowDown' }); break;
                        case 'later-capture': probe.write({ ...capture, sourceTag: 'cem-select', rev: capture.rev + 1, value: 'normal' }); break;
                        case 'newer-same-value': probe.write({ ...capture, rev: capture.rev + 1 }); break;
                        case 'newer-snapshot': probe.write({ ...snapshot, renderToken: event.token + 1 }); break;
                        case 'owner-revision': priority.revision++; break;
                        case 'owner-replaced': runtime.sliceEventBindings.delete(dense); break;
                        case 'focus-left': list.blur(); list.focus(); break;
                        case 'reopened': owner.querySelector('dialog').open = true; break;
                        case 'replaced-row': nodes[2].replaceWith(replacement); break;
                        case 'failed': event.status = 'rejected'; break;
                        case 'wrong-token': event.token++; break;
                        case 'outside': markers.outside.push({}); break;
                        case 'reset': probe.start(); break;
                    }
                    paint(event.after);
                    changes.takeRecords();
                    const receipt = probe.correctDenseMarkers(markers, event, nodes);
                    const count = changes.takeRecords().length;
                    const again = probe.correctDenseMarkers(markers, event, nodes);
                    if (test === 'replaced-row') replacement.replaceWith(nodes[2]);
                    const matches = state => nodes.every((node, i) => Object.entries(state[i])
                        .every(([name, value]) => node.getAttribute(name) === value));
                    const result = [!!receipt, !!receipt?.afterRepeat, count, !!again, changes.takeRecords().length,
                        matches(event.before), matches(event.after)];
                    if (!test) {
                        // Deliver the recorded current worker patch to the same DOM.
                        // A repeat must never consume or rewrite that publication.
                        probe.write(currentSnapshot);
                        runtime.renderTokens.set(dense, current.token);
                        runtime.processingRenderPlans.set(dense, { renderPlanId: current.next, priorityMarkers: currentPlan });
                        for (const op of current.ops) nodes[markers.ids.indexOf(op.id)].setAttribute(op.name, op.to);
                        changes.takeRecords();
                        markers.publications.push(event);
                        if (probe.correctDenseMarkers(markers, current, nodes) || changes.takeRecords().length ||
                            !matches(current.after)) throw Error(input.label);
                    }
                    return result;
                }
                return cases.map(c => [run(c), ...refusals.map(test => run(c, test))]);
            }, { cases, refusals: enabled ? refusals : [] });
            const untouched = [false, false, 0, false, 0, false, true];
            for (const [i, [actual, ...checks]] of results.entries()) {
                assert.deepEqual(actual, enabled ? [true, true, 5, false, 0, true, false] : untouched, cases[i].label);
                checks.forEach((check, j) => assert.deepEqual(check, untouched, cases[i].label + ' ' + refusals[j]));
            }
            console.log(type.name(), enabled ? 'protected' : 'reproduced', cases.length,
                'rollbacks, refusals per case', enabled ? refusals.length : 0);
            await page.close();
        }
    } finally {
        await browser.close();
    }
}
