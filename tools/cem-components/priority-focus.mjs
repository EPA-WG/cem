import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { tracePriorityChildWork } from './priority-child-work.mjs';
import { tracePriorityEntry, settlePriorityNormal, summarizePriorityEntry } from './priority-entry.mjs';

// Instrument only the copy served by the disposable PS-01 page. Only
// observe disables the shared guard to reproduce the pre-fix behavior.
export function focusProbeModule(source, refocus) {
    function replace(needle, replacement) {
        assert.equal(source.split(needle).length, 2, 'Unexpected select focus implementation');
        source = source.replace(needle, replacement);
    }
    const update = 'state.refocus = !state.radio && instance.contains(instance.ownerDocument.activeElement);';
    replace(update, update + "\n    globalThis.ps01?.choiceFocus?.(instance, state, 'update');");
    const guard = `if (state.refocus && hasExternalFocus(instance))
            state.refocus = false;`;
    const observed = guard.replace('state.refocus = false;', "globalThis.ps01?.choiceFocus?.(instance, state, 'outside', listbox);");
    replace(guard, `globalThis.ps01?.choiceFocus?.(instance, state, 'rendered');
        const requested = state.refocus;
        ${refocus === 'observe' ? observed : guard}
        if (requested && !state.refocus) globalThis.ps01?.choiceFocus?.(instance, state, 'discard', listbox);`);
    const focus = 'control.focus({ preventScroll: true });';
    replace(focus, `{
                    globalThis.ps01?.choiceFocus?.(instance, state, 'before', control);
                    ${focus}
                    globalThis.ps01?.choiceFocus?.(instance, state, 'after', control);
                }`);
    return source;
}

export function tracePriorityFocus(demo) {
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const original = dense.querySelector('[role=listbox]');
    const reviewer = document.querySelector('cem-select[label="Reviewer"]');
    const probe = window.ps01;
    probe.choiceFocus = (host, state, action, control) => {
        if (!probe.trace || (host !== dense && host !== peer)) return;
        probe.mark('choice-focus', { action, route: Number(host === peer), refocus: state.refocus,
            epoch: state.inputEpoch, retainedControl: control && control === original,
            token: window.cemPlaygroundRuntime.renderTokens.get(host) });
    };
    document.addEventListener('keydown', e => {
        if (probe.trace && reviewer?.contains(e.target)) probe.mark('reviewer-key', { key: e.key, trusted: e.isTrusted });
    }, true);
}

// Use event order. Firefox can report equal timestamps for several events.
// Earlier traces lack the capability hooks, so leave attribution unknown.
export function summarizePriorityFocus({ trace }) {
    const key = (name, start = -1) => trace.findIndex((e, i) =>
        i > start && e.step === 'keydown' && e.key === name && e.trusted);
    const escape = key('Escape');
    const tab = key('Tab', escape);
    const reverse = trace.findIndex((e, i) => i > tab && e.step === 'keydown' && ['Home', 'End'].includes(e.key));
    assert.ok(escape >= 0 && tab > escape && reverse > tab, 'Missing return keys');
    const between = (start, end, test) => trace.findIndex((e, i) => i > start && i < end && test(e));
    const launcher = between(escape, tab, e => e.step === 'focusin' && e.label === 'Larger priority choices' && !e.modal);
    const moved = launcher >= 0 ? between(launcher, tab, e => e.step === 'focusin' && e.route === 0) : -1;
    const call = (e, action) => e.step === 'choice-focus' && e.action === action && e.route === 0;
    const before = moved >= 0 ? between(launcher, moved, e => call(e, 'before')) : -1;
    const after = moved >= 0 ? between(moved, tab, e => call(e, 'after')) : -1;
    const shift = key('Shift', escape);
    const result = {
        returned: launcher >= 0, moved: moved >= 0, tabFromLauncher: trace[tab].label === 'Larger priority choices',
        reverseOnOriginal: trace[reverse].route === 0, reverseLabel: trace[reverse].label,
        reviewer: trace[reverse + 1]?.step === 'reviewer-key',
    };
    if (moved >= 0) {
        result.beforeShift = shift > moved;
        result.afterReturnMs = +(trace[moved].at - trace[launcher].at).toFixed(2);
    }
    if (before >= 0 && after >= 0) {
        const entry = trace[before];
        const armed = between(-1, escape, e => call(e, 'update') && e.refocus && e.focus === 0 && e.epoch === entry.epoch);
        const rendered = between(launcher, before, e => call(e, 'rendered') && e.refocus &&
            e.epoch === entry.epoch && e.token === entry.token);
        result.selectRefocus = armed >= 0 && rendered >= 0 && entry.retainedControl && !entry.modal &&
            entry.focusedButton === 'Larger priority choices' && trace[after].focus === 0 &&
            trace[after].token === entry.token && trace[after].retainedControl;
    }
    return result;
}

