// Observe the chooser after native admission. Only the opt-in consumption
// experiment can skip stale scalar reads in the disposable fixture.
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { installConsumption } from './priority-consumption.mjs';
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

// Each block of four includes both endpoint directions for each intent.
// Keep the same prefix and decide every key before recording the burst.
export function fourthSequence(i) {
    const first = i % 2 ? 'high' : 'low', second = i % 2 ? 'low' : 'high';
    const third = first, repeat = i % 4 >= 2, fourth = repeat ? third : second;
    return { first, second, third, fourth, repeat, keys: [endpoint(second), endpoint(third), endpoint(fourth), 'Escape'] };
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

function publications(trace, from, to) {
    return trace.slice(trace.indexOf(from) + 1, trace.indexOf(to))
        .filter(e => e.step === 'input' || e.step === 'change');
}

function fourthOutcome(row, presses, published, delivered) {
    const { trace, second, third, fourth, repeat } = row;
    const [, , from, escape] = presses;
    const ready = presses.length === row.keys.length && presses.every((e, i) =>
        e.key === row.keys[i] && e.modal && e.route === 1 && e.focus === 1) &&
        published.every(Boolean) && from.value === third;
    const list = from?.lists[1], local = list?.live;
    const coherent = list && names[list.index] === local && list.values.join() === local;
    const state = !ready || !coherent ? 'incomplete' : local === second ? 'rollback' : local === third ? 'current' : 'other';
    const silent = ready && !publications(trace, from, escape).length && escape.rev === from.rev && escape.value === third;
    const emitted = ready && delivered(from, escape, fourth);
    const last = trace.at(-1);
    const lost = !repeat && silent && last.step === 'settled' && last.rev === from.rev &&
        selection(last, third, 0).aligned && selection(last, third).aligned;
    return { state, local, silent, emitted, lost, duplicate: repeat && emitted,
        overwritten: !repeat && emitted && last.value !== fourth };
}

export function classifyOpenChooser(row) {
    const { trace, first, second, third, fourth, keys } = row;
    const failures = [];
    const check = (ok, reason) => { if (!ok) failures.push(reason); };
    const presses = trace.filter(e => e.step === 'keydown' && e.trusted);
    const [edit, next, extra] = presses;
    const escape = presses[fourth ? 3 : 2], expected = fourth ?? third;
    const delivered = (from, to, expected) => {
        if (!from || !to) return false;
        const events = publications(trace, from, to);
        return from.modal && from.route === 1 && events.map(e => e.step).join() === 'input,change' &&
            events.every(e => e.modal && e.route === 1 && e.lists[1].live === expected) &&
            to.rev === from.rev + 1 && to.value === expected;
    };
    const atSecond = inspectKey(edit, first), atThird = inspectKey(next, second), atEscape = inspectKey(escape, expected);
    const published = [delivered(edit, next, second), delivered(next, fourth ? extra : escape, third)];
    const closing = trace.find(e => e.step === 'closing');
    const returned = trace.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
    const pageSample = trace.find(e => e.step === 'page-return');
    const last = trace.at(-1);
    check(presses.map(e => e.key).join() === keys.join(), 'trusted key order');
    check(selection(trace[0], first, 0).aligned && selection(trace[0], first).aligned, 'open selection');
    const samples = [['second', atSecond], ['third', atThird]];
    const atFourth = fourth && inspectKey(extra, third);
    if (fourth) samples.push(['fourth', atFourth]);
    samples.push(['Escape', atEscape]);
    for (const [phase, state] of samples) {
        for (const field of ['delivered', 'live', 'markers', 'outline', 'visible'])
            check(state[field], phase + ' ' + field);
    }
    check(published[0], 'second publication');
    check(published[1], 'third publication');
    check(trace.filter(e => e.step === 'input' || e.step === 'change').length === (fourth && !row.repeat ? 6 : 4), 'event count');
    check(closing && returned && trace.indexOf(escape) < trace.indexOf(closing) &&
        trace.indexOf(closing) < trace.indexOf(returned) && !last.modal &&
        last.button === 'Larger priority choices', 'native return');
    const denseAtClose = selection(closing, expected, 0).aligned, denseAtReturn = selection(returned, expected, 0).aligned;
    const agrees = e => selection(e, expected, 0).aligned && selection(e, expected).aligned && e.rev === escape?.rev;
    const final = agrees(last);
    const pageFinal = pageSample && agrees(pageSample);
    if (pageSample) check(pageFinal, 'page return selection');
    check(denseAtClose, 'original at close');
    check(denseAtReturn, 'original at return');
    check(final, 'settled selection');
    check(row.retained && !row.diagnostics.length, 'identity or diagnostics');
    const result = { atSecond, atThird, atEscape, published, denseAtClose, denseAtReturn, pageFinal, final, failures };
    if (fourth) {
        const outcome = fourthOutcome(row, presses, published, delivered);
        check(row.repeat ? outcome.silent : outcome.emitted, row.repeat ? 'same-choice event' : 'fourth publication');
        result.atFourth = atFourth;
        result.outcome = outcome;
    }
    return result;
}

// An edit on the other route must be able to change the chooser's live
// value. Isolate this positive control from the open-chooser bursts.
async function verifyCurrent(original, observer, report, settle, save) {
    for (const expected of ['low', 'high', 'low', 'high']) {
        const key = endpoint(expected);
        await observer.evaluate(probe => probe.start());
        await original.press(key);
        await settle();
        await observer.evaluate(probe => probe.drain('page-edit'));
        const row = { key, expected, ...await observer.evaluate(probe => probe.finish()) };
        report.rows.push(row);
        await save('current', report);
        checkCurrent(row);
    }
}

export function checkCurrent(row) {
    const { trace, expected, key } = row;
    const presses = trace.filter(e => e.step === 'keydown');
    const last = trace.at(-1);
    assert.equal(presses.length, 1);
    const [press] = presses;
    assert.ok(press.trusted && press.key === key && press.route === 0 && press.focus === 0 && !press.modal);
    assert.notEqual(press.lists[1].live, expected);
    const events = publications(trace, press, last);
    assert.deepEqual(events.map(e => e.step), ['input', 'change']);
    assert.ok(events.every(e => e.route === 0 && e.lists[0].live === expected));
    assert.ok(last.rev === press.rev + 1 && last.focus === 0 && !last.modal);
    assert.ok(selection(last, expected, 0).aligned && selection(last, expected).aligned);
    assert.ok(row.retained && !row.diagnostics.length);
}

export async function verifyOpenChooser({ page, engine, width, revision, pace, fourthEdit, traceWrites, consumption, settle, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const report = { engine, version: page.context().browser().version(), width, revision, pace,
        fourthEdit: fourthEdit || undefined, consumption, traceWrites: traceWrites || undefined, rows: [] };
    const observer = await demo.evaluateHandle(observe);
    if (consumption) await demo.evaluate(installConsumption, { observer, mode: consumption });
    if (traceWrites) await demo.evaluate(traceChooserWrites, observer);
    if (pace === 'current') {
        try { await verifyCurrent(original, observer, report, settle, save); }
        finally { await observer.dispose(); }
        return;
    }
    const press = key => page.keyboard.press(key);
    for (let i = 0; i < 24; i++) {
        const row = fourthEdit ? fourthSequence(i) : sequence(i);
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
            await save(fourthEdit ? 'fourth-edit' : 'open-chooser', report);
        }
    }
    await observer.dispose();
    const failed = report.rows.filter(row => row.result.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing open chooser sequences');
}
