import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// PS-01 disposable page only. Install inside the chooser input trace so
// the decision sees the real post-beforeRender snapshot in both arms.
export function installProcessingProbe(demo, mode) {
    const runtime = window.cemPlaygroundRuntime, probe = window.ps01;
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog');
    const ownerOf = host => runtime.sliceEventBindings.get(host)?.instance.deref();
    const owner = ownerOf(dense);
    const list = peer.querySelector('[role=listbox]');
    const rows = [...list.querySelectorAll('[role=option]')];
    const values = ['low', 'normal', 'high'];
    const markers = ['value', 'data-cem-template-artifact-id', 'data-cem-data-revision'];
    const attributes = () => JSON.stringify([...peer.attributes].filter(a => !markers.includes(a.name))
        .map(a => [a.name, a.value]));
    const baseline = attributes();
    // Attribute equality alone cannot identify publication by the dialog.
    const publish = runtime.publishElementPlacements;
    runtime.publishElementPlacements = function (host, ...args) {
        const trace = probe.trace;
        if (host !== surface || !trace) return publish.call(this, host, ...args);
        const start = trace.length;
        const result = publish.call(this, host, ...args);
        const events = trace.slice(start);
        const writes = events.filter(e => e.op === 'host-write');
        const accepted = events.find(e => e.step === 'scalar-write' && e.route === 1);
        if (accepted && writes.map(e => e.name).join() === markers.join() &&
            writes[0].to === accepted.raw && writes[1].from === writes[1].to && writes[2].from !== writes[2].to)
            probe.work('dialog-value', { raw: accepted.raw, artifact: writes[1].to, revision: writes[2].to });
        return result;
    };

    function aligned(slices, current) {
        const i = values.indexOf(current);
        const options = slices.groups?.[0]?.options;
        return i >= 0 && peer.isConnected && ownerOf(dense) === owner && ownerOf(surface) === owner &&
            demo.contains(dense) && demo.contains(surface) && surface.contains(peer) && peer.contains(list) &&
            !peer.form && !peer.multiple && !peer.disabled && !peer.hasAttribute('readonly') &&
            !peer.hasAttribute('value-request') && !peer.hasAttribute('selected-values') &&
            slices.mode === 'single-listbox' && !slices.behaviorDisabled && !slices.expanded && !slices.radio &&
            slices.visibleRows === 3 && slices.groups.length === 1 && options?.length === 3 &&
            slices.value === current && slices.selectedValues?.join() === current && peer.value === current &&
            peer.selectedIndex === i && peer.selectedValues.join() === current && rows.length === 3 &&
            slices.activeOptionId === rows[i].id && list.getAttribute('aria-activedescendant') === rows[i].id &&
            rows.every((row, j) => {
                const option = options[j];
                return list.contains(row) && option.id === row.id && option.value === values[j] &&
                    !option.disabled && !option.rich && row.textContent.trim() === option.label &&
                    option.selected === (i === j) && option.active === (i === j) &&
                    (row.getAttribute('aria-selected') === 'true') === (i === j) &&
                    (row.getAttribute('data-active') === 'true') === (i === j);
            });
    }

    const render = runtime.renderRetainedUpdate;
    runtime.renderRetainedUpdate = function (host, compiled, snapshot, token) {
        const trace = probe.trace;
        if (host !== peer || !trace) return render.apply(this, arguments);
        const input = trace.at(-1);
        const requests = trace.filter(e => e.op === 'request' && e.requestId === input.requestId);
        const request = requests[0];
        const source = trace.findLast(e => e.op === 'dialog-value');
        const read = trace.findLast(e => e.step === 'scalar-read' && e.route === 1);
        const result = trace.at(-2);
        const current = runtime.instanceStates.get(owner)?.slices.priority;
        const eligible = !!(input.op === 'chooser-input' && input.token === token && !input.job &&
            requests.length === 1 && request.mutations?.join() === markers.join() &&
            source && trace.indexOf(source) < trace.indexOf(request) && source.raw === input.attribute &&
            !trace.slice(trace.indexOf(source) + 1, trace.indexOf(request)).some(e => e.op === 'request' || e.op === 'host-write') &&
            source.artifact === input.artifact && source.revision === input.revision &&
            read?.eligible && trace.indexOf(read) > trace.indexOf(request) && read.raw === input.attribute &&
            result.step === 'scalar-result' && result.route === 1 && result.rev === input.rev &&
            result.accepted === (read.skipped ? read.previous : read.raw) && result.value === current &&
            input.samePayload && !input.changedSlices.length && attributes() === baseline && aligned(snapshot.slices, current));
        const skip = eligible && mode === 'skip';
        probe.work('processing-decision', { token, requestId: input.requestId, eligible, skip, current,
            accepted: result.accepted, stale: read?.skipped });
        // Return through the real render promise, token check, rendered
        // hook, form synchronization and native child settlement.
        return skip ? Promise.resolve(true) : render.apply(this, arguments);
    };
}

