// Observe the chooser after native admission. Only the opt-in consumption
// experiment can skip stale scalar reads in the disposable fixture.
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { inspectKey, publications, publishedBetween, selection } from './priority-list-state.mjs';
import { classifyReopen, runReopen } from './priority-native-reopen.mjs';
import { installReopenScroll } from './priority-reopen-scroll.mjs';
import { installLateChooser } from './priority-late-chooser.mjs';
import { installOriginalReplay } from './priority-original-replay.mjs';
import { installConsumption } from './priority-consumption.mjs';
import { installHighCorrection } from './priority-high-correction.mjs';
import { installDenseMarkerCorrection } from './priority-dense-marker-correction.mjs';
import { installMarkerCorrection } from './priority-marker-correction.mjs';
import { collectMarkerPlans, installMarkerTrace } from './priority-marker-trace.mjs';
import { installHomeResponse } from './priority-home-response.mjs';
import { installOwnerMarkers } from './priority-owner-markers.mjs';
import { installSetupTrace } from './priority-setup-trace.mjs';
import { installChooserGeometry } from './priority-chooser-geometry.mjs';
import { traceChooserWrites } from './priority-chooser-writes.mjs';
import { runLaunchPointer } from './priority-launch-pointer.mjs';
import { runLaunchKeys } from './priority-launch-keys.mjs';
import { priorityExample } from './priority-page-checks.mjs';