// Keep the two historical unchanged-choice routes. Only the release of
// the original list's queued preparation moves relative to native close.
// These stationary controls are separate from the unpaced keyboard runs.
export async function verifyPriorityFocus({ page, original, trigger, dialog, list, done, activate, report, save }) {
    const press = key => page.keyboard.press(key);
    const release = () => page.evaluate(async () => {
        window.ps01.release();
        await window.ps01.settle();
    });
    for (const first of ['low', 'high']) {
        for (const schedule of ['open', 'closed', 'shift']) {
            const row = { first, schedule, failures: [] };
            report.rows.push(row);
            try {
                await activate(original.getByRole('option', { name: 'Normal', exact: true }));
                await original.focus();
                await page.evaluate(() => window.ps01.start('dense'));
                const edit = first === 'low' ? 'Home' : 'End';
                await press(edit);
                await press('Tab');
                await expect(trigger).toBeFocused();
                await press('Enter');
                await expect(dialog).toBeVisible();
                if (await done.evaluate(node => node === document.activeElement)) await press('Shift+Tab');
                await expect(list).toBeFocused();
                await page.waitForFunction(() => window.ps01.trace.some(e => e.step === 'hold' && e.name === 'dense'),
                    null, { timeout: 5000 });
                await expect(list.getByRole('option', { selected: true })).toHaveText(first === 'low' ? 'Low' : 'High');
                await press(edit);
                if (schedule === 'open') await release();
                await press('Escape');
                await expect(dialog).toBeHidden();
                await expect(trigger).toBeFocused();
                if (schedule === 'shift') {
                    await page.keyboard.down('Shift');
                    try {
                        await release();
                        await press('Tab');
                    } finally { await page.keyboard.up('Shift'); }
                } else {
                    if (schedule === 'closed') await release();
                    await press('Shift+Tab');
                }
                await press(first === 'low' ? 'End' : 'Home');
                await page.evaluate(() => window.ps01.settle());
                Object.assign(row, await page.evaluate(() => window.ps01.finish()));
                row.focusReturn = summarizePriorityFocus(row);
                const { trace, failures, focusReturn: focus } = row;
                const resumed = trace.find(e => e.step === 'release' && e.name === 'dense');
                const guarded = report.refocus !== 'observe';
                const called = trace.find(e => e.step === 'choice-focus' && e.route === 0 &&
                    e.action === (guarded ? 'discard' : 'before'));
                if (guarded && called && (called.refocus || trace.some(e => e.step === 'choice-focus' &&
                    e.route === 0 && e.action === 'before' && e.token === called.token)))
                    failures.push('stale refocus executed');
                const escape = trace.find(e => e.step === 'keydown' && e.key === 'Escape');
                if (!resumed || !called || !called.retainedControl || trace.indexOf(called) <= trace.indexOf(resumed) ||
                    called.modal !== (schedule === 'open') || (trace.indexOf(called) < trace.indexOf(escape)) !== called.modal)
                    failures.push('missing controlled completion');
                const shift = trace.find((e, i) => i > trace.indexOf(escape) && e.step === 'keydown' && e.key === 'Shift');
                const tab = trace.find((e, i) => i > trace.indexOf(escape) && e.step === 'keydown' && e.key === 'Tab');
                if (!shift || !tab || trace.indexOf(called) >= trace.indexOf(tab) ||
                    (trace.indexOf(shift) < trace.indexOf(called)) !== (schedule === 'shift'))
                    failures.push('missing keyboard ordering');
                if (!row.retained || row.diagnostics.length) failures.push('identity or diagnostics');
                if (!focus.returned) failures.push('focus return');
                if (focus.moved || !focus.tabFromLauncher) failures.push('launcher focus lost');
                if (!focus.reverseOnOriginal) failures.push('reverse key delivery');
                if (trace.at(-1).value !== (first === 'low' ? 'high' : 'low')) failures.push('reverse value');
                console.log(first, schedule, failures.join(', '));
            } catch (error) {
                row.partial = await page.evaluate(() => window.ps01.finish()).catch(() => null);
                throw error;
            } finally {
                await save('ps01', report);
            }
        }
    }
    const failed = report.rows.filter(row => row.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing focus sequences of ' + report.rows.length);
}

// Independent gallery comparison. Only --refocus changes the served module. No
// pair hooks, render holds, selection guards or focus method wrappers.
export async function verifyGalleryFocus({ page, demo, original, dialog, done, onDone, activate, settle, report, save }) {
    await demo.evaluate(node => {
        const hosts = [...node.querySelectorAll('cem-select')];
        const reviewer = document.querySelector('cem-select[label="Reviewer"]');
        const modal = node.querySelector('dialog');
        const trace = window.priorityFocusEvents = [];
        for (const step of ['keydown', 'focusin']) document.addEventListener(step, e => {
            const route = hosts.indexOf(e.target.closest('cem-select'));
            const label = e.target.closest('button')?.textContent.trim().slice(0, 45);
            trace.push({ step, route, label, at: performance.now(), trusted: e.isTrusted,
                key: e.key, modal: modal.matches(':modal') });
            if (step === 'keydown' && reviewer.contains(e.target)) trace.push({ step: 'reviewer-key', key: e.key });
        }, true);
    });
    if (report.traceEntry) {
        await demo.evaluate(tracePriorityEntry);
        await demo.evaluate(tracePriorityChildWork);
    }
    const press = key => page.keyboard.press(key);
    for (let i = 0; i < 12; i++) {
        const edit = i % 2 ? 'End' : 'Home';
        await activate(original.getByRole('option', { name: 'Normal', exact: true }));
        if (report.settleNormal) await demo.evaluate(settlePriorityNormal);
        await original.focus();
        await page.evaluate(() => {
            // A chooser update triggered by Normal can outlive the page's
            // setup settlement. Keep its start separate from the scored keys.
            if (window.priorityEntry) window.priorityEntry.setup = window.priorityFocusEvents.splice(0);
            else window.priorityFocusEvents.length = 0;
        });
        await press(edit);
        await press('Tab');
        await press('Enter');
        // Separate return-focus control. Never delay the rapid profile.
        if (report.ps01 === 'focus-page-ready') await expect(dialog).toBeVisible();
        if (onDone) await press('Shift+Tab');
        await press(edit);
        await press('Escape');
        await settle();
        await press('Shift+Tab');
        await press(i % 2 ? 'Home' : 'End');
        const events = await page.evaluate(() => window.priorityEntry
            ? { setup: window.priorityEntry.setup, trace: window.priorityFocusEvents.splice(0) }
            : { trace: window.priorityFocusEvents });
        const { trace } = events;
        const row = { edit, ...events, failures: [] };
        report.rows.push(row);
        const focus = row.focusReturn = summarizePriorityFocus(row);
        if (report.traceEntry) {
            // Save the raw event order even if an attribution invariant fails.
            await save('ps01', report);
            row.entry = summarizePriorityEntry(row);
        }
        const edits = trace.filter(e => e.step === 'keydown' && e.key === edit);
        if (edits.length !== 2 || edits[0].route !== 0 || edits[1].route !== 1 || !edits[1].modal)
            row.failures.push('initial key delivery');
        if (!focus.returned) row.failures.push('focus return');
        if (focus.moved || !focus.tabFromLauncher) row.failures.push('launcher focus lost');
        if (!focus.reverseOnOriginal) row.failures.push('reverse key delivery');
        // Escape can precede a delayed opening. Keep the raw failure, then
        // close any stranded modal before calibrating the next sequence.
        if (await dialog.isVisible()) row.failures.push('still open');
        await save('ps01', report);
        if (row.failures.includes('still open')) await activate(done);
    }
    const failed = report.rows.filter(row => row.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing gallery focus sequences of ' + report.rows.length);
}
