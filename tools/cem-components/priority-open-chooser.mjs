// Observe the shipped chooser after native admission. No pair coordinator,
// runtime replacements, focus overrides or selected-row scrolling.
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { traceChooserWrites } from './priority-chooser-writes.mjs';
import { priorityExample } from './priority-page-checks.mjs';

function observe(demo) {
    const runtime = window.cemPlaygroundRuntime;
    const hosts = [...demo.querySelectorAll('cem-select')];
    const [dense, chooser] = hosts;
    const surface = demo.querySelector('cem-dialog'), dialog = surface.querySelector('dialog');
    const owner = runtime.sliceEventBindings.get(dense)?.instance.deref();
    if (!owner || owner !== runtime.sliceEventBindings.get(surface)?.instance.deref()) throw Error('Missing Priority owner');
    const lists = hosts.map(host => host.querySelector('[role=listbox]'));
    const rows = lists.map(list => [...list.querySelectorAll('[role=option]')]);
    const names = ['low', 'normal', 'high'];
    if (hosts.length !== 2 || rows.some(group => group.map(n => n.textContent.trim().toLowerCase()).join() !== names.join()))
        throw Error('Unexpected Priority options');
    const route = node => hosts.indexOf(node?.closest('cem-select'));
    const label = node => node?.closest('button')?.textContent.trim();
    const read = (host, i) => {
        const marked = attr => names.filter((_, j) => rows[i][j].getAttribute(attr) === 'true');
        return { live: host.value, values: host.selectedValues, index: host.selectedIndex,
            selected: marked('aria-selected'), active: marked('data-active'),
            descendant: names[rows[i].findIndex(n => n.id === lists[i].getAttribute('aria-activedescendant'))] };
    };
    const paint = () => {
        const list = lists[1], bounds = list.getBoundingClientRect();
        const top = bounds.top + list.clientTop, left = bounds.left + list.clientLeft;
        const bottom = Math.min(innerHeight, top + list.clientHeight), right = Math.min(innerWidth, left + list.clientWidth);
        return rows[1].map((node, i) => {
            const box = node.getBoundingClientRect(), style = getComputedStyle(node);
            const clip = { top: Math.max(top, 0) - box.top, bottom: box.bottom - bottom,
                left: Math.max(left, 0) - box.left, right: box.right - right };
            return { name: names[i], clip, outlined: style.outlineStyle === 'solid' &&
                parseFloat(style.outlineWidth) > 0 && style.outlineColor !== 'rgba(0, 0, 0, 0)',
                visible: style.visibility === 'visible' && box.width > 0 && box.height > 0 &&
                    Object.values(clip).every(amount => amount <= 1) };
        });
    };
    let trace;
    const sample = (step, event) => {
        if (!trace) return;
        const state = runtime.instanceStates.get(owner), modal = dialog.matches(':modal');
        trace.push({ step, at: performance.now(), key: event?.key, trusted: event?.isTrusted,
            route: route(event?.target), label: label(event?.target), modal, focus: route(document.activeElement),
            button: label(document.activeElement), value: state.slices.priority,
            rev: state.eventPayloads.priority?.revision ?? 0, lists: hosts.map(read),
            pageY: scrollY, scrollTop: lists[1].scrollTop,
            paint: modal && step === 'keydown' ? paint() : undefined });
    };
    const passive = { capture: true, passive: true };
    for (const type of ['keydown', 'input', 'change', 'focusin'])
        document.addEventListener(type, event => sample(type, event), passive);
    dialog.addEventListener('beforetoggle', event => {
        if (event.newState === 'closed') sample('closing', event);
    }, passive);
    return {
        get recording() { return !!trace; },
        write(detail) { trace?.push({ step: 'write', at: performance.now(), ...detail }); },
        start() { trace = []; sample('ready'); },
        async drain(step) {
            // A simultaneous page wait can miss work queued by a parent
            // after the child promise resolved. Preserve that first sample.
            sample(step);
            for (const node of [owner, surface, dense, chooser]) await runtime.whenRenderSettled(node);
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        },
        finish() {
            sample('settled');
            const result = { trace, retained: rows.every((group, i) => group.every(node => hosts[i].contains(node))),
                diagnostics: [owner, surface, dense, chooser].flatMap(node => runtime.diagnosticsFor(node)) };
            trace = undefined;
            return result;
        },
    };
}

const names = ['low', 'normal', 'high'];
const endpoint = value => value === 'low' ? 'Home' : 'End';
function sequence(i) {
    const first = i % 2 ? 'high' : 'low', opposite = i % 2 ? 'low' : 'high';
    const relative = i % 4 < 2, second = i % 8 < 4 ? opposite : 'normal';
    const third = second === 'normal' ? opposite : relative ? 'normal' : first;
    const arrow = (from, to) => names.indexOf(from) < names.indexOf(to) ? 'ArrowDown' : 'ArrowUp';
    return { first, second, third, relative,
        keys: [second === 'normal' ? arrow(first, second) : endpoint(second),
            relative ? arrow(second, third) : endpoint(third), 'Escape'] };
}