function observe(demo, { denseReturn, immediateReopen, reconcileEntry, initialAdmission, traceInitialDense, clickReturn, returnEdit, lowReopen, highEntry, closeReconcile, correctRepeatMarkers }) {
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
        return { live: host.value, request: host.getAttribute('value-request') ?? undefined, values: host.selectedValues, index: host.selectedIndex,
            selected: marked('aria-selected'), active: marked('data-active'),
            descendant: names[rows[i].findIndex(n => n.id === lists[i].getAttribute('aria-activedescendant'))] };
    };
    const paint = (route = 1) => {
        const list = lists[route], bounds = list.getBoundingClientRect();
        const top = bounds.top + list.clientTop, left = bounds.left + list.clientLeft;
        const bottom = Math.min(innerHeight, top + list.clientHeight), right = Math.min(innerWidth, left + list.clientWidth);
        return rows[route].map((node, i) => {
            const box = node.getBoundingClientRect(), style = getComputedStyle(node);
            const clip = { top: Math.max(top, 0) - box.top, bottom: box.bottom - bottom,
                left: Math.max(left, 0) - box.left, right: box.right - right };
            return { name: names[i], clip, outlined: style.outlineStyle === 'solid' &&
                parseFloat(style.outlineWidth) > 0 && style.outlineColor !== 'rgba(0, 0, 0, 0)',
                visible: style.visibility === 'visible' && box.width > 0 && box.height > 0 &&
                    Object.values(clip).every(amount => amount <= 1) };
        });
    };
    let trace, reopening = false, watching = false;
    const sample = (step, event) => {
        if (!trace) return;
        const state = runtime.instanceStates.get(owner), modal = dialog.matches(':modal');
        const scroll = reopening ? observer.reopenScroll?.(step, event, modal) : undefined;
        trace.push({ step, at: performance.now(), key: event?.key, trusted: event?.isTrusted,
            shift: denseReturn ? event?.shiftKey : undefined,
            listTarget: denseReturn ? lists.indexOf(event?.target) : undefined,
            route: route(event?.target), label: label(event?.target), modal, focus: route(document.activeElement),
            button: label(document.activeElement), value: state.slices.priority,
            rev: state.eventPayloads.priority?.revision ?? 0, lists: hosts.map(read),
            pageY: scrollY, scrollTop: lists[1].scrollTop,
            densePaint: closeReconcile && (['closing', 'close-ready', 'focusin', 'keydown', 'settled'].includes(step) ||
                clickReturn && ['focus', 'open-settled', 'return-down'].includes(step)) ?
                paint(0) : undefined,
            scroll, paint: modal && (step === 'keydown' || scroll && ['focus', 'focusin', 'shown', 'edit-down'].includes(step)) ?
                paint() : undefined });
        observer.repeatSample?.(trace.at(-1));
    };
    const passive = { capture: true, passive: true };
    for (const type of ['keydown', 'input', 'change', 'focusin'])
        document.addEventListener(type, event => sample(type, event), passive);
    if (returnEdit) document.addEventListener('pointerdown', event => {
        if (trace && !dialog.open && !(lowReopen && reopening)) sample('return-down', event);
    }, passive);
    if (clickReturn) document.addEventListener('focus', event => sample('focus', event), passive);
    if (denseReturn) document.addEventListener('keyup', event => {
        if (!trace || (event.key !== 'Home' && event.key !== 'End')) return;
        if (reopening || !dialog.open) sample('keyup', event);
        if (immediateReopen && !dialog.open) reopening = true;
    }, passive);
    let vetoNext = false;
    if (closeReconcile) {
        surface.addEventListener('cem-before-close', event => {
            if (!trace || event.target !== surface) return;
            if (vetoNext) {
                vetoNext = false;
                event.preventDefault();
            }
            sample(event.defaultPrevented ? 'veto' : 'close-request', event);
        });
        surface.addEventListener('cem-close', event => {
            if (event.target === surface) sample('cem-close', event);
        });
    }
    dialog.addEventListener('beforetoggle', event => {
        if (event.newState !== 'closed') return;
        sample('closing', event);
        // Only an admitted native close reaches this point. Leave the
        // cancelable request and native focus restoration to the browser.
        if (trace && closeReconcile) {
            observer.denseMarkers?.('closing');
            if (closeReconcile !== 'observe') reconcile(0);
            observer.denseMarkers?.('close-ready');
            sample('close-ready', event);
        }
    }, passive);
    // Same fixed rows and silent setter as the PS-01 entry experiment.
    // Leave queued work, including a pending value-request, untouched.
    function reconcile(route) {
        const host = hosts[route];
        const current = runtime.instanceStates.get(owner).slices.priority;
        const index = names.indexOf(current), list = lists[route];
        if (index < 0 || dialog.open !== (route === 0) || !owner.isConnected || !demo.contains(host) ||
            !dialog.contains(chooser) || runtime.sliceEventBindings.get(dense)?.instance.deref() !== owner ||
            runtime.sliceEventBindings.get(surface)?.instance.deref() !== owner ||
            !host.contains(list) || rows[route].some(node => !list.contains(node)) ||
            !rows[route][index].id || host.multiple || host.form)
            throw Error('Invalid retained Priority list');
        if (host.value !== current) {
            const setSlices = runtime.setInstanceSlices;
            runtime.setInstanceSlices = function (target, slices, options) {
                return setSlices.call(this, target, slices, target === host ? { ...options, render: false } : options);
            };
            try { host.value = current; }
            finally { runtime.setInstanceSlices = setSlices; }
        }
        rows[route].forEach((node, j) => {
            for (const attr of ['aria-selected', 'data-active']) {
                if ((node.getAttribute(attr) === 'true') !== (j === index))
                    node.setAttribute(attr, String(j === index));
            }
        });
        const id = rows[route][index].id;
        if (list.getAttribute('aria-activedescendant') !== id) list.setAttribute('aria-activedescendant', id);
    }
    function replayAt(phase) {
        if (!highEntry || observer.phase !== phase) return;
        sample('replay-start');
        observer.replayHigh(highEntry);
        sample('replay-end');
    }
    function watchAdmission() {
        const show = dialog.showModal;
        dialog.showModal = function (...args) {
            if (!reopening && initialAdmission && observer.setupActive) {
                const state = runtime.instanceStates.get(owner);
                const revision = state.eventPayloads.priority?.revision;
                const value = state.slices.priority;
                if (!Number.isSafeInteger(revision) || revision <= 0 || dense.value !== value)
                    throw Error('Unverified Priority owner at initial admission');
                observer.setupSample('before-admission');
                reconcile(1);
                const latest = runtime.instanceStates.get(owner);
                if (latest.eventPayloads.priority?.revision !== revision || latest.slices.priority !== value ||
                    chooser.value !== value) throw Error('Priority changed during initial admission');
                observer.setupSample('admission');
            }
            if (reopening && reconcileEntry) {
                sample('before-reconcile');
                replayAt('before');
                observer.markers?.('before-reconcile');
                vetoNext = closeReconcile === 'veto';
                reconcile(1);
                observer.markers?.('admission');
            }
            if (reopening) {
                sample('admission');
                replayAt('after');
            }
            observer.launchSample?.('show');
            const result = show.apply(this, args);
            observer.launchSample?.('shown');
            if (reopening) {
                sample('shown');
                if (observer.phase === 'queued') {
                    sample('queue-start');
                    observer.replayHigh(highEntry, true);
                    sample('queue-end');
                }
            }
            return result;
        };
        dialog.addEventListener('beforetoggle', event => {
            if (reopening && event.newState === 'open') sample('opening', event);
        }, passive);
        document.addEventListener('focus', event => {
            if (!lowReopen && reopening && dialog.contains(event.target)) sample('focus', event);
        }, passive);
    }
    if (immediateReopen) watchAdmission();
    const observer = {
        correctRepeatMarkers,
        initialDense: traceInitialDense ? () => ({
            ...read(dense, 0), paint: paint(0), modal: dialog.matches(':modal'),
            focused: document.activeElement === lists[0], button: label(document.activeElement),
            retained: dense.contains(lists[0]) && rows[0].every(node => lists[0].contains(node)),
        }) : undefined,
        get recording() { return !!trace; },
        // Some guards use the original writer captured at installation.
        // Read the complete trace at publication, including their receipts.
        get recordedWrites() { return trace?.filter(e => e.step === 'write'); },
        write(detail) { trace?.push({ step: 'write', at: performance.now(), ...detail }); },
        start() {
            vetoNext = closeReconcile === 'veto';
            trace = [];
            observer.denseMarkers?.('ready');
            sample('ready');
        },
        sampleOpen() { sample('open-settled'); },
        async drain(step) {
            // A simultaneous page wait can miss work queued by a parent
            // after the child promise resolved. Preserve that first sample.
            sample(step);
            for (const node of [owner, surface, dense, chooser]) await runtime.whenRenderSettled(node);
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        },
        finish(again = false) {
            sample('settled');
            const result = { trace, markers: observer.markers?.('settled'), retained: rows.every((group, i) => group.every(node => hosts[i].contains(node))),
                diagnostics: [owner, surface, dense, chooser].flatMap(node => runtime.diagnosticsFor(node)) };
            if (observer.denseMarkers) result.denseMarkers = observer.denseMarkers('settled');
            if (again) {
                // Keep the guard's receipts intact across the closed sample.
                if (!watching) watchAdmission();
                watching = true;
                reopening = true;
                trace = [];
                sample('closed');
            } else {
                reopening = false;
                trace = undefined;
            }
            return result;
        },
    };
    if (highEntry) observer.highEntry = true;
    if (lowReopen) observer.reopenPointer = (step, event) => {
        if (step === 'relaunch-down') reopening = true;
        sample(step, event);
    };
    return observer;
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
    const delivered = (from, to, value) => publishedBetween(trace, from, to, 1, value);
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