export function verifyProcessingTrace(row, mode) {
    const { trace, failures } = row;
    const decisions = trace.filter(e => e.op === 'processing-decision');
    if (decisions.length !== trace.filter(e => e.op === 'chooser-input').length) failures.push('processing accounting');
    for (const event of decisions) {
        const i = trace.indexOf(event);
        const input = trace[i - 1], result = trace[i - 2];
        const work = trace.slice(i + 1).filter(e => e.token === event.token);
        const ordinary = work.some(e => e.op === 'begin' && e.method === 'renderRetainedUpdate');
        if (event.skip !== (event.eligible && mode === 'skip') || ordinary === event.skip)
            failures.push('processing mode');
        if (!event.skip) continue;
        if (!input.samePayload || input.changedSlices.length || input.value !== event.current ||
            result.step !== 'scalar-result' || result.accepted !== event.accepted ||
            work.some(e => (e.op === 'begin' && e.method === 'submitProcessingRender') || e.op === 'chooser-commit') ||
            !work.some(e => e.op === 'finish' && e.current)) failures.push('processing scope');
    }
}

// Keep the original interaction verdict and identify the scheduling
// boundary independently, even if native admission reconciles in time.
export function checkReopeningTask(row) {
    const { trace } = row;
    const reverse = trace.filter(e => e.step === 'capture')[2];
    const press = trace.filter(e => e.step === 'pointerdown')[6];
    const completed = trace.find(e => e.step === 'task-end' && reverse && e.rev >= reverse.rev);
    if (!reverse || !press || !completed) {
        row.failures.push('missing reopening task evidence');
        return;
    }
    row.reopenBeforeTask = trace.indexOf(press) < trace.indexOf(completed);
    if (row.reopenBeforeTask) row.failures.push('reopening press before pair task completion');
}

// Stationary controls must actually publish their non-selection updates.
// A held label follows the two shortcut opportunities on the same page.
export function verifyProcessingControl({ trace, name }, mode, expected = []) {
    const failures = [];
    verifyProcessingTrace({ trace, failures }, mode);
    assert.deepEqual(failures, [], name);
    const decisions = trace.filter(e => e.op === 'processing-decision');
    assert.deepEqual(decisions.filter(e => e.eligible).map(e => e.current), expected, name);
    for (const event of decisions.filter(e => !e.skip)) {
        const work = trace.filter(e => e.token === event.token);
        assert.ok(work.some(e => e.op === 'begin' && e.method === 'submitProcessingRender'), name);
        assert.ok(work.some(e => e.op === 'chooser-commit' && e.status === 'applied'), name);
        assert.ok(work.some(e => e.op === 'finish' && e.current), name);
    }
}

// Stationary ordering control. Hold High before consumption, edit to
// Normal and release only after the normal queued pair task completes.
export async function verifySupersededValue({ page, original, trigger, list, dialog, report, save }) {
    await page.evaluate(() => window.ps01.start());
    await original.press('Home');
    await page.evaluate(() => window.ps01.settle());
    await trigger.press('Enter');
    await expect(dialog).toBeVisible();
    await expect(list.getByRole('option', { selected: true })).toHaveText('Low');
    report.rows.push(await page.evaluate(() => window.ps01.finish()));
    await page.evaluate(() => window.ps01.start('peer'));
    await list.press('End');
    await page.waitForFunction(() => window.ps01.held(), null, { timeout: 5000 });
    await page.evaluate(() => {
        window.addEventListener('change', async () => {
            await window.ps01.pairTask();
            window.ps01.release();
        }, { once: true });
    });
    await list.getByRole('option', { name: 'Normal', exact: true }).click();
    await page.waitForFunction(() => window.ps01.trace.some(e => e.step === 'release'), null, { timeout: 5000 });
    await page.evaluate(() => window.ps01.settle());
    await expect(list.getByRole('option', { selected: true })).toHaveText('Normal');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(original.getByRole('option', { selected: true })).toHaveText('Normal');
    report.rows.push(await page.evaluate(() => window.ps01.finish()));
    await save('ps01', report);
    for (const row of report.rows) assert.ok(row.retained && !row.diagnostics.length);
    verifyProcessingControl(report.rows[0], report.processing, ['low']);
    verifyProcessingControl(report.rows[1], report.processing, ['normal', 'normal']);
    const { trace } = report.rows[1];
    const stale = trace.find(e => e.op === 'processing-decision' && e.stale);
    assert.ok(stale?.eligible && stale.current === 'normal' && stale.accepted === 'low');
    const read = trace.find(e => e.step === 'scalar-read' && e.route === 1 && e.skipped);
    assert.ok(read?.raw === 'high' && read.previous === 'low' && read.value === 'normal');
    const release = trace.findIndex(e => e.step === 'release');
    const pair = trace.findIndex(e => e.step === 'task-end' && e.value === 'normal');
    assert.ok(pair >= 0 && pair < release && release < trace.indexOf(read) && trace.indexOf(read) < trace.indexOf(stale));
    assert.equal(trace.findLast(e => e.step === 'scalar-result' && e.route === 1).accepted, 'normal');
}
