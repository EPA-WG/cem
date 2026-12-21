import assert from 'node:assert/strict';
import { installEntryScroll, verifyEntryScroll } from './priority-entry-scroll.mjs';
import { summarizePriorityFocus } from './priority-focus.mjs';
import { verifySelectionOnlyTrace } from './priority-selection-only.mjs';
import { verifyScalarTrace } from './priority-scalar-revision.mjs';
import { verifyMetadataTrace } from './priority-metadata-exception.mjs';
import { verifyProcessingTrace } from './priority-processing.mjs';

// The selected outline is independent of the active row's background.
// Sample only while the native dialog is modal, never during preparation.
function installPaintSample(demo) {
    const list = demo.querySelector('dialog [role=listbox]');
    const options = [...list.querySelectorAll('[role=option]')];
    window.ps01.paint = () => {
        const bounds = list.getBoundingClientRect();
        const top = bounds.top + list.clientTop, left = bounds.left + list.clientLeft;
        const bottom = top + list.clientHeight, right = left + list.clientWidth;
        return options.map(option => {
            const style = getComputedStyle(option), box = option.getBoundingClientRect();
            const clip = { top: Math.max(0, top) - box.top, bottom: box.bottom - Math.min(innerHeight, bottom),
                left: Math.max(0, left) - box.left, right: box.right - Math.min(innerWidth, right) };
            return { clip, name: option.textContent.trim().toLowerCase(), outline: style.outlineStyle,
                width: parseFloat(style.outlineWidth), color: style.outlineColor,
                visible: style.visibility === 'visible' && box.width > 0 && box.height > 0 &&
                    // client dimensions are integer CSS pixels.
                    Object.values(clip).every(amount => amount <= 1) };
        });
    };
}

const values = ['low', 'normal', 'high'];
const aligned = (event, route, value) => {
    const list = event?.lists[route];
    return event?.value === value && list?.live === value && values[list.index] === value &&
        list.values.join() === value && list.selected.join() === value &&
        list.active.join() === value && list.descendant === value;
};

// Native first focus can differ from the target after the surface's
// opening policy runs. Keep the complete transition, even on missed keys.
function openingFocus(trace, mode) {
    const open = trace.find(e => e.step === 'cem-open');
    const path = trace.slice(0, open ? trace.indexOf(open) : trace.length).filter(e => e.step === 'focusin' && e.modal)
        .map(e => e.route === 1 ? 'listbox' : e.label);
    const target = open?.focus === 1 ? 'listbox' : open?.focusedButton;
    const expected = mode === 'listbox' ? 'listbox' : 'Done';
    return { path, target, matches: !!open?.modal && target === expected && path.at(-1) === expected &&
        (mode === 'current' || path.length === 1) };
}

export function classifyGuardedEntry(row, report) {
    const { trace, first, reverse, failures } = row;
    const all = step => trace.filter(e => e.step === step);
    const pos = e => trace.indexOf(e);
    const check = (ok, failure) => { if (!ok) failures.push(failure); };
    const keys = all('keydown').filter(e => e.trusted);
    const [initial, edit, back] = keys.filter(e => ['Home', 'End'].includes(e.key));
    const direct = report.initialFocus === 'listbox';
    const enter = keys.find(e => e.key === 'Enter');
    const tab = keys.find(e => e.key === 'Tab' && pos(e) > pos(enter) && pos(e) < pos(edit));
    const escape = keys.find(e => e.key === 'Escape');
    const start = all('burst')[0], prepare = all('prepare')[0], show = all('before-show')[0];
    const focus = all('focusin').find(e => e.modal), frame = all('frame')[0];
    const wait = trace.find(e => e.op === 'wait' && e.child === 'chooser');
    const ready = trace.find(e => e.op === 'ready' && e.wait === wait?.wait);
    const capture = all('capture').find(e => pos(e) > pos(start));
    const task = all('task-end').find(e => capture && e.rev === capture.rev);
    // Escape can reach the launcher during preparation. Keep scoring the
    // whole burst even when no modal focus or paint sample ever followed.
    assert.ok(initial && edit && back && (direct || tab) && enter && escape && start && prepare && wait && ready &&
        (report.initialFocus || (show && focus)),
        'Incomplete initial entry evidence');
    const key = first === 'low' ? 'Home' : 'End';
    row.delivery = initial.route === 0 && initial.key === key && !initial.modal &&
        enter.label === 'Larger priority choices' && (direct ? !tab : tab.modal) &&
        edit.route === 1 && edit.modal && edit.key === key;
    if (report.initialFocus) {
        row.opening = openingFocus(trace, report.initialFocus);
        check(row.opening.matches, 'initial focus target');
        const navigation = keys.filter(e => pos(e) > pos(enter) && pos(e) < pos(edit)).map(e => e.key);
        check(navigation.join() === (direct ? '' : 'Shift,Tab'), 'entry key sequence');
        row.pageMoves = trace.filter(e => e.step === 'page-scroll' && pos(e) > pos(enter) && pos(e) < pos(back))
            .map(e => e.y);
        check(!row.pageMoves.length, 'page scroll during entry or return');
    }
    row.beforeTask = !!task && pos(edit) < pos(task);
    row.wait = { phase: wait.phase, requestId: wait.requestId, finalRequestId: ready.requestId,
        duringTab: tab && pos(wait) < pos(tab) && pos(tab) < pos(ready),
        duringEdit: pos(wait) < pos(edit) && pos(edit) < pos(ready),
        source: trace.filter(e => e.op === 'request' && e.requestId === wait.requestId && pos(e) < pos(wait))
            .map(e => e.attribute) };
    row.entry = aligned(show, 1, first) && aligned(focus, 1, first);
    row.frame = !frame?.modal || pos(frame) > pos(edit) ? 'no pre-edit frame' :
        aligned(frame, 1, first) ? 'current' : 'stale';
    const samples = trace.filter(e => e.paint && pos(e) <= pos(edit));
    const outlined = e => e.paint.filter(p => p.outline === 'solid' && p.width > 0 && p.color !== 'rgba(0, 0, 0, 0)');
    const marked = e => outlined(e).length === 1 && outlined(e)[0].name === first;
    row.outline = !!focus && marked(focus) && samples.every(marked);
    row.visible = samples.length > 0 && row.outline && samples.every(e => outlined(e)[0].visible);
    row.focusReturn = summarizePriorityFocus(row);
    const f = row.focusReturn;
    // Before the first change the declaration supplies Normal. There is
    // no captured owner slice until the first publication.
    const calibration = start.rev === 0 && start.value === undefined ? { ...start, value: 'normal' } : start;
    check(aligned(calibration, 0, 'normal') && (!report.settleNormal ||
        (aligned(calibration, 1, 'normal') && start.childStatus.phase === 'settled')), 'Normal calibration');
    check(row.delivery, 'initial key delivery');
    check(pos(enter) < pos(prepare) && pos(prepare) < pos(wait) && pos(ready) < pos(show) &&
        pos(show) < pos(focus) && all('before-show').length === 1, 'native preparation order');
    check(row.entry, 'entry selection');
    check(row.outline, 'selected outline');
    check(row.visible, samples.length ? 'selected row visibility' : 'no visible sample before edit');
    check(row.frame !== 'stale', 'frame selection');
    check(edit.route === 1 && edit.modal && aligned(edit, 1, first), 'selection at chooser input');
    check(capture?.value === first && task && !row.beforeTask, 'initial pair task');
    check(escape.modal && f.returned && !f.moved && f.tabFromLauncher && f.reverseOnOriginal, 'native return');
    check(!back.modal && back.route === 0 && aligned(back, 0, first), 'selection at reverse input');
    const last = trace.at(-1);
    check(aligned(last, 0, reverse) && aligned(last, 1, reverse), 'final selection');
    check(!last.modal && !row.stillOpen, 'still open');
    check(row.retained && !row.diagnostics.length, 'identity or diagnostics');
    check(all('capture').filter(e => pos(e) > pos(start)).map(e => e.value).join() === [first, reverse].join(),
        'owner publications');
    verifySelectionOnlyTrace(row);
    verifyScalarTrace(row, report.scalar);
    verifyMetadataTrace(row, report.metadata);
    verifyProcessingTrace(row, report.processing);
    if (report.entryScroll) verifyEntryScroll(row, report.entryScroll);
}

