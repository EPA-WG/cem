// Replay the last chooser publication on the recorded post-patch DOM.
// Keep the actual keyboard timing in the separate second-return runs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { installMarkerCorrection } from './priority-marker-correction.mjs';
import { auditMarkers } from './priority-marker-report.mjs';

const cases = [];
for (const file of process.argv.slice(2)) {
    const profile = JSON.parse(await readFile(file, 'utf8'));
    assert.ok(profile.protectLateMarkers && !profile.correctRepeatMarkers && profile.rows.length === 24, file);
    for (const [i, row] of profile.rows.entries()) {
        const { repeat, trace, markers } = row.reopened;
        if (!repeat || row.secondReturn.repeat) continue;
        auditMarkers(row, {}, true);
        const { plans, publications, ...entry } = markers;
        const event = publications.at(-1);
        const end = trace.findLastIndex(e => e.host === 'chooser' && e.op === 'publish');
        assert.equal(trace[end].renderToken, event.token);
        assert.equal(trace[end].live, row.secondReturn.expected);
        assert.equal(trace[end].value, row.secondReturn.expected);
        const history = trace.slice(trace.findIndex(e => e.step === 'admission'), end);
        const live = trace.at(-1).lists;
        const stale = live[1].descendant !== row.secondReturn.expected;
        assert.equal(stale, !row.reopened.result.final);
        const plan = plans[event.next].map((n, j) => ({ key: entry.ids[j], id: n.id, role: n.role,
            selected: n['aria-selected'], active: n['data-active'], descendant: n['aria-activedescendant'] }));
        cases.push({ label: file + '#' + i, history, live, stale, plan, event,
            markers: { ...entry, publications: publications.slice(0, -1) } });
    }
}
const refusals = ['no-admission', 'no-repeat', 'untrusted', 'chooser-input', 'chooser-change', 'veto',
    'no-close', 'open', 'no-dense-key', 'wrong-key', 'wrong-source', 'newer-edit', 'no-capture',
    'snapshot-first', 'snapshot-live', 'owner', 'original', 'chooser', 'replaced', 'outside',
    'intervening', 'bad-entry', 'wrong-plan', 'wrong-marker', 'wrong-node', 'failed', 'token',
    'operations', 'writes', 'structural'];
