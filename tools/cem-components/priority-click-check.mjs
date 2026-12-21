// Isolate the hook's authority to write markers. Real gallery trials
// separately verify selection, native focus and publication.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright';
import { installMarkerTrace } from './priority-marker-trace.mjs';

const refusals = ['off', 'synthetic', 'disabled', 'unfocused', 'silent', 'wrong-row', 'newer', 'late'];
for (const engine of [chromium, firefox]) {
    const browser = await engine.launch();
    try {
        const page = await browser.newPage();
        for (const mode of [...refusals, 'accepted']) {
            await page.setContent('<main><dialog></dialog><cem-select>' +
                '<div role="listbox" tabindex="0" data-cem-render-node-id="list" aria-activedescendant="normal">' +
                ['low', 'normal', 'high'].map(value => `<div role="option" id="${value}"
                    data-cem-render-node-id="${value}" aria-selected="${value === 'normal'}"
                    data-active="${value === 'normal'}">${value}</div>`).join('') + '</div></cem-select></main>');
            const probe = await page.evaluateHandle(mode => {
                const host = document.querySelector('cem-select'), list = host.firstElementChild;
                const high = document.getElementById('high');
                if (mode === 'disabled') high.setAttribute('aria-disabled', 'true');
                host.value = 'normal';
                const runtime = window.cemPlaygroundRuntime = {
                    setInstanceSlices(target, slices) {
                        const value = mode === 'newer' ? 'low' : slices.value;
                        Object.assign(target, { value, selectedIndex: value === 'low' ? 0 : 2, selectedValues: [value] });
                    }
                };
                host.addEventListener('click', event => {
                    host.received = event.isTrusted;
                    if (mode === 'unfocused') list.blur();
                    if (mode !== 'late') runtime.setInstanceSlices(host,
                        { value: mode === 'wrong-row' ? 'low' : 'high' }, { render: mode !== 'silent' });
                });
                list.focus();
                const mutations = [];
                const monitor = new MutationObserver(records => mutations.push(...records.map(r => r.attributeName)));
                monitor.observe(list, { attributes: true, subtree: true });
                return { setupActive: true, receipts: [], mutations, launchSample() {},
                    setupSample(step, sample) { this.receipts.push(sample.local); } };
            }, mode);
            await page.locator('main').evaluate(installMarkerTrace, { observer: probe, original: true,
                activeMarkers: true, initialLocalMarkers: true, clickMarkers: mode !== 'off' });
            if (mode === 'synthetic') await page.locator('#high').evaluate(node => node.click());
            else {
                // A locator click waits for aria-disabled to clear. Send a
                // real mouse action and verify it reached the disabled row.
                const box = await page.locator('#high').boundingBox();
                await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
            }
            assert.equal(await page.locator('cem-select').evaluate(host => host.received), mode !== 'synthetic');
            if (mode === 'late') await page.evaluate(() => window.cemPlaygroundRuntime.setInstanceSlices(
                document.querySelector('cem-select'), { value: 'high' }));
            const result = await probe.evaluate(p => [p.receipts.length, p.mutations.length,
                document.querySelector('[role=listbox]').getAttribute('aria-activedescendant')]);
            assert.deepEqual(result, mode === 'accepted' ? [1, 5, 'high'] : [0, 0, 'normal'], mode);
            await probe.dispose();
        }
        console.log(engine.name(), refusals.length, 'refusals and one trusted change verified');
    } finally {
        await browser.close();
    }
}
