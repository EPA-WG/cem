import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { expect } from 'playwright/test';
import { priorityExample } from './priority-page-checks.mjs';

// Disposable PS-01 page only. Keep the actual capability, scalar capture,
// queued pair task and native preparation. The sole change to runtime calls
// is render:false on a verified, selection-only update from the modal list.
export function installSelectionOnlyProbe(demo) {
    const runtime = window.cemPlaygroundRuntime;
    const [original, peer] = demo.querySelectorAll('cem-select');
    const owner = runtime.sliceEventBindings.get(original).instance.deref();
    const modal = peer.closest('dialog'), list = peer.querySelector('[role=listbox]');
    const rows = [...list.querySelectorAll('[role=option]')];
    const values = ['low', 'normal', 'high'];
    let activation;
    for (const type of ['click', 'keydown']) peer.addEventListener(type, event => {
        activation = event;
    }, true);

    function selectionOnly(previous, next) {
        const index = values.indexOf(next.value);
        if (index < 0 || previous.value === next.value || next.value !== peer.value ||
            previous.value !== runtime.instanceStates.get(owner).slices.priority ||
            !modal.matches(':modal') || peer.form || peer.disabled || peer.hasAttribute('readonly') ||
            peer.multiple || next.mode !== 'single-listbox' || next.visibleRows !== values.length ||
            next.behaviorDisabled || next.expanded || next.radio || next.groups?.length !== 1) return false;
        const target = activation.type === 'click' ? activation.target.closest('[role=option]') :
            activation.key === 'Home' ? rows[0] : activation.key === 'End' ? rows.at(-1) : null;
        if (!target || target !== rows[index] || !list.contains(target)) return false;
        const options = next.groups[0].options;
        if (options.length !== values.length || options.some((option, i) =>
            option.value !== values[i] || option.disabled || option.rich || option.id !== rows[i].id ||
            option.label !== rows[i].textContent.trim() || !list.contains(rows[i]))) return false;

        // Reconstruct the only allowed change from the prior capability
        // slices. A different field, label, order or enabled state falls back.
        const expected = Object.fromEntries(Object.keys(next).map(name => [name, previous[name]]));
        const [group] = previous.groups;
        expected.groups = [{ ...group, options: group.options.map((option, i) =>
            ({ ...option, selected: i === index, active: i === index })) }];
        expected.value = next.value;
        expected.selectedValues = [next.value];
        expected.displayLabel = options[index].label;
        expected.activeOptionId = options[index].id;
        return JSON.stringify(next) === JSON.stringify(expected);
    }

    const setSlices = runtime.setInstanceSlices;
    runtime.setInstanceSlices = function (host, slices, options) {
        if (host !== peer || options?.render === false || !activation?.isTrusted || !activation.eventPhase)
            return setSlices.call(this, host, slices, options);
        const previous = runtime.instanceStates.get(peer).slices;
        const from = previous.value;
        const skip = selectionOnly(previous, slices);
        const queued = runtime.queuedRenders.get(peer), token = runtime.renderTokens.get(peer);
        const changed = setSlices.call(this, host, slices, skip ? { ...options, render: false } : options);
        window.ps01.work('selection-update', { from, to: slices.value, skip, changed,
            sameQueue: queued === runtime.queuedRenders.get(peer), sameToken: token === runtime.renderTokens.get(peer) });
        return changed;
    };
}

export function verifySelectionOnlyTrace(row) {
    const { trace, failures } = row;
    const work = op => trace.filter(e => e.op === op);
    const events = step => trace.filter(e => e.step === step);
    const skipped = work('selection-update').filter(e => e.skip);
    const inputs = events('input').filter(e => e.route === 1);
    const captures = events('capture');
    if (skipped.length !== inputs.length || skipped.some((update, i) =>
        !update.changed || !update.sameQueue || !update.sameToken || update.from === update.to ||
        update.to !== inputs[i].lists[1].live || trace.indexOf(update) >= trace.indexOf(inputs[i])))
        failures.push('selection-only scope');
    if (work('request').some(e => e.updating)) failures.push('extra chooser render');
    const starts = events('task-start'), ends = events('task-end');
    const aligned = ({ value, lists }) => lists.every(list =>
        list.live === value && ['low', 'normal', 'high'][list.index] === value &&
        list.descendant === value && [list.selected, list.active, list.values].every(
            choices => choices.length === 1 && choices[0] === value));
    if (!starts.length || starts.length !== ends.length || ends.at(-1).rev !== captures.at(-1)?.rev ||
        captures.some(e => !ends.some(end => trace.indexOf(end) > trace.indexOf(e) && end.rev >= e.rev)) ||
        ends.some((end, i) => trace.indexOf(starts[i]) >= trace.indexOf(end) || !aligned(end)))
        failures.push('queued pair update');
    const waits = work('wait'), ready = work('ready');
    if (waits.length !== events('prepare').length || waits.length !== ready.length || waits.some(wait =>
        wait.child !== 'chooser' || !wait.inside || !ready.some(end =>
            end.wait === wait.wait && !end.failed && trace.indexOf(end) > trace.indexOf(wait))))
        failures.push('child settlement');
}

