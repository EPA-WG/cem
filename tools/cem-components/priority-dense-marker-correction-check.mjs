// Replay the final original publication after the last key, independently
// of the live comparison. Each case starts with its recorded DOM state.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { installDenseMarkerCorrection } from './priority-dense-marker-correction.mjs';
import { auditDenseMarkers } from './priority-dense-marker-report.mjs';

const cases = [];
let noPublication = 0;
for (const path of process.argv.slice(2)) {
    const profile = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(profile.traceDenseMarkers && !profile.correctDenseMarkers && profile.rows.length === 24, path);
    for (const [i, row] of profile.rows.entries()) {
        auditDenseMarkers(row, {}, i);
        const { denseMarkers: m, trace } = row.reopened;
        const pub = trace.findLastIndex(e => e.op === 'publish' && e.host === 'original');
        if (pub < trace.findLastIndex(e => e.step === 'keydown')) {
            noPublication++;
            continue;
        }
        const event = m.publications.at(-1);
        assert.equal(event.token, trace[pub].renderToken);
        const prefix = [...row.trace, ...trace.slice(1, pub)];
        const closes = prefix.filter(e => e.step === 'close-ready');
        const capture = prefix.findLast(e => e.op === 'capture');
        const snapshot = prefix.findLast(e => e.op === 'snapshot' && e.host === 'original');
        const live = trace.at(-1).lists[0];
        const plan = m.plans[event.next].map((node, j) => ({
            key: m.ids[j], id: node.id, role: node.role, selected: node['aria-selected'],
            active: node['data-active'], descendant: node['aria-activedescendant'],
        }));
        const markers = { ids: m.ids, outside: m.outside, publications: m.publications.slice(0, -1),
            closes: m.closes.map((close, j) => ({ ...close, rev: closes[j].rev })) };
        cases.push({ label: path + '#' + i, markers, plan, event, capture, snapshot, live,
            stale: live.descendant !== row.secondReturn.expected });
    }
}
const positive = cases.find(c => c.stale);
assert.ok(positive, 'Pass uncorrected dense marker profiles with a stale original');
const refusals = ['failed', 'token', 'previous', 'plan-id', 'plan-selection', 'plan-descendant',
    'patch', 'structural', 'mutation', 'outside', 'intervening', 'prior-repair', 'missing-close-write',
    'wrong-close-write', 'close-revision', 'owner-revision', 'owner-value', 'wrong-source',
    'wrong-capture', 'new-edit', 'snapshot', 'live', 'index', 'values', 'multiple', 'form',
    'detached', 'replaced', 'changed-id', 'changed-marker', 'reset'];

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select><div role="listbox">' +
            ['low', 'normal', 'high'].map(v => '<div role="option">' + v + '</div>').join('') +
            '</div></cem-select><cem-dialog><cem-select></cem-select></cem-dialog></main>');
        const observer = await page.evaluateHandle(() => {
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[owner.firstChild, binding], [owner.lastChild, binding]]),
                renderTokens: new Map(), processingRenderPlans: new Map(), instanceStates: new Map(),
            };
            return { start() {}, write() {} };
        });
        await page.locator('main').evaluate(installDenseMarkerCorrection, observer);
        const results = await observer.evaluate((probe, { cases, refusals }) => {
            const owner = document.querySelector('main'), dense = owner.firstChild, list = dense.firstChild;
            const nodes = [list, ...list.children], runtime = window.cemPlaygroundRuntime;
            const mutations = new MutationObserver(() => {});
            mutations.observe(list, { subtree: true, attributes: true });
            function run(input, test) {
                const { markers, plan, event, capture, snapshot, live } = structuredClone(input);
                const close = markers.closes.findLast(c => c.writes.length);
                const state = { slices: { priority: capture.value }, eventPayloads: { priority: {
                    revision: capture.rev, currentTarget: { tag: capture.sourceTag },
                } } };
                runtime.instanceStates.set(owner, state);
                runtime.processingRenderPlans.set(dense, { renderPlanId: event.next, priorityMarkers: plan });
                runtime.renderTokens.set(dense, event.token);
                Object.assign(dense, { value: live.live, selectedIndex: live.index, selectedValues: live.values,
                    multiple: test === 'multiple', form: test === 'form' ? {} : null });
                nodes.forEach((node, i) => {
                    node.id = plan[i].id;
                    node.setAttribute('data-cem-render-node-id', markers.ids[i]);
                    for (const [name, value] of Object.entries(event.after[i])) node.setAttribute(name, value);
                });
                probe.start();
                probe.write(capture);
                probe.write(snapshot);
                const replacement = nodes[2].cloneNode(true);
                switch (test) {
                    case 'failed': event.status = 'rejected'; break;
                    case 'token': event.token++; break;
                    case 'previous': event.previous = 'other'; break;
                    case 'plan-id': event.next = 'other'; break;
                    case 'plan-selection': plan[2].active = 'true'; break;
                    case 'plan-descendant': plan[0].descendant = plan[2].id; break;
                    case 'patch': event.ops.push({}); break;
                    case 'structural': event.structural.push({}); break;
                    case 'mutation': event.writes.push({}); break;
                    case 'outside': markers.outside.push({}); break;
                    case 'intervening': markers.publications.push({ writes: [{}] }); break;
                    case 'prior-repair': markers.publications.push({ correction: {} }); break;
                    case 'missing-close-write': close.writes.pop(); break;
                    case 'wrong-close-write': close.writes[0].from = 'unexpected'; break;
                    case 'close-revision': markers.closes.at(-1).rev++; break;
                    case 'owner-revision': state.eventPayloads.priority.revision++; break;
                    case 'owner-value': state.slices.priority = 'normal'; break;
                    case 'wrong-source': state.eventPayloads.priority.currentTarget.tag = 'cem-dialog'; break;
                    case 'wrong-capture': capture.rev++; break;
                    case 'new-edit': probe.write({ ...capture, rev: capture.rev + 1 }); break;
                    case 'snapshot': snapshot.rendered = 'normal'; break;
                    case 'live': dense.value = 'normal'; break;
                    case 'index': dense.selectedIndex = 1; break;
                    case 'values': dense.selectedValues = ['normal']; break;
                    case 'detached': dense.remove(); break;
                    case 'replaced': nodes[2].replaceWith(replacement); break;
                    case 'changed-id': nodes[3].id += '-other'; break;
                    case 'changed-marker': nodes[3].setAttribute('data-active', 'unexpected'); break;
                    case 'reset': probe.start(); break;
                }
                mutations.takeRecords();
                const result = probe.correctDenseMarkers(markers, event, nodes);
                const writes = mutations.takeRecords().length;
                const again = probe.correctDenseMarkers(markers, event, nodes);
                const repeats = mutations.takeRecords().length;
                if (test === 'detached') owner.prepend(dense);
                if (test === 'replaced') replacement.replaceWith(nodes[2]);
                const aligned = list.getAttribute('aria-activedescendant') === plan[0].descendant &&
                    nodes.slice(1).every((row, i) => row.getAttribute('aria-selected') === plan[i + 1].selected &&
                        row.getAttribute('data-active') === plan[i + 1].active);
                return [!!result, writes, !!again, repeats, aligned];
            }
            const example = cases.find(c => c.stale);
            return { checks: refusals.map(test => run(example, test)), history: cases.map(c => run(c)) };
        }, { cases, refusals });
        for (const [i, test] of refusals.entries())
            assert.deepEqual(results.checks[i].slice(0, 4), [false, 0, false, 0], test);
        for (const [i, entry] of cases.entries())
            assert.deepEqual(results.history[i], [entry.stale, entry.stale ? 5 : 0, false, 0, true], entry.label);
        console.log(type.name(), refusals.length, 'refusals without mutations,', cases.filter(c => c.stale).length,
            'corrected in', cases.length, 'post-key publications,', noPublication, 'without a post-key publication');
    } finally {
        await browser.close();
    }
}