export async function installEntryMeasurements(demo, mode) {
    await demo.evaluate(installPaintSample);
    if (mode) await demo.evaluate(installEntryScroll, mode);
}

export function verifyScrollReadiness(report, mode, initialFocus) {
    for (const [sample, first] of [[report.edit, 'low'], [report.readiness, 'high']]) {
        const row = { trace: sample.trace, failures: [], first };
        if (initialFocus) assert.ok(openingFocus(sample.trace, initialFocus).matches, 'unexpected readiness focus');
        verifyEntryScroll(row, mode);
        assert.deepEqual(row.failures, []);
        assert.equal(row.scroll.onReturn, false);
    }
}

export async function verifyGuardedEntry({ page, demo, original, dialog, done, onDone, activate, settle, report, save }) {
    await installEntryMeasurements(demo, report.entryScroll);
    const press = key => page.keyboard.press(key);
    const navigateFromDone = report.initialFocus ? report.initialFocus !== 'listbox' : onDone;
    for (let i = 0; i < 12; i++) {
        const first = i % 2 ? 'high' : 'low', reverse = i % 2 ? 'low' : 'high';
        const row = { first, reverse, failures: [] };
        if (i === 0 && report.startOffset !== undefined) row.startOffset = report.startOffset;
        report.rows.push(row);
        try {
            // Processing eligibility needs the publication and request that
            // preceded the keys, even when they cross the calibration boundary.
            await page.evaluate(() => window.ps01.start());
            await activate(original.getByRole('option', { name: 'Normal', exact: true }));
            if (report.settleNormal) await page.evaluate(() => window.ps01.settle());
            await original.focus();
            await page.evaluate(() => window.ps01.mark('burst', { childStatus: window.ps01.childStatus() }));
            const edit = i % 2 ? 'End' : 'Home';
            await press(edit);
            await press('Tab');
            await press('Enter');
            if (navigateFromDone) await press('Shift+Tab');
            await press(edit);
            await press('Escape');
            await settle();
            await press('Shift+Tab');
            await press(i % 2 ? 'Home' : 'End');
            Object.assign(row, await page.evaluate(async () => {
                await window.ps01.settle();
                return window.ps01.finish();
            }));
            row.stillOpen = await dialog.isVisible();
            classifyGuardedEntry(row, report);
            console.log(i, row.wait.phase, row.delivery, row.entry, row.visible, row.failures.join(', '));
        } catch (error) {
            if (!row.trace) row.partial = await page.evaluate(() => window.ps01.finish()).catch(() => null);
            throw error;
        } finally {
            await save('ps01', report);
        }
        if (row.stillOpen) await activate(done);
    }
    const failed = report.rows.filter(row => row.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing guarded entries of ' + report.rows.length);
}
