// Replay the original stale patches, reconstructing the four worker
// marker records from the recorded DOM and operations. Live trials use
// the real worker plan and independently test native dispatch.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, firefox } from 'playwright';
import { installDenseMarkerCorrection } from './priority-dense-marker-correction.mjs';

const cases = [];
for (const path of process.argv.slice(2)) {
    const profile = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(profile.returnEdit && !profile.protectInitialHigh);
    for (const row of profile.rows) {
        const { denseMarkers: m, trace } = row;
        const local = row.launch.findLast(e => e.local?.host === 'original').local;
        const [close] = m.closes;
        for (const [index, event] of m.publications.entries()) {
            if (index < close.published || event.after[0]['aria-activedescendant'] !== local.rowIds[2] ||
                event.before[0]['aria-activedescendant'] !== local.rowIds[1]) continue;
            const end = trace.findIndex(e => e.op === 'publish' && e.host === 'original' && e.renderToken === event.token);
            assert.ok(end > trace.findIndex(e => e.step === 'close-ready'));
            const prefix = trace.slice(0, end);
            const afterRepeat = index >= local.published;
            if (afterRepeat) assert.equal(row.choice, 'Normal');
            const source = [...row.setup.events, ...prefix].find(e => e.op === 'snapshot' &&
                e.host === 'original' && e.renderToken === event.token);
            assert.equal(source.rendered, 'high');
            cases.push({ setup: row.setup.events, prefix, event, afterRepeat, rev: source.rev,
                rowIds: local.rowIds, markers: { ids: m.ids, outside: m.outside, closes: m.closes,
                    publications: m.publications.slice(0, index) } });
        }
    }
}
assert.equal(cases.length, 11);
assert.equal(cases.filter(c => c.afterRepeat).length, 5);

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select><div role="listbox" tabindex="0" id="list">' +
            ['Low', 'Normal', 'High'].map(name => '<div role="option">' + name + '</div>').join('') +
            '</div></cem-select><cem-dialog><dialog><cem-select></cem-select></dialog></cem-dialog></main>');
        const probe = await page.evaluateHandle(() => {
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[owner.firstChild, binding], [owner.lastChild, binding]]),
                instanceStates: new Map(), processingRenderPlans: new Map(), renderTokens: new Map()
            };
            return { start() {}, write() {}, repeatSample() {} };
        });
        await page.locator('main').evaluate(installDenseMarkerCorrection, { observer: probe,
            protectLateMarkers: true, protectSilentRepeat: true, protectInitialHigh: true });
        const results = await probe.evaluate((observer, cases) => {
            const runtime = window.cemPlaygroundRuntime;
            const owner = document.querySelector('main'), dense = owner.firstChild, list = dense.firstChild;
            const nodes = [list, ...list.children];
            list.focus();
            function replay(record, variant) {
                const { setup, prefix, event, rowIds, markers } = structuredClone(record);
                const plan = nodes.map((node, i) => {
                    node.id = i ? rowIds[i - 1] : 'list';
                    node.setAttribute('data-cem-render-node-id', markers.ids[i]);
                    const attrs = event.after[i];
                    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
                    return { key: markers.ids[i], id: node.id, role: node.getAttribute('role'),
                        selected: attrs['aria-selected'], active: attrs['data-active'],
                        descendant: attrs['aria-activedescendant'] };
                });
                const state = { slices: { priority: 'normal' },
                    eventPayloads: { priority: { revision: 3, currentTarget: { tag: 'cem-dialog' } } } };
                Object.assign(dense, { value: 'normal', selectedIndex: 1, selectedValues: ['normal'] });
                runtime.instanceStates.set(owner, state);
                runtime.renderTokens.set(dense, event.token);
                runtime.processingRenderPlans.set(dense, { renderPlanId: event.next, priorityMarkers: plan });
                if (variant === 'seed') setup.find(e => e.op === 'capture').value = 'low';
                if (variant === 'middle') prefix.find(e => e.op === 'capture').rev++;
                if (variant === 'source') prefix.find(e => e.op === 'capture').sourceTag = 'cem-select';
                if (variant === 'repeat') prefix.find(e => e.op === 'local-markers' && e.host === 'original').writes.push({});
                observer.start();
                observer.seedHigh(setup);
                for (const e of prefix) {
                    if (e.step === 'close-ready') observer.closeRevision();
                    else if (e.step === 'write') observer.write(e);
                    else observer.repeatSample(e);
                }
                if (variant === 'token') runtime.renderTokens.set(dense, event.token + 1);
                if (variant === 'op') event.ops[0].to = 'other';
                if (variant === 'plan') plan[1].active = 'true';
                if (variant === 'edit') observer.write({ op: 'capture', rev: 4, value: 'low', sourceTag: 'cem-select' });
                if (variant === 'setter') observer.write({ op: 'slices', host: 'original', incoming: 'low', silent: false });
                if (variant === 'snapshot') observer.write({ op: 'snapshot', host: 'original', renderToken: event.token + 1 });
                if (variant === 'revision') state.eventPayloads.priority.revision++;
                const changes = new MutationObserver(() => {});
                changes.observe(list, { attributes: true, subtree: true });
                const receipt = observer.correctDenseMarkers(markers, event, nodes);
                const writes = changes.takeRecords().length;
                changes.disconnect();
                const attrs = receipt ? event.before : event.after;
                const matches = nodes.every((node, i) => Object.entries(attrs[i]).every(([k, v]) => node.getAttribute(k) === v));
                return { receipt, writes, matches };
            }
            return cases.map(c => {
                const variants = ['seed', 'middle', 'source', 'token', 'op', 'plan', 'edit', 'setter', 'snapshot', 'revision'];
                if (c.afterRepeat) variants.push('repeat');
                return { positive: replay(c), negatives: variants.map(v => replay(c, v)) };
            });
        }, cases);
        for (const [i, { positive, negatives }] of results.entries()) {
            assert.ok(positive.matches && positive.writes === 5 && positive.receipt?.highSnapshotRev === cases[i].rev,
                JSON.stringify({ i, positive }));
            assert.equal(!!positive.receipt.afterRepeat, cases[i].afterRepeat);
            for (const r of negatives) assert.ok(!r.receipt && r.matches && !r.writes);
        }
        console.log(type.name(), results.length, 'restored,', results.flatMap(r => r.negatives).length, 'refused');
    } finally {
        await browser.close();
    }
}
