// Replay a real setup history against an isolated retained list. This
// checks the marker consumer only. Live profiles exercise the model guards.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, firefox } from 'playwright';
import { installChooserGeometry } from './priority-chooser-geometry.mjs';
import { installOwnerMarkers } from './priority-owner-markers.mjs';

for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.ownerMarkers && p.homeResponse === 'hold');
    const { setup } = p.rows.find(r => r.reopened.home.target).reopened;
    const events = setup.events.slice(0, setup.events.findIndex(e => e.step === 'owner-markers'));
    assert.equal(events.at(-1).op, 'model-after');
    const browser = await ({ chromium, firefox })[p.engine].launch();
    try {
        const page = await browser.newPage();
        await page.setContent(`<style>
            body { height: 150vh; }
            dialog { height: 12rem; overflow: auto; }
            dialog::after { content: ""; display: block; height: 20rem; }
            [role=listbox] { box-sizing: border-box; height: 9rem; padding-block: .125rem; overflow: auto; }
            [role=option] { height: 3rem; }
        </style><main><cem-select></cem-select><cem-dialog><dialog>
          <cem-select value="high"><div role="listbox" tabindex="0" aria-activedescendant="low">
            <div role="option" id="low" aria-selected="true" data-active="true">Low</div>
            <div role="option" id="normal" aria-selected="false" data-active="false">Normal</div>
            <div role="option" id="high" aria-selected="false" data-active="false">High</div>
          </div></cem-select>
        </dialog></cem-dialog></main>`);
        const demo = page.locator('main');
        const probe = await demo.evaluateHandle((root, { ids, events }) => {
            const [dense, chooser] = root.querySelectorAll('cem-select');
            const dialog = root.querySelector('cem-dialog');
            const owner = root, { revision, dialogRevision } = events.at(-1);
            const state = { slices: { priority: 'high' }, eventPayloads: {
                priority: { revision, currentTarget: { tag: 'cem-select' } },
            } };
            const binding = { instance: new WeakRef(owner) };
            window.cemPlaygroundRuntime = {
                instanceStates: new Map([[owner, state]]),
                sliceEventBindings: new Map([[dense, binding], [dialog, binding]]),
            };
            chooser.setAttribute('value-request', String(revision));
            dialog.setAttribute('data-cem-data-revision', dialogRevision);
            Object.assign(chooser, { value: 'high', selectedIndex: 2, selectedValues: ['high'] });
            chooser.querySelectorAll('[role]').forEach((node, i) => node.setAttribute('data-cem-render-node-id', ids[i]));
            root.querySelector('dialog').showModal();
            window.scrollTo(0, 20);
            root.querySelector('dialog').scrollTop = 6;
            return { setupActive: true, events, state, chooser, finish: () => ({}) };
        }, { ids: setup.ids, events });
        await demo.evaluate(installChooserGeometry, { observer: probe, revealChooser: true });
        await demo.evaluate(installOwnerMarkers, probe);
        const result = await probe.evaluate(probe => {
            const { events, chooser, state } = probe;
            const owner = state.eventPayloads.priority, revision = owner.revision;
            const list = chooser.firstElementChild, row = list.lastElementChild;
            const failures = [];
            const changes = new MutationObserver(() => {});
            changes.observe(list, { subtree: true, attributes: true });
            function reject(reason, alter = () => {}, restore = () => {}) {
                const history = structuredClone(events);
                alter(history);
                changes.takeRecords();
                const offset = list.scrollTop;
                const result = probe.ownerMarkers(history);
                if (result.refused !== reason || changes.takeRecords().length || list.scrollTop !== offset)
                    throw Error('Unexpected marker writes or refusal ' + JSON.stringify(result));
                failures.push(reason);
                restore();
            }
            reject('inactive', () => probe.setupActive = false, () => probe.setupActive = true);
            reject('model', t => t.at(-2).valueRequested = false);
            reject('model', t => t.at(-2).valueRequest = String(revision - 1));
            reject('model', t => t.at(-2).typed = true);
            reject('publication', t => t.find(e => e.op === 'capture').sourceTag = 'cem-dialog');
            for (const host of ['owner', 'dialog'])
                reject('publication', t => t.findLast(e => e.step === 'published' && e.source === host).status = 'failed');
            reject('publication', t => t.findLast(e => e.name === 'value-request').renderToken++);
            reject('publication', t => t.findLast(e => e.name === 'value').to = 'low');
            reject('stale', () => owner.revision++, () => owner.revision = revision);
            reject('stale', () => state.slices.priority = 'low', () => state.slices.priority = 'high');
            reject('stale', () => chooser.value = 'low', () => chooser.value = 'high');
            reject('stale', () => chooser.setAttribute('value-request', String(revision + 1)),
                () => chooser.setAttribute('value-request', String(revision)));
            reject('stale', () => row.setAttribute('aria-disabled', 'true'), () => row.removeAttribute('aria-disabled'));
            reject('identity', () => chooser.multiple = true, () => chooser.multiple = false);
            changes.takeRecords();
            const accepted = probe.ownerMarkers(events);
            const writes = changes.takeRecords().length;
            reject('stale');
            // Simulate a newer Home edit, then deliver the earlier request again.
            owner.revision++;
            state.slices.priority = chooser.value = 'low';
            chooser.selectedValues = ['low'];
            chooser.selectedIndex = 0;
            list.setAttribute('aria-activedescendant', 'low');
            for (const option of list.children) {
                option.setAttribute('aria-selected', String(option.id === 'low'));
                option.setAttribute('data-active', String(option.id === 'low'));
            }
            reject('stale');
            return { failures, writes, receipt: accepted.writes.length, geometry: probe.finish().geometry,
                final: list.getAttribute('aria-activedescendant'), focused: document.activeElement === list };
        });
        assert.equal(result.failures.length, 17);
        assert.deepEqual([result.writes, result.receipt, result.final, result.focused], [5, 5, 'low', true]);
        assert.deepEqual(result.geometry.map(e => e.step), ['owner', 'reveal']);
        const [before, after] = result.geometry;
        assert.deepEqual([before.scroll, after.scroll, before.page, after.page], [0, 2, 20, 20]);
        assert.equal(before.ancestors[1], 6);
        assert.deepEqual(after.ancestors, before.ancestors);
        assert.ok(after.focusPreserved && after.rows[2][1] <= after.bottom);
        console.log(p.engine, '17 refusals without mutations, one accepted update');
    } finally {
        await browser.close();
    }
}
assert.ok(process.argv.length > 2);