assert.ok(cases.some(c => c.stale) && cases.some(c => !c.stale), 'Pass protected baseline profiles with both outcomes');
for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select></cem-select><cem-dialog><dialog><cem-select><div role="listbox">' +
            ['low', 'normal', 'high'].map(v => '<div role="option">' + v + '</div>').join('') +
            '</div></cem-select></dialog></cem-dialog></main>');
        const probe = await page.evaluateHandle(() => {
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = { sliceEventBindings: new Map([[owner.firstChild, binding], [owner.lastChild, binding]]),
                processingRenderPlans: new Map(), renderTokens: new Map(), instanceStates: new Map() };
            return { correctRepeatMarkers: true, write() {} };
        });
        await page.locator('main').evaluate(installMarkerCorrection, probe);
        const results = await probe.evaluate((observer, { cases, refusals }) => {
            const owner = document.querySelector('main'), runtime = window.cemPlaygroundRuntime;
            const [original, chooser] = owner.querySelectorAll('cem-select');
            const list = chooser.firstChild, nodes = [list, ...list.children];
            const changes = new MutationObserver(() => {});
            changes.observe(list, { subtree: true, attributes: true });
            function replay(input, test) {
                const { markers, history, plan, event, live } = structuredClone(input);
                const capture = history.find(e => e.op === 'capture');
                const snapshot = history.find(e => e.op === 'snapshot' && e.host === 'chooser' && e.renderToken === event.token);
                const state = { slices: { priority: live[0].live }, eventPayloads: { priority: {
                    revision: markers.entryRevision, currentTarget: { tag: 'cem-select' },
                } } };
                runtime.instanceStates.set(owner, state);
                runtime.renderTokens.set(chooser, event.token);
                runtime.processingRenderPlans.set(chooser, { renderPlanId: event.next, priorityMarkers: plan });
                [original, chooser].forEach((host, i) => Object.assign(host, { value: live[i].live,
                    selectedIndex: live[i].index, selectedValues: live[i].values }));
                nodes.forEach((node, i) => {
                    node.id = plan[i].id;
                    node.setAttribute('data-cem-render-node-id', markers.ids[i]);
                    for (const [name, value] of Object.entries(event.after[i])) node.setAttribute(name, value);
                });
                observer.entryRevision();
                for (const e of history) {
                    if (e.step === 'keydown' && ['Home', 'End'].includes(e.key)) {
                        if (e.route === 1) {
                            if (test === 'no-repeat') continue;
                            if (test === 'untrusted') e.trusted = false;
                        } else {
                            if (test === 'no-dense-key') continue;
                            if (test === 'wrong-key') e.key = e.key === 'Home' ? 'End' : 'Home';
                        }
                    }
                    if (e.step === 'close-ready') {
                        if (test === 'no-close') continue;
                        if (test === 'veto') observer.repeatSample({ step: 'veto' });
                        if (test === 'chooser-input' || test === 'chooser-change')
                            observer.repeatSample({ step: test.slice(8), route: 1 });
                    }
                    if (e === capture) {
                        if (test === 'no-capture') continue;
                        if (test === 'wrong-source') e.sourceTag = 'cem-dialog';
                        if (test === 'snapshot-first') observer.write(snapshot);
                    }
                    if (e === snapshot && test === 'snapshot-first') continue;
                    if (test !== 'no-admission' || e.step !== 'admission') observer.repeatSample(e);
                    if (e.op) observer.write(e);
                }
                state.eventPayloads.priority.revision = capture.rev;
                const replacement = nodes[2].cloneNode(true);
                owner.querySelector('dialog').open = test === 'open';
                switch (test) {
                    case 'newer-edit': observer.write({ ...capture, rev: capture.rev + 1 }); break;
                    case 'snapshot-live': snapshot.live = 'normal'; break;
                    case 'owner': state.eventPayloads.priority.revision++; break;
                    case 'original': original.value = 'normal'; break;
                    case 'chooser': chooser.selectedValues = ['normal']; break;
                    case 'replaced': nodes[2].replaceWith(replacement); break;
                    case 'outside': markers.outside.push({}); break;
                    case 'intervening': markers.publications.push({ writes: [{}] }); break;
                    case 'bad-entry': markers.entry[0].from = 'unexpected'; break;
                    case 'wrong-plan': event.next = 'other'; break;
                    case 'wrong-marker': plan[2].active = 'true'; break;
                    case 'wrong-node': plan[2].key = 'other'; break;
                    case 'failed': event.status = 'failed'; break;
                    case 'token': event.token++; break;
                    case 'operations': event.ops.push({}); break;
                    case 'writes': event.writes.push({}); break;
                    case 'structural': event.structural.push({}); break;
                }
                changes.takeRecords();
                const receipt = observer.correctMarkers(markers, event, nodes);
                const count = changes.takeRecords().length;
                const again = observer.correctMarkers(markers, event, nodes);
                const repeated = changes.takeRecords().length;
                if (test === 'replaced') replacement.replaceWith(nodes[2]);
                const aligned = nodes.every((node, i) => Object.entries(markers.before[i])
                    .every(([name, value]) => node.getAttribute(name) === value));
                if (receipt && (!receipt.afterRepeat || receipt.rev !== capture.rev || receipt.value !== capture.value))
                    throw Error(input.label);
                return [!!receipt, count, !!again, repeated, aligned];
            }
            const example = cases.find(c => c.stale);
            return { history: cases.map(c => replay(c)), checks: refusals.map(test => replay(example, test)) };
        }, { cases, refusals });
        for (const [i, c] of cases.entries())
            assert.deepEqual(results.history[i], [c.stale, c.stale ? 5 : 0, false, 0, true], c.label);
        for (const [i, test] of refusals.entries())
            assert.deepEqual(results.checks[i].slice(0, 4), [false, 0, false, 0], test);
        console.log(type.name(), cases.filter(c => c.stale).length, 'corrected in', cases.length,
            'repeat/change cases,', refusals.length, 'refusals without mutations');
    } finally {
        await browser.close();
    }
}
