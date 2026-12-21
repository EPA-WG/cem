// Replay the last original publication before or after the final key.
// Each case starts with its recorded DOM state, independent of live timing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { installDenseMarkerCorrection } from './priority-dense-marker-correction.mjs';
import { auditDenseMarkers } from './priority-dense-marker-report.mjs';

const protectLateMarkers = process.argv[2] === '--protect-late-markers';
const cases = [];
let noPublication = 0;
for (const path of process.argv.slice(protectLateMarkers ? 3 : 2)) {
    const profile = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(profile.traceDenseMarkers && !!profile.correctDenseMarkers === protectLateMarkers &&
        !profile.protectLateMarkers && profile.rows.length === 24, path);
    for (const [i, row] of profile.rows.entries()) {
        auditDenseMarkers(row, {}, i, protectLateMarkers);
        const { denseMarkers: m, trace } = row.reopened;
        const key = trace.findLastIndex(e => e.step === 'keydown');
        const start = protectLateMarkers ? trace.findLastIndex(e => e.step === 'close-ready') : key;
        const pub = trace.findLastIndex((e, j) => e.op === 'publish' && e.host === 'original' &&
            (!protectLateMarkers || j < key));
        if (pub < start) {
            noPublication++;
            continue;
        }
        const event = m.publications.find(p => p.token === trace[pub].renderToken);
        assert.ok(event);
        const prefix = [...row.trace, ...trace.slice(1, pub)];
        const closes = prefix.filter(e => e.step === 'close-ready');
        const capture = prefix.findLast(e => e.op === 'capture');
        const snapshot = prefix.findLast(e => e.op === 'snapshot' && e.host === 'original');
        const previous = prefix.slice(0, prefix.indexOf(capture)).findLast(e => e.op === 'capture');
        const live = (protectLateMarkers ? closes.at(-1) : trace.at(-1)).lists[0];
        const planFor = id => m.plans[id].map((node, j) => ({
            key: m.ids[j], id: node.id, role: node.role, selected: node['aria-selected'],
            active: node['data-active'], descendant: node['aria-activedescendant'],
        }));
        const markers = { ids: m.ids, outside: m.outside, publications: m.publications.slice(0, m.publications.indexOf(event)),
            closes: m.closes.map((close, j) => ({ ...close, rev: closes[j].rev })) };
        const stale = protectLateMarkers ? trace[key].lists[0].descendant !== live.live :
            live.descendant !== row.secondReturn.expected;
        let follow;
        if (protectLateMarkers && stale) {
            const final = m.publications.at(-1);
            assert.equal(m.publications.at(-2), event);
            assert.equal(final.ops.length, row.secondReturn.repeat ? 7 : 0);
            follow = { event: final, key: trace[key].key, plan: planFor(final.next), live: trace.at(-1).lists[0],
                capture: trace.slice(key).find(e => e.op === 'capture'),
                snapshot: trace.slice(key).find(e => e.op === 'snapshot' && e.host === 'original' &&
                    e.renderToken === final.token) };
            assert.ok(follow.snapshot && !!follow.capture !== row.secondReturn.repeat);
        }
        cases.push({ label: path + '#' + i, markers, plan: planFor(event.next), event, capture, snapshot, live,
            previous: protectLateMarkers ? previous : undefined, stale, follow });
    }
}
const positive = cases.find(c => c.stale);
assert.ok(positive, 'Pass baseline profiles with a stale original in the selected interval');
const refusals = ['failed', 'token', 'previous', 'plan-id', 'plan-selection', 'plan-descendant',
    'patch', 'structural', 'mutation', 'outside', 'intervening', 'prior-repair',
    ...(protectLateMarkers ? ['no-admission', 'dense-key', 'new-snapshot', 'old-capture', 'bad-op', 'bad-write',
        'close-marker', 'patch-before'] : ['missing-close-write', 'wrong-close-write']),
    'close-revision', 'owner-revision', 'owner-value', 'wrong-source',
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
        await page.locator('main').evaluate(installDenseMarkerCorrection, { observer, protectLateMarkers });
        const results = await observer.evaluate((probe, { cases, refusals }) => {
            const owner = document.querySelector('main'), dense = owner.firstChild, list = dense.firstChild;
            const nodes = [list, ...list.children], runtime = window.cemPlaygroundRuntime;
            const mutations = new MutationObserver(() => {});
            mutations.observe(list, { subtree: true, attributeOldValue: true });
            const matches = state => nodes.every((node, i) => Object.entries(state[i])
                .every(([name, value]) => node.getAttribute(name) === value));
            function run(input, test) {
                const { markers, plan, event, capture, snapshot, live, previous, follow } = structuredClone(input);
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
                if (previous) {
                    if (test === 'old-capture') previous.rev--;
                    probe.write(previous);
                    probe.write(snapshot);
                    probe.write(capture);
                    if (test !== 'no-admission') probe.closeRevision();
                } else {
                    probe.write(capture);
                    probe.write(snapshot);
                }
                const replacement = nodes[2].cloneNode(true);
                switch (test) {
                    case 'dense-key': list.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' })); break;
                    case 'new-snapshot': probe.write({ ...snapshot, renderToken: event.token + 1 }); break;
                    case 'bad-op': event.ops[2].to = 'unexpected'; break;
                    case 'bad-write': event.writes[2].from = 'unexpected'; break;
                    case 'close-marker': markers.closes.at(-1).after[2]['data-active'] = 'unexpected'; break;
                    case 'patch-before': event.before[2]['data-active'] = 'unexpected'; break;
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
                    case 'wrong-source': state.eventPayloads.priority.currentTarget.tag = previous ? 'cem-select' : 'cem-dialog'; break;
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
                const writes = mutations.takeRecords();
                const again = probe.correctDenseMarkers(markers, event, nodes);
                const repeats = mutations.takeRecords().length;
                if (test === 'detached') owner.prepend(dense);
                if (test === 'replaced') replacement.replaceWith(nodes[2]);
                const aligned = previous ? matches(markers.closes.at(-1).after) :
                    list.getAttribute('aria-activedescendant') === plan[0].descendant &&
                    nodes.slice(1).every((row, i) => row.getAttribute('aria-selected') === plan[i + 1].selected &&
                        row.getAttribute('data-active') === plan[i + 1].active);
                // Replay the next recorded key and publication on the protected DOM.
                // A change gets a no-op patch. A repeat gets a full patch.
                if (!test && follow) {
                    const after = markers.closes.at(-1).after;
                    const records = changes => changes.map(({ target, attributeName: name, oldValue: from }) =>
                        ({ id: markers.ids[nodes.indexOf(target)], name, from, to: target.getAttribute(name) }));
                    markers.publications.push({ ...event, protection: { ...result, writes: records(writes), after } });
                    list.dispatchEvent(new KeyboardEvent('keydown', { key: follow.key }));
                    if (follow.capture) {
                        probe.write(follow.capture);
                        state.slices.priority = follow.capture.value;
                        state.eventPayloads.priority = { revision: follow.capture.rev, currentTarget: { tag: 'cem-select' } };
                    }
                    Object.assign(dense, { value: follow.live.live, selectedIndex: follow.live.index, selectedValues: follow.live.values });
                    probe.write(follow.snapshot);
                    const next = follow.event;
                    runtime.processingRenderPlans.set(dense, { renderPlanId: next.next, priorityMarkers: follow.plan });
                    runtime.renderTokens.set(dense, next.token);
                    for (const op of next.ops) nodes[markers.ids.indexOf(op.id)].setAttribute(op.name, op.to);
                    const patch = { ...next, before: after, after: follow.capture ? after : next.after,
                        writes: records(mutations.takeRecords()) };
                    if (!matches(patch.after)) throw Error(input.label);
                    const repair = probe.correctDenseMarkers(markers, patch, nodes);
                    if (!matches(next.after) || (follow.capture ? repair?.protection !== event.token : !!repair) ||
                        mutations.takeRecords().length !== (follow.capture ? 5 : 0)) throw Error(input.label);
                }
                return [!!result, writes.length, !!again, repeats, aligned];
            }
            const example = cases.find(c => c.stale);
            return { checks: refusals.map(test => run(example, test)), history: cases.map(c => run(c)) };
        }, { cases, refusals });
        for (const [i, test] of refusals.entries())
            assert.deepEqual(results.checks[i].slice(0, 4), [false, 0, false, 0], test);
        for (const [i, entry] of cases.entries())
            assert.deepEqual(results.history[i], [entry.stale, entry.stale ? 5 : 0, false, 0, true], entry.label);
        const interval = protectLateMarkers ? 'pre-key' : 'post-key';
        console.log(type.name(), refusals.length, 'refusals without mutations,', cases.filter(c => c.stale).length,
            'corrected in', cases.length, interval, 'publications,', noPublication, 'without a', interval, 'publication');
    } finally {
        await browser.close();
    }
}
