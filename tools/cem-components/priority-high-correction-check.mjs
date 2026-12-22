import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, firefox } from 'playwright';
import { installHighCorrection } from './priority-high-correction.mjs';
import { hiddenLowSource } from './priority-high-return.mjs';

const cases = [];
const live = process.argv[2] === '--live';
for (const path of process.argv.slice(live ? 3 : 2)) {
    const profile = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(profile.traceHighReturn && !!profile.correctHighReturn === live && profile.guardOriginalCapture);
    for (const row of profile.rows) {
        const hidden = row.trace.find(e => e.step === 'open-settled');
        if (!hidden || (live ? !row.denseMarkers.publications.at(-1)?.correction?.localLow :
            hidden.lists[0].selected.join() !== 'low')) continue;
        hiddenLowSource(row);
        const { publications, closes, ids, outside } = row.denseMarkers;
        const patch = publications.at(-1);
        const at = row.trace.findIndex(e => e.op === 'publish' && e.host === 'original' && e.renderToken === patch.token);
        assert.ok(at > 0 && closes[1].writes.length === (live ? 0 : 5));
        if (live) delete patch.correction;
        cases.push({ patch, trace: { ids, outside, publications: publications.slice(0, -1), closes: closes.slice(0, 1) },
            history: row.trace.slice(0, at + 1).filter(e => e.step === 'write'), expected: closes[1].after });
    }
}
if (live) assert.ok(cases.length > 0);
else assert.equal(cases.length, 3);

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select><div role="listbox">' +
            ['Low', 'Normal', 'High'].map(name => '<div role="option">' + name + '</div>').join('') +
            '</div></cem-select><cem-dialog><dialog><cem-select></cem-select></dialog></cem-dialog></main>');
        const probe = await page.evaluateHandle(() => {
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[owner.firstChild, binding], [owner.lastChild, binding]]),
                instanceStates: new Map(), processingRenderPlans: new Map(), renderTokens: new Map()
            };
            owner.querySelector('dialog').showModal();
            return { correctDenseMarkers() {} };
        });
        await page.locator('main').evaluate(installHighCorrection, probe);
        const results = await probe.evaluate((observer, cases) => {
            const runtime = window.cemPlaygroundRuntime;
            const owner = document.querySelector('main'), dense = owner.firstChild;
            const chooser = owner.querySelector('dialog cem-select'), list = dense.firstChild;
            const nodes = [list, ...list.children];
            let corrected = 0, refused = 0;
            for (const record of cases) {
                for (const variant of ['valid', 'capture', 'source', 'revision', 'setter', 'live', 'chooser',
                    'low-write', 'local-id', 'low-source', 'intervening', 'prior-token', 'prior-marker', 'next-marker',
                    'request', 'snapshot', 'render-token', 'plan', 'failed', 'patch', 'structural', 'outside',
                    'replaced', 'changed-id', 'drift', 'owner', 'repeat', 'low-snapshot', 'low-token', 'missing-writes', 'missing-record']) {
                    const { patch, trace, history, expected } = structuredClone(record);
                    const state = { slices: { priority: 'high' },
                        eventPayloads: { priority: { revision: 5, currentTarget: { tag: 'cem-dialog' } } } };
                    runtime.instanceStates.set(owner, state);
                    runtime.renderTokens.set(dense, patch.token);
                    runtime.processingRenderPlans.set(dense, { renderPlanId: patch.next, priorityMarkers: structuredClone(patch.nextMarkers) });
                    for (const host of [dense, chooser]) Object.assign(host, { value: 'high', selectedIndex: 2, selectedValues: ['high'] });
                    nodes.forEach((node, i) => {
                        node.id = patch.nextMarkers[i].id;
                        node.setAttribute('data-cem-render-node-id', trace.ids[i]);
                        for (const [key, value] of Object.entries(patch.after[i])) node.setAttribute(key, value);
                    });
                    const local = history.find(e => e.op === 'local-markers' && e.host === 'original');
                    const later = { host: 'original', op: 'slices', incoming: 'normal', silent: false };
                    if (variant === 'capture') history.push({ op: 'capture', rev: 6, sourceTag: 'cem-select', value: 'normal' });
                    if (variant === 'source') state.eventPayloads.priority.currentTarget.tag = 'cem-select';
                    if (variant === 'revision') state.eventPayloads.priority.revision++;
                    if (variant === 'setter') history.splice(-1, 0, later);
                    if (variant === 'repeat') history.splice(-1, 0, { ...later, host: 'chooser', incoming: 'high' });
                    if (variant === 'live') dense.value = 'normal';
                    if (variant === 'chooser') chooser.selectedIndex = 1;
                    if (variant === 'missing-writes') delete local.writes;
                    if (variant === 'missing-record') delete local.before[2];
                    if (variant === 'low-write') local.writes.pop();
                    if (variant === 'local-id') local.ids[2] = 'other';
                    if (variant === 'low-source') history.find(e => e.op === 'capture' && e.rev === 4).sourceTag = 'cem-dialog';
                    if (variant === 'intervening') trace.publications.push({});
                    if (variant === 'prior-token') trace.publications.at(-1).next = 'other';
                    if (variant === 'prior-marker') patch.priorMarkers[3].active = 'false';
                    if (variant === 'next-marker') patch.nextMarkers[1].selected = 'true';
                    const low = history.find(e => e.op === 'snapshot' && e.host === 'original' && e.rev === 4);
                    if (variant === 'low-snapshot') low.rendered = 'normal';
                    if (variant === 'low-token') low.renderToken = patch.token;
                    if (variant === 'request') history.findLast(e => e.op === 'original-read').origin--;
                    if (variant === 'snapshot') history.findLast(e => e.op === 'snapshot' && e.host === 'original').renderToken++;
                    if (variant === 'render-token') runtime.renderTokens.set(dense, patch.token + 1);
                    if (variant === 'plan') runtime.processingRenderPlans.get(dense).renderPlanId = 'other';
                    if (variant === 'failed') patch.status = 'failed';
                    if (variant === 'patch') patch.ops.push({});
                    if (variant === 'structural') patch.structural.push('replace');
                    if (variant === 'outside') trace.outside.push({});
                    if (variant === 'replaced') nodes[3].replaceWith(nodes[3].cloneNode(true));
                    if (variant === 'changed-id') nodes[3].id += '-changed';
                    if (variant === 'drift') nodes[3].setAttribute('data-active', 'true');
                    if (variant === 'owner') state.slices.priority = 'normal';
                    observer.recordedWrites = history;
                    const changes = new MutationObserver(() => {});
                    changes.observe(list, { attributes: true, subtree: true });
                    const receipt = observer.correctDenseMarkers(trace, patch, nodes);
                    const length = changes.takeRecords().length;
                    changes.disconnect();
                    if (variant === 'valid') {
                        if (!receipt?.localLow || receipt.token !== patch.token || length !== 5 || !nodes.every((node, i) =>
                            Object.entries(expected[i]).every(([k, v]) => node.getAttribute(k) === v))) throw Error('Invalid correction');
                        corrected++;
                    } else {
                        if (receipt || length) throw Error('Unexpected correction for ' + variant);
                        refused++;
                    }
                    if (variant === 'replaced') list.lastChild.replaceWith(nodes[3]);
                }
            }
            return { corrected, refused };
        }, cases);
        assert.deepEqual(results, { corrected: cases.length, refused: cases.length * 30 });
        console.log(type.name(), results);
    } finally {
        await browser.close();
    }
}
