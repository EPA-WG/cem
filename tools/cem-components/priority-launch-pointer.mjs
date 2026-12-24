import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

function listen(demo, { probe, repeat, relaunch, timing, scalarClick }) {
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
    probe.launchSample = (step, e, detail) => probe.launch.push({
        ...detail,
        step, at: performance.now(), trusted: e?.isTrusted, pointer: e?.pointerType,
        target: name(e?.target), x: e?.clientX, y: e?.clientY, modal: modal.matches(':modal'),
        focus: name(document.activeElement), original: read(original), chooser: read(chooser)
    });
    if (timing && timing !== 'control') {
        let delivered = false;
        window.addEventListener('focusin', event => {
            if (delivered || !probe.recording || !event.isTrusted || modal.open) return;
            if (name(event.target) !== (timing === 'before' ? 'Larger priority choices' : 'original')) return;
            delivered = true;
            probe.launchSample('low-before', event);
            probe.write({ op: 'low-before', timing });
            probe.readReturnLow();
            probe.write({ op: 'low-after', timing });
            probe.launchSample('low-after', event);
        }, { capture: true, passive: true });
    }
    if (scalarClick) {
        // Keep the actual setup write and its owner token. Defer only
        // the unstamped High input, leaving the model and queue running.
        let held = 0, released = false;
        window.priorityDeferredValue = (host, previous) => {
            if (released || host !== original || previous !== 'normal' ||
                host.getAttribute('value') !== 'high' || host.hasAttribute('value-request')) return;
            held++;
            return previous;
        };
        window.addEventListener('focusin', event => {
            if (released || !probe.recording || !event.isTrusted || modal.open || event.target !==
                original.querySelector('[role=listbox]')) return;
            released = true;
            const value = original.getAttribute('value'), request = original.getAttribute('value-request');
            probe.launchSample('scalar-before', event);
            probe.write({ op: 'scalar-before', held, value, request });
            if (value === 'high' && request === null && original.value === 'normal')
                window.priorityReadHigh(original, { value, request });
            probe.write({ op: 'scalar-after' });
            probe.launchSample('scalar-after', event);
        }, { capture: true, passive: true });
    }
    let downs = 0;
    for (const type of ['pointerdown', 'pointerup', 'click', 'input', 'change', 'focusin']) {
        window.addEventListener(type, event => {
            probe.launchSample(type, event);
            if (type !== 'pointerdown' || !event.isTrusted) return;
            downs++;
            if (relaunch && downs === relaunch) probe.reopenPointer('relaunch-down', event);
            if (relaunch && downs === relaunch + 1) probe.reopenPointer('edit-down', event);
            if (downs === 1) probe.beginSetup();
            if (downs === (repeat ? 4 : 3)) {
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
    pointer, clickMarkers, clickReturn, returnEdit, lowReopen, observeOpen, highEntry, queueHigh, traceHighReturn, done, prepareFresh, settle, save, report }) {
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
    if (clickMarkers) {
        report.clickMarkers = true;
        report.normal = await center(list.getByRole('option', { name: 'Normal', exact: true }));
    }
    if (clickReturn) report.done = await center(done);
    if (returnEdit) report.returnEdit = true;
    if (lowReopen) {
        report.lowReopen = true;
        if (observeOpen) report.observeOpen = true;
        report.high = await center(list.getByRole('option', { name: 'High', exact: true }));
    }
    if (traceHighReturn) report.traceHighReturn = true;
    if (queueHigh) report.queueHigh = true;
    if (highEntry) report.highEntry = highEntry;
    const scalarClick = report.scalarClick;
    const trials = scalarClick ? 4 : highEntry ? 8 : observeOpen ? 4 : lowReopen ? 8 : returnEdit ? 12 : clickReturn ? 8 : clickMarkers ? 16 : 12;
    for (let i = 0; i < trials; i++) {
        await prepareFresh();
        // Extra bursts repeat each endpoint before a newer chooser edit.
        const repeat = clickReturn || i >= 12;
        const [first, button] = await position();
        const points = repeat ? [first, first, button, report.low, report.low, report.normal] :
            [first, button, report.low];
        const probe = await install();
        const route = repeat ? 'repeat' : i % 4 === 0 || i % 4 === 3 ? 'rapid' : 'observed';
        const row = { route, points };
        if (clickReturn) {
            row.dismiss = i % 2 ? 'done' : 'escape';
            row.settleBeforeClose = !lowReopen && i % 4 >= 2;
            if (lowReopen && !scalarClick) {
                row.settleBeforeReopen = !observeOpen && i % 4 >= 2;
                if (traceHighReturn) row.finalDismiss = i % 4 < 2 ? 'escape' : 'done';
                row.next = traceHighReturn || i % (highEntry ? 4 : 8) < (observeOpen ? 2 : 4) ? 'High' : 'Low';
            }
        }
        if (returnEdit) {
            // Balance each close route and pace across all three values.
            row.choice = scalarClick ? (i < 2 ? 'High' : 'Low') : lowReopen ? 'Low' : ['Normal', 'Low', 'High'][Math.floor(i / 4)];
            row.returnPoint = await center(original.getByRole('option', { name: row.choice, exact: true }));
        }
        if (highEntry) {
            row.phase = queueHigh ? (i < 4 ? 'natural' : 'queued') : (i < 4 ? 'before' : 'after');
            await probe.evaluate((p, phase) => { p.phase = phase; }, row.phase);
        }
        const relaunch = lowReopen && !scalarClick ? points.length + (row.dismiss === 'done' ? 3 : 2) : undefined;
        if (report.returnLow) row.timing = i < 4 ? 'control' : i < 6 ? 'before' : 'after';
        await demo.evaluate(listen, { probe, repeat, relaunch, timing: row.timing, scalarClick });
        report.rows.push(row);
        try {
            if (scalarClick) {
                await hit(points[0]);
                await hit(points[1]);
                // Establish the owner publication before opening. There
                // are no waits from the first chooser edit to return.
                await expect(demo.locator('cem-select').first()).toHaveAttribute('value', 'high');
                await settle();
                await hit(button);
                await expect(dialog).toBeVisible();
                for (const point of points.slice(3)) await hit(point);
            } else if (route !== 'observed') {
                for (const point of points) await hit(point);
            } else {
                await hit(points[0]);
                await settle();
                await hit(points[1]);
                await expect(dialog).toBeVisible();
                await settle();
                await hit(points[2]);
            }
            if (clickReturn) {
                if (row.settleBeforeClose) {
                    await settle();
                    await probe.evaluate(async p => {
                        await p.drain('before-dismiss');
                        p.sampleOpen();
                    });
                }
                // Never inspect focus or wait between dismissal and reverse Tab.
                if (row.dismiss === 'escape') await page.keyboard.press('Escape');
                else await hit(report.done);
                await page.keyboard.press('Shift+Tab');
                if (returnEdit) await hit(row.returnPoint);
                if (lowReopen && !scalarClick) {
                    if (row.settleBeforeReopen) {
                        await settle();
                        await probe.evaluate(p => p.drain('before-reopen'));
                    }
                    await hit(button);
                    if (observeOpen) await expect(dialog).toBeVisible();
                    await hit(row.next === 'High' ? report.high : report.low);
                }
            }
            await settle();
            await probe.evaluate(p => p.drain('page-return'));
            if (traceHighReturn && !scalarClick) {
                await probe.evaluate(p => p.sampleOpen());
                if (row.finalDismiss === 'escape') await page.keyboard.press('Escape');
                else await hit(report.done);
                await page.keyboard.press('Shift+Tab');
                await settle();
                await probe.evaluate(p => p.drain('after-reverse'));
            }
        } finally {
            Object.assign(row, await probe.evaluate(p => ({ launch: p.launch, ...p.finish() })));
            await save('pointer-launch', report);
            await probe.dispose();
        }
        const captures = row.trace?.filter(e => e.op === 'capture') ?? [];
        const targets = ['original:High', 'Larger priority choices', 'chooser:Low'];
        if (repeat) targets.splice(0, 3, targets[0], targets[0], targets[1], targets[2], targets[2], 'chooser:Normal');
        if (row.dismiss === 'done') targets.push('Done');
        const expected = repeat ? ['low', 'normal'] : ['low'];
        const modalEnd = targets.length;
        if (returnEdit) {
            targets.push('original:' + row.choice);
            if (row.choice !== 'Normal') expected.push(row.choice.toLowerCase());
        }
        if (lowReopen && !scalarClick) {
            targets.push('Larger priority choices', 'chooser:' + row.next);
            if (row.next === 'High') expected.push('high');
        }
        const chooserEdit = targets.length - 1;
        if (row.finalDismiss === 'done') targets.push('Done');
        row.pass = ['pointerdown', 'click'].every(step => {
            const events = row.launch.filter(e => e.step === step);
            return events.length === targets.length && events.every((e, j) => e.trusted && e.target === targets[j] && e.modal === ((j >= (repeat ? 3 : 2) && j < modalEnd) || (lowReopen && !scalarClick && j >= chooserEdit)));
        }) && captures.length === expected.length && captures.every((e, j) =>
            e.sourceTag === (j === 2 ? 'cem-select' : 'cem-dialog') && e.value === expected[j]) && row.trace.at(-1).value === expected.at(-1);
        console.log(i, route, row.launch.filter(e => e.step === 'pointerdown').map(e => e.target).join('/'), captures.length, row.pass);
        await save('pointer-launch', report);
    }
    assert.equal(report.rows.filter(row => !row.pass).length, 0, 'Failed Priority pointer launches');
}
