import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// Keep listening when Home lands outside the chooser. Setup alone stops
// at a chooser endpoint and cannot distinguish every missed target.
function listen(demo, probe) {
    const [original, chooser] = demo.querySelectorAll('[role=listbox]');
    const modal = demo.querySelector('dialog');
    const target = node => node === original ? 'original' : node === chooser ? 'chooser' :
        node?.closest('button')?.textContent.trim() ?? node?.localName;
    probe.launch = [];
    probe.launchSample = (step, event) => probe.launch.push({
        step, at: performance.now(), key: event?.key, shift: event?.shiftKey, trusted: event?.isTrusted,
        target: target(event?.target), focus: target(document.activeElement), modal: modal.matches(':modal')
    });
    for (const type of ['keydown', 'focusin', 'input', 'change'])
        window.addEventListener(type, event => probe.launchSample(type, event), { capture: true, passive: true });
}

export async function runLaunchKeys({ page, demo, original, trigger, dialog, done, install,
    prepareFresh, settle, save, report }) {
    const press = key => page.keyboard.press(key);
    for (let i = 0; i < 24; i++) {
        if (i) await prepareFresh();
        const probe = await install();
        await demo.evaluate(listen, probe);
        const route = i % 4 === 0 || i % 4 === 3 ? 'rapid' : 'observed';
        const row = { route };
        report.rows.push(row);
        try {
            await original.press('End');
            if (route === 'rapid') {
                for (const key of ['Tab', 'Enter', 'Shift+Tab', 'Home']) await press(key);
            } else {
                await press('Tab');
                await expect(trigger).toBeFocused();
                await press('Enter');
                await expect(dialog).toBeVisible();
                if (await done.evaluate(node => node === document.activeElement)) await press('Shift+Tab');
                await press('Home');
            }
            await settle();
            await probe.evaluate(p => p.drain('page-return'));
        } finally {
            Object.assign(row, await probe.evaluate(p => ({ launch: p.launch, ...p.finish() })));
            await save('launch', report);
            await probe.dispose();
        }
        const home = row.launch.find(e => e.step === 'keydown' && e.key === 'Home');
        const captures = row.trace?.filter(e => e.op === 'capture') ?? [];
        row.pass = home?.target === 'chooser' && home.modal && captures.length === 1 &&
            captures[0].sourceTag === 'cem-dialog' && captures[0].value === 'low' && row.trace.at(-1).value === 'low';
        console.log(i, route, home?.target, captures.length, row.pass);
        await save('launch', report);
    }
    assert.equal(report.rows.filter(row => !row.pass).length, 0, 'Failed Priority launches');
}