// Keep a genuine label update pending on the closed chooser. Unlike the
// timed runs, this deliberately waits to inspect both sides of admission.
export async function verifySelectionReadiness({ page, engine, name, output, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const report = { engine };
    await page.evaluate(() => window.ps01.start());
    // As in the timing runs, establish an actual owner capture first.
    // The initial template default has no published priority slice.
    await original.press('Home');
    await page.evaluate(() => window.ps01.settle());
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(list.getByRole('option', { selected: true })).toHaveText('Low');
    if (await done.evaluate(node => node === document.activeElement)) await page.keyboard.press('Shift+Tab');
    await expect(list).toBeFocused();
    await page.keyboard.press('End');
    await page.evaluate(() => window.ps01.settle());
    await expect(list).toBeFocused();
    const selected = list.getByRole('option', { selected: true });
    await expect(selected).toHaveText('High');
    await expect(selected).toBeInViewport({ ratio: 1 });
    report.snapshot = await list.ariaSnapshot();
    await dialog.screenshot({ path: resolve(output, name + '.png') });
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(original.getByRole('option', { selected: true })).toHaveText('High');
    report.edit = await page.evaluate(() => window.ps01.finish());
    const failures = [];
    verifySelectionOnlyTrace({ trace: report.edit.trace, failures });
    assert.deepEqual(failures, []);
    const updates = report.edit.trace.filter(e => e.op === 'selection-update' && e.skip);
    assert.equal(updates.length, 1);
    assert.ok(updates[0].sameQueue && updates[0].sameToken);
    assert.match(report.snapshot, /option "High" \[selected\]/);

    await demo.evaluate(node => {
        window.ps01.start('peer');
        node.querySelector('cem-dialog cem-select').setAttribute('label', 'Priority level');
    });
    await trigger.press('Enter');
    await page.waitForFunction(() => window.ps01.held(), null, { timeout: 5000 });
    await expect(trigger).toHaveAttribute('aria-busy', 'true');
    await expect(trigger).toBeFocused();
    await expect(demo.locator('cem-dialog dialog')).toBeHidden();
    await page.evaluate(() => window.ps01.release());
    await expect(dialog).toBeVisible();
    await expect(trigger).not.toHaveAttribute('aria-busy', 'true');
    const updated = dialog.getByRole('listbox', { name: 'Priority level', exact: true });
    await expect(updated.getByRole('option', { selected: true })).toHaveText('High');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    report.readiness = await page.evaluate(() => window.ps01.finish());
    await save(name, report);
    const { trace } = report.readiness;
    const request = trace.find(e => e.op === 'request' && e.mutations?.includes('label'));
    assert.ok(request?.requestId);
    const wait = trace.findIndex(e => e.op === 'wait' && e.child === 'chooser' && e.inside &&
        e.requestId === request.requestId && ['queued', 'render'].includes(e.phase));
    const release = trace.findIndex(e => e.step === 'release' && e.name === 'peer');
    const ready = trace.findIndex(e => e.op === 'ready' && e.wait === trace[wait]?.wait && !e.failed);
    const entry = trace.findIndex(e => e.step === 'before-show');
    assert.ok(wait >= 0 && release > wait && ready > release && entry > ready, 'Child readiness was bypassed');
    for (const sample of [report.edit, report.readiness]) {
        assert.ok(sample.retained);
        assert.deepEqual(sample.diagnostics, []);
    }
    return report;
}
