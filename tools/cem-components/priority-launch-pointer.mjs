import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

function listen(demo, probe) {
    const [original, chooser] = demo.querySelectorAll('cem-select');
    const modal = demo.querySelector('dialog');
    const name = node => {
        if (!node) return;
        const row = node.closest('[role=option]');
        const host = node.closest('cem-select');
        if (host === original || host === chooser)
            return (host === original ? 'original' : 'chooser') + (row ? ':' + row.textContent.trim() : '');
        return node.closest('button')?.textContent.trim() ?? node.localName;
    };
    const read = host => ({
        value: host.value,
        selected: [...host.querySelectorAll('[role=option][aria-selected=true]')].map(n => n.textContent.trim()),
        active: [...host.querySelectorAll('[role=option][data-active=true]')].map(n => n.textContent.trim()),
        descendant: document.getElementById(host.querySelector('[role=listbox]').getAttribute('aria-activedescendant'))?.textContent.trim()
    });
    probe.launch = [];
    probe.launchSample = (step, e) => probe.launch.push({
        step, at: performance.now(), trusted: e?.isTrusted, pointer: e?.pointerType,
        target: name(e?.target), x: e?.clientX, y: e?.clientY, modal: modal.matches(':modal'),
        focus: name(document.activeElement), original: read(original), chooser: read(chooser)
    });
    let downs = 0;
    for (const type of ['pointerdown', 'pointerup', 'click', 'input', 'change', 'focusin']) {
        window.addEventListener(type, event => {
            probe.launchSample(type, event);
            if (type !== 'pointerdown' || !event.isTrusted) return;
            downs++;
            if (downs === 1) probe.beginSetup();
            if (downs === 3) {
                // Start on the attempted edit even if it hits the background.
                // Keep initial admission armed if the dialog has yet to open.
                probe.start();
                if (modal.matches(':modal')) probe.setupActive = false;
            }
        }, { capture: true, passive: true });
    }
}

const center = locator => locator.evaluate(node => {
    const box = node.getBoundingClientRect();
    const x = Math.floor(box.x + box.width / 2), y = Math.floor(box.y + box.height / 2);
    if (!node.contains(document.elementFromPoint(x, y))) throw Error('Covered calibration target ' + node.textContent);
    return [x, y];
});

export async function runLaunchPointer({ page, demo, original, trigger, dialog, list, install,
    pointer, prepareFresh, settle, save, report }) {
    report.pointer = pointer;
    const hit = ([x, y]) => pointer === 'coarse' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const position = async () => {
        await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
        await settle();
        return [await center(original.getByRole('option', { name: 'High', exact: true })), await center(trigger)];
    };
    // Calibrate the hidden option once on a separate, unscored page.
    const [high, launch] = await position();
    await hit(high);
    await settle();
    await hit(launch);
    await expect(dialog).toBeVisible();
    await settle();
    report.low = await center(list.getByRole('option', { name: 'Low', exact: true }));
    for (let i = 0; i < 12; i++) {
        await prepareFresh();
        const points = [...await position(), report.low];
        const probe = await install();
        await demo.evaluate(listen, probe);
        const route = i % 4 === 0 || i % 4 === 3 ? 'rapid' : 'observed';
        const row = { route, points };
        report.rows.push(row);
        try {
            if (route === 'rapid') {
                for (const point of points) await hit(point);
            } else {
                await hit(points[0]);
                await settle();
                await hit(points[1]);
                await expect(dialog).toBeVisible();
                await settle();
                await hit(points[2]);
            }
            await settle();
            await probe.evaluate(p => p.drain('page-return'));
        } finally {
            Object.assign(row, await probe.evaluate(p => ({ launch: p.launch, ...p.finish() })));
            await save('pointer-launch', report);
            await probe.dispose();
        }
        const captures = row.trace?.filter(e => e.op === 'capture') ?? [];
        const targets = ['original:High', 'Larger priority choices', 'chooser:Low'];
        row.pass = ['pointerdown', 'click'].every(step => {
            const events = row.launch.filter(e => e.step === step);
            return events.length === 3 && events.every((e, j) => e.trusted && e.target === targets[j] && e.modal === (j === 2));
        }) && captures.length === 1 && captures[0].sourceTag === 'cem-dialog' &&
            captures[0].value === 'low' && row.trace.at(-1).value === 'low';
        console.log(i, route, row.launch.filter(e => e.step === 'pointerdown').map(e => e.target).join('/'), captures.length, row.pass);
        await save('pointer-launch', report);
    }
    assert.equal(report.rows.filter(row => !row.pass).length, 0, 'Failed Priority pointer launches');
}