function selection(event, value, route = 1) {
    const list = event?.lists[route];
    const live = !!list && event.value === value && list.live === value &&
        names[list.index] === value && list.values.join() === value;
    const markers = !!list && list.selected.join() === value && list.active.join() === value && list.descendant === value;
    return { live, markers, aligned: live && markers };
}

function inspectKey(event, value) {
    const paint = event?.paint ?? [];
    return { ...selection(event, value), delivered: !!event?.modal && event.route === 1 && event.focus === 1,
        outline: paint.filter(p => p.outlined).map(p => p.name).join() === value,
        visible: !!paint.find(p => p.name === value)?.visible };
}

export function classifyOpenChooser(row) {
    const { trace, first, second, third, keys } = row;
    const failures = [];
    const check = (ok, reason) => { if (!ok) failures.push(reason); };
    const presses = trace.filter(e => e.step === 'keydown' && e.trusted);
    const [edit, next, escape] = presses;
    const delivered = (from, to, expected) => {
        if (!from || !to) return false;
        const events = trace.slice(trace.indexOf(from) + 1, trace.indexOf(to))
            .filter(e => e.step === 'input' || e.step === 'change');
        return from.modal && from.route === 1 && events.map(e => e.step).join() === 'input,change' &&
            events.every(e => e.modal && e.route === 1 && e.lists[1].live === expected) &&
            to.rev === from.rev + 1 && to.value === expected;
    };
    const atSecond = inspectKey(edit, first), atThird = inspectKey(next, second), atEscape = inspectKey(escape, third);
    const published = [delivered(edit, next, second), delivered(next, escape, third)];
    const closing = trace.find(e => e.step === 'closing');
    const returned = trace.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
    const pageSample = trace.find(e => e.step === 'page-return');
    const last = trace.at(-1);
    check(presses.map(e => e.key).join() === keys.join(), 'trusted key order');
    check(selection(trace[0], first, 0).aligned && selection(trace[0], first).aligned, 'open selection');
    for (const [phase, state] of [['second', atSecond], ['third', atThird], ['Escape', atEscape]]) {
        for (const field of ['delivered', 'live', 'markers', 'outline', 'visible'])
            check(state[field], phase + ' ' + field);
    }
    check(published[0], 'second publication');
    check(published[1], 'third publication');
    check(trace.filter(e => e.step === 'input' || e.step === 'change').length === 4, 'event count');
    check(closing && returned && trace.indexOf(escape) < trace.indexOf(closing) &&
        trace.indexOf(closing) < trace.indexOf(returned) && !last.modal &&
        last.button === 'Larger priority choices', 'native return');
    const denseAtClose = selection(closing, third, 0).aligned, denseAtReturn = selection(returned, third, 0).aligned;
    const agrees = e => selection(e, third, 0).aligned && selection(e, third).aligned && e.rev === escape?.rev;
    const final = agrees(last);
    const pageFinal = pageSample && agrees(pageSample);
    if (pageSample) check(pageFinal, 'page return selection');
    check(denseAtClose, 'original at close');
    check(denseAtReturn, 'original at return');
    check(final, 'settled selection');
    check(row.retained && !row.diagnostics.length, 'identity or diagnostics');
    return { atSecond, atThird, atEscape, published, denseAtClose, denseAtReturn, pageFinal, final, failures };
}

export async function verifyOpenChooser({ page, engine, width, revision, pace, traceWrites, settle, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const report = { engine, version: page.context().browser().version(), width, revision, pace, traceWrites: traceWrites || undefined, rows: [] };
    const observer = await demo.evaluateHandle(observe);
    if (traceWrites) await demo.evaluate(traceChooserWrites, observer);
    const press = key => page.keyboard.press(key);
    for (let i = 0; i < 24; i++) {
        const row = sequence(i);
        report.rows.push(row);
        try {
            await original.press(endpoint(row.first));
            await settle();
            await press('Tab');
            await expect(trigger).toBeFocused();
            await press('Enter');
            await expect(dialog).toBeVisible();
            if (await done.evaluate(node => node === document.activeElement)) await press('Shift+Tab');
            await expect(list).toBeFocused();
            await settle();
            await observer.evaluate(probe => probe.start());
            for (const [index, key] of row.keys.entries()) {
                await press(key);
                if (pace !== 'rapid' && key !== 'Escape') {
                    await settle();
                    if (pace === 'ordered') await observer.evaluate((probe, i) => probe.drain('page-edit-' + i), index);
                }
            }
            await settle();
            await observer.evaluate(probe => probe.drain('page-return'));
            Object.assign(row, await observer.evaluate(probe => probe.finish()));
            row.result = classifyOpenChooser(row);
            console.log(i, row.keys.join(' '), row.result.failures.join(', '));
        } catch (error) {
            if (!row.trace) row.partial = await observer.evaluate(probe => probe.finish()).catch(() => null);
            throw error;
        } finally {
            await save('open-chooser', report);
        }
    }
    await observer.dispose();
    const failed = report.rows.filter(row => row.result.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing open chooser sequences');
}
