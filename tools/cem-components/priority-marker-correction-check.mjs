// Exercise the same guard with real DOM nodes and controlled publication
// metadata. The keyboard comparison separately covers the full runtime.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { installMarkerCorrection } from './priority-marker-correction.mjs';

for (const type of [chromium, firefox]) {
    const browser = await type.launch();
    try {
        const page = await browser.newPage();
        await page.setContent('<main><cem-select></cem-select><cem-dialog><cem-select><div role="listbox">' +
            ['low', 'normal', 'high'].map(v => '<div role="option" id="' + v + '">' + v + '</div>').join('') +
            '</div></cem-select></cem-dialog></main>');
        const observer = await page.evaluateHandle(() => {
            const original = document.querySelector('cem-select'), dialog = document.querySelector('cem-dialog');
            const owner = document.querySelector('main'), binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                sliceEventBindings: new Map([[original, binding], [dialog, binding]]),
                renderTokens: new Map([[dialog.querySelector('cem-select'), 7]]),
                instanceStates: new Map([[owner, { slices: { priority: 'high' },
                    eventPayloads: { priority: { revision: 4, currentTarget: { tag: 'cem-dialog' } } } }]]),
            };
            return { write() {} };
        });
        await page.locator('main').evaluate(installMarkerCorrection, observer);
        const results = await observer.evaluate(probe => {
            const chooser = document.querySelector('cem-dialog cem-select');
            const list = chooser.firstElementChild, nodes = [list, ...list.children];
            Object.assign(chooser, { value: 'high', selectedIndex: 2, selectedValues: ['high'] });
            const markers = v => [{ 'aria-activedescendant': v }, ...nodes.slice(1).map(n =>
                ({ 'aria-selected': String(n.id === v), 'data-active': String(n.id === v) }))];
            const before = markers('high'), admitted = markers('low'), ids = nodes.map((_, i) => String(i));
            const entry = [];
            for (const [i, node] of nodes.entries()) {
                node.setAttribute('data-cem-render-node-id', ids[i]);
                for (const [name, to] of Object.entries(admitted[i])) {
                    node.setAttribute(name, to);
                    if (before[i][name] !== to) entry.push({ id: ids[i], name, from: before[i][name], to });
                }
            }
            const trace = { ids, entry, before, admitted, entryRevision: 3, outside: [], publications: [] };
            const event = { token: 7, status: 'applied', previous: 'p', committed: 'p', ops: [], structural: [], writes: [] };
            const snapshot = { host: 'chooser', op: 'snapshot', renderToken: 7, rendered: 'high', value: 'high', rev: 4 };
            probe.write(snapshot);
            const changes = new MutationObserver(() => {});
            changes.observe(list, { subtree: true, attributes: true });
            const counts = [];
            function check(t = {}, e = {}) {
                changes.takeRecords();
                const result = probe.correctMarkers({ ...trace, ...t }, { ...event, ...e }, nodes);
                counts.push([!!result, changes.takeRecords().length]);
            }
            check({}, { status: 'rejected' });
            check({}, { token: 6 });
            check({}, { committed: 'new' });
            check({}, { ops: [{}] });
            check({}, { structural: [{}] });
            check({}, { writes: [{}] });
            check({ entryRevision: 2 });
            check({ outside: [{}] });
            check({ publications: [{ writes: [{}] }] });
            check({ publications: [{ correction: {} }] });
            probe.write({ ...snapshot, rev: 3 });
            check();
            probe.write(snapshot);
            chooser.value = 'low';
            check();
            chooser.value = 'high';
            const prior = nodes[2], replacement = prior.cloneNode(true);
            prior.replaceWith(replacement);
            check();
            replacement.replaceWith(prior);
            prior.setAttribute('data-active', 'true');
            check();
            prior.setAttribute('data-active', 'false');
            check(); // The only eligible call.
            check(); // The outstanding entry markers are gone.
            return counts;
        });
        assert.deepEqual(results, [...Array(14).fill([false, 0]), [true, 5], [false, 0]]);
        console.log(type.name(), '15 refusals without mutations and one five-attribute correction');
    } finally {
        await browser.close();
    }
}
