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

const changeKey = (first, second) => second === 'normal' ?
    (first === 'low' ? 'ArrowDown' : 'ArrowUp') : (second === 'low' ? 'Home' : 'End');

// Split the burst at each trusted key. A change on the original can
// publish the intended value even when the chooser missed the key.
function chooserEdit(trace, key, end, expected) {
    const between = trace.slice(trace.indexOf(key) + 1, trace.indexOf(end));
    const publications = between.filter(e => e.step === 'capture');
    const events = between.filter(e => e.step === 'input' || e.step === 'change');
    const reached = key.modal && key.route === 1;
    const accepted = reached && publications.length === 1 && publications[0].value === expected &&
        events.length === 2 && events[0].step === 'input' && events[1].step === 'change' &&
        events.every(e => e.modal && e.route === 1 && e.lists[1].live === expected);
    return { reached, accepted, publication: publications[0] };
}

function classifyConsecutive(row, prior, key, escape, check) {
    const { trace, first, second, third, thirdKey } = row;
    const next = chooserEdit(trace, key, escape, third);
    const task = prior.accepted && trace.find(e => e.step === 'task-end' && e.rev >= prior.publication.rev);
    const list = key.lists[1];
    const outline = key.paint?.filter(p => p.outline === 'solid' && p.width > 0 &&
        p.color !== 'rgba(0, 0, 0, 0)').map(p => p.name);
    const live = key.value === second && list.live === second && values[list.index] === second && list.values.join() === second;
    const current = aligned(key, 1, second);
    const oldMarkers = list.selected.join() === first && list.active.join() === first && list.descendant === first;
    const beforeTask = !!task && trace.indexOf(key) < trace.indexOf(task);
    const visible = key.paint?.find(p => p.name === second)?.visible;
    row.consecutive = {
        target: key.label ?? key.route, reached: next.reached, accepted: next.accepted,
        published: next.publication?.value, beforeTask, live, current, oldMarkers, outline, visible,
        oldOutline: outline?.join() === first, relative: key.key.startsWith('Arrow'),
    };
    check(key.key === thirdKey && next.reached, 'third key delivery');
    check(next.reached && current, 'selection at third input');
    check(next.reached && outline?.join() === second, 'selected outline at third input');
    if (next.reached) check(visible, 'selected row visibility at third input');
    check(!beforeTask, 'third key before second pair task');
    check(next.accepted, 'third change publication');
    return next.accepted;
}

function classifyChange(row, edit, nextKey, escape, check) {
    const { trace, first, second, third } = row;
    const start = trace.findIndex(e => e.step === 'burst');
    const burst = trace.slice(start + 1);
    const events = burst.filter(e => e.step === 'input' || e.step === 'change');
    const prior = chooserEdit(trace, edit, third ? nextKey : escape, second);
    const { reached, accepted } = prior;
    const lastAccepted = third ? classifyConsecutive(row, prior, nextKey, escape, check) : accepted;
    const expected = third ?? second;
    const close = burst.find(e => e.step === 'before-close');
    const tab = burst.find(e => e.step === 'keydown' && e.key === 'Tab' && e.trusted &&
        trace.indexOf(e) > trace.indexOf(escape));
    assert.ok(tab && burst.findLast(e => e.step === 'keydown') === tab, 'Missing final reverse Tab');
    const returning = trace.slice(trace.indexOf(escape) + 1, trace.indexOf(tab)).filter(e => e.step === 'focusin');
    const launcher = 'Larger priority choices';
    const returned = returning.find(e => e.label === launcher && !e.modal);
    const last = trace.at(-1);
    const both = e => aligned(e, 0, expected) && aligned(e, 1, expected);
    row.focusReturn = { returned: !!returned, moved: !!returned && returning.at(-1) !== returned,
        tabFromLauncher: tab?.label === launcher, originalFocused: last.focus === 0 && !last.modal };
    const outcome = row.change = {
        target: edit.label ?? edit.route, reached, accepted,
        chooserAtEscape: aligned(escape, 1, expected),
        denseAtClose: aligned(close, 0, expected), chooserAtClose: aligned(close, 1, expected),
        denseAtReturn: aligned(returned, 0, expected), chooserAtReturn: aligned(returned, 1, expected),
        captures: burst.filter(e => e.step === 'capture').map(e => e.value),
        atClose: both(close), atReturn: both(returned), final: both(last),
        overwritten: lastAccepted && (last.value !== expected || last.lists.some(list => list.live !== expected)),
    };
    const choices = third ? [first, second, third] : [first, second];
    check(events.length === choices.length * 2 && events.every((event, i) => event.route === (i < 2 ? 0 : 1) &&
        event.step === (i % 2 ? 'change' : 'input') && event.lists[event.route].live === choices[Math.floor(i / 2)]),
        'selection events');
    check(accepted, 'chooser change publication');
    check(escape.modal && outcome.chooserAtEscape, 'chooser selection at Escape');
    check(outcome.atClose && trace.indexOf(close) > trace.indexOf(escape) &&
        trace.indexOf(close) < trace.indexOf(returned), 'selection at close');
    check(outcome.atReturn && both(tab), 'selection at return');
    const f = row.focusReturn;
    check(f.returned && !f.moved && f.tabFromLauncher && f.originalFocused, 'native return');
}