export async function verifyOpenChooser({ page, engine, width, revision, pace, candidate, reopen, immediateReopen, reconcileEntry, traceMarkers, traceDenseMarkers, correctDenseMarkers, protectLateMarkers, correctRepeatMarkers, activeMarkers, protectSilentRepeat, chooserGeometry, revealChooser, traceSetup, homeResponse, initialHome, initialAdmission, traceInitialDense, initialLocalMarkers, launchKeys, launchPointer, clickMarkers, clickReturn, returnEdit, protectInitialHigh, lowReopen, observeOpen, highEntry, queueHigh, guardOriginalCapture, traceHighReturn, correctHighReturn, returnLow, guardDialogCapture, handoffScalar, scalarClick, pointer, ownerMarkers, rapidEndpoints, correctMarkers, inspectOpen, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, secondReturn, guardDenseEdits, newerFrame, prepareFresh,
    denseReturn, fourthEdit, traceWrites, consumption, settle, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const report = { engine, version: page.context().browser().version(), width, revision, pace,
        candidate, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, secondReturn: secondReturn || undefined,
        guardDenseEdits: secondReturn ? guardDenseEdits : undefined, newerFrame: newerFrame || undefined, reopen: reopen || undefined, immediateReopen: immediateReopen || undefined, reconcileEntry: reconcileEntry || undefined,
        traceMarkers: traceMarkers || undefined, traceDenseMarkers: traceDenseMarkers || undefined,
        rapidEndpoints: rapidEndpoints || undefined,
        chooserGeometry: chooserGeometry || undefined,
        revealChooser: revealChooser || undefined,
        traceSetup: traceSetup || undefined, homeResponse, initialHome, initialAdmission: initialAdmission || undefined, traceInitialDense: traceInitialDense || undefined, initialLocalMarkers: initialLocalMarkers || undefined, ownerMarkers: ownerMarkers || undefined,
        protectSilentRepeat: protectSilentRepeat || undefined, protectInitialHigh: protectInitialHigh || undefined,
        activeMarkers: activeMarkers || undefined,
        correctRepeatMarkers: correctRepeatMarkers || undefined,
        protectLateMarkers: protectLateMarkers || undefined,
        correctDenseMarkers: correctDenseMarkers || undefined, correctMarkers: correctMarkers || undefined, inspectOpen: inspectOpen || undefined,
        freshReopen: prepareFresh ? true : undefined, denseReturn, fourthEdit: fourthEdit || undefined,
        consumption, traceWrites: traceWrites || undefined, rows: [] };
    const install = async () => {
        const observer = await demo.evaluateHandle(observe, { denseReturn, immediateReopen, reconcileEntry, initialAdmission, traceInitialDense, clickReturn, returnEdit, lowReopen, highEntry, closeReconcile, correctRepeatMarkers });
        if (consumption) await demo.evaluate(installConsumption, { observer, mode: consumption });
        if (originalReplay) await demo.evaluate(installOriginalReplay, { observer, mode: originalReplay, returnLow, guardDialogCapture });
        if (lateChooser) await demo.evaluate(installLateChooser, { observer, mode: lateChooser, denseScalar, guardDenseEdits, initialAdmission, guardOriginalCapture, handoffScalar });
        if (reopenScroll) await demo.evaluate(installReopenScroll, { observer, mode: reopenScroll });
        if (traceWrites) await demo.evaluate(traceChooserWrites, observer);
        if (correctMarkers) await demo.evaluate(installMarkerCorrection, observer);
        if (correctDenseMarkers) await demo.evaluate(installDenseMarkerCorrection, { observer, protectLateMarkers, protectSilentRepeat, protectInitialHigh });
        if (correctHighReturn) await demo.evaluate(installHighCorrection, observer);
        if (traceMarkers) await demo.evaluate(installMarkerTrace, { observer, activeMarkers, clickMarkers });
        if (traceDenseMarkers) await demo.evaluate(installMarkerTrace, { observer, original: true, activeMarkers, initialLocalMarkers, clickMarkers, traceHighReturn });
        if (chooserGeometry) await demo.evaluate(installChooserGeometry, { observer, revealChooser });
        if (traceSetup) await demo.evaluate(installSetupTrace, observer);
        if (ownerMarkers) await demo.evaluate(installOwnerMarkers, observer);
        if (initialHome) await page.evaluate(probe => {
            // Arm the usual edit guards at Home dispatch, before document
            // capture. No Playwright calls between reverse Tab and Home.
            window.addEventListener('keydown', event => {
                if (event.isTrusted && event.key === 'Home' && probe.setupActive && !probe.recording)
                    probe.start();
            }, { capture: true, passive: true });
        }, observer);
        if (homeResponse) await demo.evaluate(installHomeResponse, { observer, mode: homeResponse });
        return observer;
    };
    if (scalarClick) report.scalarClick = true;
    if (handoffScalar) report.handoffScalar = true;
    if (guardDialogCapture) report.guardDialogCapture = true;
    if (returnLow) report.returnLow = returnLow;
    if (correctHighReturn) report.correctHighReturn = true;
    if (guardOriginalCapture) report.guardOriginalCapture = true;
    if (launchPointer) return runLaunchPointer({ page, demo, original, trigger, dialog, list, install,
        pointer, clickMarkers, clickReturn, returnEdit, lowReopen, observeOpen, highEntry, queueHigh, traceHighReturn, done, prepareFresh, settle, save, report });
    if (launchKeys) return runLaunchKeys({ page, demo, original, trigger, dialog, done, install,
        prepareFresh, settle, save, report });
    let observer = await install();
    if (pace === 'current') {
        try { await verifyCurrent(original, observer, report, settle, save); }
        finally { await observer.dispose(); }
        return;
    }
    const filename = secondReturn ? 'second-return' : immediateReopen ? 'immediate-reopen' : reopen ? 'reopen' : denseReturn ? 'dense-return' : fourthEdit ? 'fourth-edit' : 'open-chooser';
    const press = key => page.keyboard.press(key);
    for (let i = 0; i < 24; i++) {
        // A stale end state can leak into the next setup on a reused page.
        // Isolate trials before any keys, never during return or reopening.
        if (i && prepareFresh) {
            await observer.dispose();
            await prepareFresh();
            observer = await install();
        }
        // Reopening always follows a real dense edit. Move the matched
        // same-choice control to the first selection key after reopening.
        const row = denseReturn ? denseSequence(reopen ? i % 2 : i, rapidEndpoints ? 'burst' : denseReturn) :
            fourthEdit ? fourthSequence(i) : sequence(i);
        if (closeReconcile === 'veto') row.cancelClose = true;
        report.rows.push(row);
        try {
            await original.press(endpoint(row.first));
            // Launch before the child response. Holding a pre-admission
            // response would block native dialog readiness.
            const home = row.first === 'high' ? initialHome : undefined;
            if (row.first !== 'high' || (!homeResponse && !home?.startsWith('rapid-'))) await settle();
            await press('Tab');
            await expect(trigger).toBeFocused();
            await press('Enter');
            await expect(dialog).toBeVisible();
            if (await done.evaluate(node => node === document.activeElement)) await press('Shift+Tab');
            if (!home || home.endsWith('wait')) {
                await expect(list).toBeFocused();
                await settle();
            }
            if (!home) await observer.evaluate(probe => probe.start());
            for (const [index, key] of row.keys.entries()) {
                if (row.cancelClose && key === 'Escape') {
                    await press('Escape');
                    await press(row.keys[0]);
                }
                await press(key);
                // Separate timing control. Never hold the publication or
                // wait between native Escape, Shift+Tab and the dense key.
                if (newerFrame && key !== 'Escape')
                    await page.evaluate(() => new Promise(done => requestAnimationFrame(done)));
                // Keep the page-paced return identical after the last choice.
                if (rapidEndpoints && index < row.choices.length - 1) continue;
                if (pace !== 'rapid' && key !== 'Escape') {
                    await settle();
                    if (pace === 'ordered') await observer.evaluate((probe, i) => probe.drain('page-edit-' + i), index);
                }
            }
            if (denseReturn) {
                // Preserve native return. No locator action or wait between Escape and the edit.
                await press('Shift+Tab');
                await press(row.denseKey);
            }
            if (!immediateReopen) {
                await settle();
                await observer.evaluate(probe => probe.drain('page-return'));
                Object.assign(row, await observer.evaluate((probe, again) => probe.finish(again), reopen));
                row.result = denseReturn ? classifyDenseReturn(row) : classifyOpenChooser(row);
            }
            if (reopen) await runReopen({ row, i, observer, press, dialog, done, list, settle, inspectOpen, secondReturn });
            if (immediateReopen) {
                // Split only after the full route. Dense keyup is the shared
                // boundary, with no round trip before Tab and Enter.
                const { trace } = row.reopened;
                const boundary = trace.findIndex(e => e.step === 'keyup' && !e.modal);
                assert.ok(boundary > 0, 'Missing dense keyup');
                row.immediateReopen = true;
                row.trace = trace.slice(0, boundary + 1);
                row.reopened.trace = trace.slice(boundary);
                row.result = classifyDenseReturn(row);
            }
            if (reopen) row.reopened.result = classifyReopen(row);
            if (traceSetup) await collectMarkerPlans(page, row.reopened.setup);
            if (traceMarkers) await collectMarkerPlans(page, row.reopened.markers);
            if (traceDenseMarkers) await collectMarkerPlans(page, row.reopened.denseMarkers);
            const keys = denseReturn ? [...row.keys, 'Shift+Tab', row.denseKey] : row.keys;
            console.log(i, keys.join(' '), row.result.failures.join(', '));
            if (reopen) console.log(i, 'reopen', row.reopened.key, row.reopened.result.failures.join(', '));
        } catch (error) {
            if (!row.trace || reopen) row.partial = await observer.evaluate(probe => probe.finish()).catch(() => null);
            throw error;
        } finally {
            await save(filename, report);
        }
    }
    await observer.dispose();
    const failed = report.rows.filter(row => row.result.failures.length || row.reopened?.result.failures.length);
    assert.equal(failed.length, 0, failed.length + ' failing open chooser sequences');
}

// Both prefixes finish on the opposite endpoint. Balance direction and
// dense-list intent before running, independently of the state at return.
export function denseSequence(i, mode) {
    const first = i % 2 ? 'high' : 'low', opposite = i % 2 ? 'low' : 'high';
    // Normal and the two endpoints are distinct, so the second key
    // changes the original whether or not it has consumed Normal yet.
    if (mode === 'newer') return { first, choices: ['normal'], repeat: false, expected: opposite,
        denseKey: endpoint(opposite), keys: [i % 2 ? 'ArrowUp' : 'ArrowDown', 'Escape'] };
    const choices = mode === 'single' ? [opposite] : [opposite, first, opposite];
    const repeat = i % 4 >= 2, expected = repeat ? opposite : first;
    return { first, choices, repeat, expected, denseKey: endpoint(expected), keys: [...choices.map(endpoint), 'Escape'] };
}

export function classifyDenseReturn(row) {
    const { trace, first, choices, repeat, expected, denseKey } = row;
    const failures = [];
    const check = (ok, reason) => { if (!ok) failures.push(reason); return !!ok; };
    const keys = trace.filter(e => e.step === 'keydown' && e.trusted);
    const prefix = row.cancelClose ? [...row.keys, row.keys[0], 'Escape'] : row.keys;
    const order = check(keys.map(e => e.key).join() === [...prefix, 'Shift', 'Tab', denseKey].join(), 'trusted key order');
    const [escape, shift, tab, edit] = keys.slice(prefix.length - 1);
    const closing = trace.find(e => e.step === 'closing');
    const launcher = trace.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
    const focus = trace.find(e => e.step === 'focusin' && !e.modal && e.route === 0);
    const up = trace.find(e => e.step === 'keyup' && e.trusted && e.key === denseKey);
    const page = trace.find(e => e.step === 'page-return'), last = trace.at(-1);
    const ordered = [escape, closing, launcher, shift, tab, focus, edit, up];
    if (!row.immediateReopen) ordered.push(page, last);
    const returned = check(ordered.every((e, i) => e && (!i || trace.indexOf(e) > trace.indexOf(ordered[i - 1]))) &&
        [shift, tab].every(e => !e.modal && e.label === launcher.label && e.button === launcher.label) && tab.shift &&
        focus.listTarget === 0 && [edit, up].every(e => !e.modal && e.focus === 0 && e.listTarget === 0 && !e.shift), 'native route');
    check(selection(trace[0], first).aligned && selection(trace[0], first, 0).aligned, 'open selection');
    const prior = choices.at(-1);
    const chooser = [first, ...choices].map((value, i) => {
        const key = keys[i], sample = inspectKey(key, value);
        check(sample.live && sample.markers && sample.outline, 'chooser selection ' + i);
        check(sample.visible, 'chooser visibility ' + i);
        return sample.delivered && key.listTarget === 1 && (i === choices.length || publishedBetween(trace, key, keys[i + 1], 1, choices[i]));
    });
    const ready = check(order && returned && chooser.every(Boolean) && edit.value === prior && edit.rev === escape.rev,
        'chooser publication or delivery');
    const samples = [launcher, focus, edit].map(e => selection(e, prior, 0));
    for (const [i, phase] of ['launcher', 'dense focus', 'dense key'].entries())
        check(samples[i].aligned, phase + ' selection');
    const state = !ready ? 'incomplete' : !samples[2].live ? 'stale' : !samples[2].markers ? 'markers' : 'current';
    const silent = ready && !publications(trace, edit, up).length && up.rev === edit.rev && up.value === prior;
    const emitted = ready && publishedBetween(trace, edit, up, 0, expected);
    check(repeat ? silent : emitted, repeat ? 'repeat publication' : 'missing dense publication');
    check(trace.filter(e => e.step === 'input' || e.step === 'change').length === 2 * (choices.length + Number(!repeat)), 'event count');
    if (row.immediateReopen) {
        check(last === up && !page && selection(up, expected, 0).live, 'dense keyup');
        return { samples, state, silent, emitted, failures };
    }
    const agrees = (e, value) => !!e && e.rev === up?.rev && selection(e, value, 0).aligned && selection(e, value).aligned;
    const pageFinal = check(agrees(page, expected), 'page selection');
    const final = check(agrees(last, expected), 'settled selection');
    check(last.focus === 0 && !last.modal && row.retained && !row.diagnostics.length, 'focus, identity or diagnostics');
    return { samples, state, silent, emitted, lost: !repeat && silent && agrees(last, prior),
        duplicate: repeat && emitted, pageFinal, final, failures };
}