export function classifyGuardedEntry(row, report) {
    const { trace, first, second, third, reverse, failures } = row;
    const all = step => trace.filter(e => e.step === step);
    const pos = e => trace.indexOf(e);
    const check = (ok, failure) => { if (!ok) failures.push(failure); };
    const keys = all('keydown').filter(e => e.trusted);
    const [initial, edit, back] = keys.filter(e => ['Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key));
    if (report.consecutive) assert.ok(third && back && row.thirdKey, 'Missing third selection key');
    const direct = report.initialFocus === 'listbox';
    const enter = keys.find(e => e.key === 'Enter');
    const tab = keys.find(e => e.key === 'Tab' && pos(e) > pos(enter) && pos(e) < pos(edit));
    const escape = keys.find(e => e.key === 'Escape');
    const start = all('burst')[0], prepare = all('prepare')[0], show = all('before-show')[0];
    const focus = all('focusin').find(e => e.modal), frame = all('frame')[0];
    const wait = trace.find(e => e.op === 'wait' && e.child === 'chooser');
    const ready = trace.find(e => e.op === 'ready' && e.wait === wait?.wait);
    const capture = all('capture').find(e => pos(e) > pos(start));
    // A fast second publication can supersede the first in one queued task.
    const task = all('task-end').find(e => capture && (second ? e.rev >= capture.rev : e.rev === capture.rev));
    // Escape can reach the launcher during preparation. Keep scoring the
    // whole burst even when no modal focus or paint sample ever followed.
    assert.ok(initial && edit && (second || back) && (direct || tab) && enter && escape && start && prepare && wait && ready &&
        (report.initialFocus || (show && focus)),
        'Incomplete initial entry evidence');
    const key = first === 'low' ? 'Home' : 'End';
    row.delivery = initial.route === 0 && initial.key === key && !initial.modal &&
        enter.label === 'Larger priority choices' && (direct ? !tab : tab.modal) &&
        edit.route === 1 && edit.modal && edit.key === (second ? changeKey(first, second) : key);
    if (report.initialFocus) {
        row.opening = openingFocus(trace, report.initialFocus);
        check(row.opening.matches, 'initial focus target');
        const navigation = keys.filter(e => pos(e) > pos(enter) && pos(e) < pos(edit)).map(e => e.key);
        check(navigation.join() === (direct ? '' : 'Shift,Tab'), 'entry key sequence');
        row.pageMoves = trace.filter(e => e.step === 'page-scroll' && pos(e) > pos(enter) && pos(e) < pos(second ? trace.at(-1) : back))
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
    if (second) {
        check(all('capture').filter(e => pos(e) < pos(start)).map(e => e.value).join() === 'normal',
            'missing Normal publication');
        classifyChange(row, edit, back, escape, check);
    } else {
        row.focusReturn = summarizePriorityFocus(row);
        const f = row.focusReturn;
        check(escape.modal && f.returned && !f.moved && f.tabFromLauncher && f.reverseOnOriginal, 'native return');
        check(!back.modal && back.route === 0 && aligned(back, 0, first), 'selection at reverse input');
    }
    const last = trace.at(-1);
    const final = third ?? second ?? reverse;
    check(aligned(last, 0, final) && aligned(last, 1, final), 'final selection');
    check(!last.modal && !row.stillOpen, 'still open');
    check(row.retained && !row.diagnostics.length, 'identity or diagnostics');
    const expected = third ? [first, second, third] : [first, final];
    check(all('capture').filter(e => pos(e) > pos(start)).map(e => e.value).join() === expected.join(),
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
        const second = report.entryEdit === 'normal' ? 'normal' : reverse;
        const row = report.entryEdit ? { first, second, failures: [] } : { first, reverse, failures: [] };
        if (report.consecutive) {
            // Balance both starting endpoints in each block of four. From
            // Normal both routes target the same endpoint. From an endpoint
            // the arrow goes to Normal and Home/End returns to the first.
            const relative = i % 4 < 2;
            row.third = second === 'normal' ? reverse : relative ? 'normal' : first;
            row.thirdKey = relative ? (values.indexOf(row.third) < values.indexOf(second) ? 'ArrowUp' : 'ArrowDown')
                : changeKey(second, row.third);
        }
        if (i === 0 && report.startOffset !== undefined) row.startOffset = report.startOffset;
        report.rows.push(row);
        try {
            // Processing eligibility needs the publication and request that
            // preceded the keys, even when they cross the calibration boundary.
            // A successful return to Normal would otherwise turn the next
            // calibration into a no-op. Seed both arms outside the burst.
            if (report.entryEdit) {
                await original.press('Home');
                await page.evaluate(() => window.ps01.settle());
            }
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
            await press(row.second ? changeKey(first, second) : edit);
            if (row.thirdKey) await press(row.thirdKey);
            await press('Escape');
            await settle();
            await press('Shift+Tab');
            // Leave the last changed value observable through settlement.
            if (!row.second) await press(i % 2 ? 'Home' : 'End');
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
