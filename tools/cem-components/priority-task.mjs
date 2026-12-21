// PS-01 only. The disposable page owns these private hooks and retained nodes.
// This deliberately bypasses binding discovery. It cannot establish PS-02.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { expect } from 'playwright/test';
import { tracePriorityChildWork, summarizeChildWork } from './priority-child-work.mjs';
import { installSelectionOnlyProbe, verifySelectionOnlyTrace, verifySelectionReadiness } from './priority-selection-only.mjs';
import { traceDensePriority, summarizeDensePriority } from './priority-dense-rollback.mjs';
import { installScalarProbe, verifyScalarTrace, verifyScalarContract } from './priority-scalar-revision.mjs';
import { traceChooserMutations } from './priority-chooser-mutations.mjs';
import { installMetadataProbe, verifyMetadataTrace, verifyMetadataContract } from './priority-metadata-exception.mjs';
import { installProcessingProbe, verifyProcessingTrace, verifyProcessingControl, verifySupersededValue, checkReopeningTask } from './priority-processing.mjs';
import { verifyRefocusControls } from './priority-refocus-contract.mjs';
import { tracePriorityFocus, summarizePriorityFocus, verifyPriorityFocus, verifyGalleryFocus } from './priority-focus.mjs';
import { installEntryMeasurements, verifyGuardedEntry, verifyScrollReadiness } from './priority-guarded-entry.mjs';
import { priorityExample } from './priority-page-checks.mjs';

function instrument(demo, { mode, views = false, entry = false, initialFocus }) {
    const boundary = mode === 'boundary' || mode === 'guarded';
    const runtime = window.cemPlaygroundRuntime;
    const hosts = [...demo.querySelectorAll('cem-select')];
    const [dense, peer] = hosts;
    const surface = demo.querySelector('cem-dialog');
    const modal = surface.querySelector('dialog');
    const owner = runtime.sliceEventBindings.get(dense)?.instance.deref();
    if (!owner || owner !== runtime.sliceEventBindings.get(surface)?.instance.deref()) throw Error('Different owners');
    const participants = { owner, surface, peer, dense };
    const state = () => runtime.instanceStates.get(owner);
    const revision = () => state().eventPayloads.priority?.revision ?? 0;
    const value = () => state().slices.priority;
    const lists = hosts.map(host => host.querySelector('[role=listbox]'));
    const rows = lists.map(list => [...list.querySelectorAll('[role=option]')]);
    const values = ['low', 'normal', 'high'];
    if (rows.some(group => group.map(n => n.textContent.trim().toLowerCase()).join() !== values.join()))
        throw Error('Unexpected Priority choices');
    const retained = () => rows.every((group, i) => group.every(n => hosts[i].contains(n)));
    const label = node => node?.closest('[role=option], button')?.textContent.trim().slice(0, 45);
    const route = node => hosts.indexOf(node?.closest('cem-select'));
    const selected = (node, attr) => node.getAttribute(attr) === 'true';
    const read = () => hosts.map((host, i) => ({
        live: host.value, index: host.selectedIndex, values: host.selectedValues,
        selected: values.filter((_, j) => selected(rows[i][j], 'aria-selected')),
        active: values.filter((_, j) => selected(rows[i][j], 'data-active')),
        descendant: values[rows[i].findIndex(n => n.id === lists[i].getAttribute('aria-activedescendant'))],
    }));
    let trace, hold, pending, flush, applying, session = 0;
    let latest = revision();
    let releaseView;
    const mark = (step, extra) => {
        if (!trace) return;
        const modalOpen = modal.matches(':modal');
        const sample = entry && modalOpen && (step === 'focusin' || step === 'frame' ||
            (step === 'keydown' && ['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(extra.key)));
        trace.push({ step, at: performance.now(), rev: revision(), value: value(), session,
            modal: modalOpen, focus: route(document.activeElement),
            focusedButton: label(document.activeElement), lists: read(), ...extra,
            ...(sample && { paint: window.ps01.paint() }),
            ...(entry && window.ps01.entryScroll?.(step, extra, modalOpen)) });
    };
    // Use the setter's real selection and silent slice update, omitting only
    // the redundant full render it would request for this retained-row patch.
    const setSlices = runtime.setInstanceSlices;
    runtime.setInstanceSlices = function (host, slices, options) {
        return setSlices.call(this, host, slices, applying === host ? { render: false } : options);
    };
    function project() {
        if (pending) return;
        pending = new Promise((resolve, reject) => {
            const run = source => {
                if (flush !== run) return;
                flush = undefined;
                try { apply(source); resolve(); } catch (error) { reject(error); }
                finally { pending = undefined; }
            };
            flush = run;
            setTimeout(() => run('timer'), 0);
        });
    }
    function reconcile(i) {
        const current = value(), index = values.indexOf(current), host = hosts[i];
        if (!retained() || index < 0) throw Error('Invalid retained pair');
        if (host.value !== current) {
            applying = host;
            try { host.value = current; } finally { applying = undefined; }
        }
        rows[i].forEach((node, j) => {
            for (const attr of ['aria-selected', 'data-active']) {
                if (selected(node, attr) !== (j === index)) node.setAttribute(attr, String(j === index));
            }
        });
        const id = rows[i][index].id;
        if (lists[i].getAttribute('aria-activedescendant') !== id)
            lists[i].setAttribute('aria-activedescendant', id);
    }
    function apply(source) {
        mark('task-start', { source });
        if (mode !== 'control') {
            reconcile(0);
            reconcile(1);
        }
        mark('task-end');
    }
    // Simulate rejection at publication for this known scalar and its static
    // option IDs only. Never patch the prototype, user input or other hosts.
    // The real adapter would need revision and ownership checks.
    if (mode === 'guarded') {
        const guard = (node, expected) => {
            const write = node.setAttribute;
            node.setAttribute = function (name, next) {
                const required = expected(name, values.indexOf(value()));
                if (required !== undefined && String(next) !== required) {
                    mark('stale-write', { route: route(node), name, next, required });
                    if (node === peer && name === 'value') window.ps01.rejectedValue?.();
                    return;
                }
                return write.call(this, name, next);
            };
        };
        hosts.forEach((host, i) => {
            guard(host, name => name === 'value' ? value() : undefined);
            guard(lists[i], (name, index) => name === 'aria-activedescendant' ? rows[i][index].id : undefined);
            rows[i].forEach((node, j) => guard(node, (name, index) =>
                name === 'aria-selected' || name === 'data-active' ? String(j === index) : undefined));
        });
    }
    // Capture has updated the owner revision just before it requests a render.
    // Schedule one minimal task for the pair ahead of the normal owner task.
    // The control posts the same timer for measurement only.
    const render = runtime.renderInstance;
    runtime.renderInstance = function (host, ...args) {
        if (host === owner && revision() !== latest) {
            latest = revision();
            mark('capture');
            project();
        }
        const result = render.call(this, host, ...args);
        const request = this.queuedRenders.get(host);
        const delay = hold && participants[hold] === host;
        if (request && (delay || hosts.includes(host))) {
            // An edit can already have queued its source render before
            // change bubbles. Use that earlier task if it wins the race.
            // Delay only the ordinary work, inside its settlement promise.
            const compiled = request.compiled, behavior = compiled.behavior;
            const probe = { ...compiled, behavior: { ...behavior, prepareRender(...params) {
                if (request.compiled === probe) request.compiled = compiled;
                if (hosts.includes(host)) flush?.(host === dense ? 'dense' : 'peer');
                const prepare = () => behavior?.prepareRender?.(...params);
                if (!delay || !hold) return prepare();
                const name = hold;
                hold = undefined;
                mark('hold', { name });
                return new Promise(resolve => {
                    if (views) releaseView = resolve;
                    else setTimeout(resolve, 100);
                }).then(() => {
                    mark('release', { name });
                    return prepare();
                });
            } } };
            request.compiled = probe;
        }
        return result;
    };
    const prepare = runtime.prepareSurfaceBody;
    runtime.prepareSurfaceBody = function (host, body, signal) {
        if (host !== surface || body !== modal) return prepare.call(this, host, body, signal);
        session++;
        mark('prepare');
        return Promise.resolve(prepare.call(this, host, body, signal)).then(async () => {
            mark('children-ready');
            if (mode === 'task') while (pending && !signal.aborted) await pending;
            mark('admission');
        });
    };
    const show = modal.showModal;
    modal.showModal = function (...args) {
        if (boundary) {
            mark('entry');
            reconcile(1);
        }
        // The disposable page owns these two retained controls. Use the
        // browser's dialog focusing steps only after native preparation.
        if (initialFocus && initialFocus !== 'current') {
            const target = initialFocus === 'listbox' ? lists[1] : modal.querySelector('button');
            if (!target || !modal.contains(target) || (initialFocus === 'done' && label(target) !== 'Done'))
                throw Error('Missing Priority focus target');
            if (!target.autofocus) target.autofocus = true;
            if (modal.querySelectorAll('[autofocus]').length !== 1) throw Error('Ambiguous initial focus');
        }
        mark('before-show');
        const id = session;
        requestAnimationFrame(() => {
            if (id === session) mark('frame');
        });
        return show.apply(this, args);
    };
    if (boundary) {
        // Closing beforetoggle follows cancelable close admission and still
        // precedes the browser exposing the page and restoring focus.
        modal.addEventListener('beforetoggle', event => {
            if (event.newState !== 'closed') return;
            mark('return');
            reconcile(0);
            mark('before-close');
        });
    } else surface.addEventListener('cem-before-close', () => mark('before-close'));
    for (const step of ['cem-open', 'cem-close']) surface.addEventListener(step, () => mark(step));
    for (const type of ['pointerdown', 'click', 'keydown', 'focusin', 'input', 'change']) {
        document.addEventListener(type, e => mark(type, { trusted: e.isTrusted, key: e.key, pointer: e.pointerType,
            route: route(e.target), label: label(e.target), childStatus: window.ps01.childStatus?.() }), true);
    }
    if (initialFocus) document.addEventListener('scroll', () => {
        if (trace) mark('page-scroll', { y: scrollY });
    }, { passive: true });
    window.ps01 = {
        get trace() { return trace; },
        start(delay) {
            if (!retained() || pending) throw Error('Unstable setup');
            hold = delay;
            trace = [];
            mark('start');
        },
        async settle() {
            if (pending) await pending;
            for (const node of [owner, surface, dense, peer]) await runtime.whenRenderSettled(node);
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        },
        work(op, detail) {
            trace?.push({ step: 'work', op, at: performance.now(), session, rev: revision(), ...detail });
        },
        pairTask: () => pending,
        held: () => Boolean(releaseView),
        release: () => releaseView(),
        mark, snapshot: () => ({ value: value(), lists: read() }),
        finish() {
            mark(views ? 'view-closed' : 'reopened');
            const result = { trace, retained: retained(), diagnostics: Object.values(participants)
                .flatMap(node => runtime.diagnosticsFor(node)) };
            trace = hold = undefined;
            return result;
        },
    };
}

const values = ['low', 'normal', 'high'];
const key = name => ({ low: 'Home', high: 'End' })[name];
const launcher = 'Larger priority choices';
const option = (list, name) => list.getByRole('option', { name: name[0].toUpperCase() + name.slice(1), exact: true });
const center = target => target.evaluate(node => {
    const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (!node.contains(document.elementFromPoint(x, y))) throw Error('Obscured calibration point');
    return [x, y];
});
const agrees = (list, value) => list.live === value && values[list.index] === value &&
    list.values.length === 1 && list.values[0] === value && list.selected.length === 1 && list.selected[0] === value;

function classify(row, pointer, mode) {
    const { first, second, reverse, again, trace, delay } = row;
    const failures = new Set();
    const check = (ok, reason) => { if (!ok) failures.add(reason); };
    const all = step => trace.filter(e => e.step === step);
    const ready = (e, route, value) => e?.value === value && agrees(e.lists[route], value);
    const show = all('before-show')[0], open = all('cem-open')[0];
    const frame = all('frame')[0], close = all('before-close')[0];
    const keys = all('keydown');
    const keyboard = pointer === 'keyboard';
    const edits = keyboard ? keys.filter(e => ['Home', 'End'].includes(e.key)) :
        all('click').filter(e => e.label !== launcher && e.label !== 'Done');
    const [a, b, c] = edits;
    const intended = (e, route, choice) => e?.trusted && e.route === route && e.modal === Boolean(route) &&
        (keyboard ? e.key === key(choice) : e.label?.toLowerCase() === choice);
    check(intended(a, 0, first) && intended(b, 1, second) && intended(c, 0, reverse), 'edit delivery');
    if (!keyboard) {
        const down = all('pointerdown');
        const path = [[0, first], [-1, launcher], [1, second], [-1, 'Done'], [0, reverse]];
        if (again) path.push([-1, launcher], [1, again]);
        for (const type of ['pointerdown', 'click']) {
            const events = all(type);
            check(path.every(([route, label], i) => {
                const e = events[i];
                return e?.trusted && e.route === route && e.label?.toLowerCase() === label.toLowerCase() &&
                    e.modal === (i === 2 || i === 3 || i === 6) && (type !== 'pointerdown' ||
                        e.pointer === (pointer === 'coarse' ? 'touch' : 'mouse'));
            }), type + ' delivery');
        }
        check(ready(down[2], 1, first), 'before chooser pointerdown');
        check(ready(down[4], 0, second), 'before reverse pointerdown');
        if (again) check(ready(down[6], 1, reverse), 'before reopened pointerdown');
    } else {
        check(keys.some(e => e.trusted && e.key === 'Enter' && e.label === launcher) &&
            keys.some(e => e.trusted && e.key === 'Escape' && e.modal), 'keyboard routing');
    }
    check(ready(show, 1, first) && ready(open, 1, first) && open.modal, 'opening');
    check(show?.lists[1].descendant === first && show.lists[1].active.join() === first, 'active on entry');
    check(ready(b, 1, first), 'before chooser edit');
    check(ready(close, 0, second), 'before return');
    check(ready(c, 0, second), 'before reverse edit');
    check(trace.some(e => e.step === 'focusin' && e.label === launcher && !e.modal &&
        e.at >= close?.at && e.at <= c?.at && ready(e, 0, second)), 'focus return');
    check(all('before-show').length === 2 && ready(all('before-show')[1], 1, reverse), 'reopen entry');
    if (again) {
        check(intended(edits[3], 1, again) && ready(edits[3], 1, reverse), 'immediate reopened edit');
        const next = all('cem-open')[1];
        check(next?.modal && ready(next, 1, reverse), 'immediate reopening');
    }
    for (const step of ['settled', 'reopened']) {
        const e = all(step)[0];
        check(e?.modal === (Boolean(again) || step === 'reopened') &&
            ready(e, 0, again ?? reverse) && ready(e, 1, again ?? reverse), step);
    }
    const changes = [[0, first], ...(second === first ? [] : [[1, second]]), [0, reverse]];
    if (again) changes.push([1, again]);
    const expected = changes
        .flatMap(([route, name]) => ['input', 'change'].map(type => [route, type, name]));
    const events = trace.filter(e => ['input', 'change'].includes(e.step)).map(e => [e.route, e.step, e.lists[e.route]?.live]);
    check(JSON.stringify(events) === JSON.stringify(expected), 'publications');
    check(row.retained && !row.diagnostics.length, 'identity or diagnostics');
    check(!delay || (all('hold')[0]?.name === delay && all('release')[0]?.name === delay), 'missing delay');
    // A second edit may precede the very first frame. Never count that as a
    // sample of the opening value, or use the frame from a later reopening.
    row.frame = !frame?.modal || frame.session !== show?.session ? 'closed' :
        trace.indexOf(frame) > trace.indexOf(b) ? 'after input' : ready(frame, 1, first) ? 'current' : 'stale';
    check(row.frame !== 'stale' && (row.pace === 'rapid' || row.frame === 'current'), 'opening frame');
    const incoming = keyboard ? b : all('pointerdown')[2];
    const task = all('task-start')[0];
    check(task && incoming, 'missing timing');
    row.beforeTask = !!(task && incoming && trace.indexOf(incoming) < trace.indexOf(task));
    if (mode === 'boundary' || mode === 'guarded') {
        const entries = all('entry'), returns = all('return');
        const turn = (before, after, unchanged) => before && after && before.rev === after.rev &&
            before.value === after.value && before.modal === after.modal &&
            JSON.stringify(before.lists[unchanged]) === JSON.stringify(after.lists[unchanged]);
        check(entries.length === 2 && entries.every((e, i) => !e.modal &&
            turn(e, all('before-show')[i], 0)), 'entry scope');
        check(returns.length === 1 && returns[0].modal && turn(returns[0], close, 1) &&
            trace.indexOf(close) < trace.indexOf(all('settled')[0]), 'return scope');
        check(all('cem-close').length === 1 && all('cem-open').length === 2, 'modal lifecycle');
        check(JSON.stringify(all('capture').map(e => e.value)) ===
            JSON.stringify(changes.map(([, name]) => name)), 'owner captures');
        const opening = all('focusin').find(e => e.modal);
        check(ready(opening, 1, first), 'initial modal focus');
        const restored = all('focusin').find(e => !e.modal && trace.indexOf(e) > trace.indexOf(close));
        check(ready(restored, 0, second), 'first outside focus');
    }
    row.failures = [...failures];
}

export async function verifyPriorityTask({ page, engine, width, pointer, revision, ps01, scalar, traceChooser,
    metadata, processing, traceFocus, traceEntry, settleNormal, entryScroll, initialFocus, entryEdit, consecutive, startAtEnd, refocus, settle, activate, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const keyboard = pointer === 'keyboard';
    const hit = ([x, y]) => pointer === 'coarse' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const press = name => page.keyboard.press(name);
    const drain = () => page.evaluate(() => window.ps01.settle());
    const report = { engine, version: page.context().browser().version(), width, pointer, revision, ps01, scalar,
        traceChooser, metadata, processing, refocus, traceFocus: traceFocus || undefined, traceEntry: traceEntry || undefined,
        settleNormal: settleNormal || undefined, entryScroll, initialFocus, entryEdit, consecutive: consecutive || undefined, rows: [] };
    await trigger.waitFor();
    await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await settle();
    await activate(trigger);
    const onDone = await done.evaluate(node => node === document.activeElement);
    const chooser = {};
    if (!keyboard) for (const name of values) chooser[name] = await center(option(list, name));
    const dismiss = await center(done);
    // Seed only the warm-up opening. No synthetic scroll during a scored row.
    if (startAtEnd) report.startOffset = await list.evaluate(node => {
        node.scrollTop = node.scrollHeight;
        return node.scrollTop;
    });
    await activate(done);
    if (ps01 === 'focus-contract') return verifyRefocusControls({ page, report, settle, save });
    if (ps01 === 'focus-page' || ps01 === 'focus-page-ready')
        return verifyGalleryFocus({ page, demo, original, dialog, done, onDone, activate, settle, report, save });
    if (ps01 === 'focus-return' || ps01 === 'focus-guarded') {
        await demo.evaluate(instrument, { mode: ps01 === 'focus-guarded' ? 'guarded' : 'control', views: true });
        await demo.evaluate(tracePriorityFocus);
        return verifyPriorityFocus({ page, original, trigger, dialog, list, done, activate, report, save });
    }
    if (ps01 === 'scalar-contract') {
        await demo.evaluate(instrument, { mode: 'guarded' });
        await demo.evaluate(installScalarProbe, scalar);
        return verifyScalarContract(demo, report, save);
    }
    const entry = ps01 === 'guarded-entry';
    if (ps01 === 'metadata-contract' || ps01 === 'processing-contract' || entry) {
        await demo.evaluate(instrument, { mode: 'guarded', views: true, entry, initialFocus });
        if (ps01 === 'processing-contract' || entry) await demo.evaluate(installSelectionOnlyProbe);
        await demo.evaluate(tracePriorityChildWork);
        await demo.evaluate(installScalarProbe, scalar);
        if (entry) await demo.evaluate(traceDensePriority, false);
        if (processing) await demo.evaluate(installProcessingProbe, processing);
        await demo.evaluate(traceChooserMutations);
        await demo.evaluate(installMetadataProbe, { mode: metadata, controls: ps01 === 'metadata-contract' });
        if (entry)
            return verifyGuardedEntry({ page, demo, original, dialog, done, onDone, activate, settle, report, save });
        if (ps01 === 'processing-contract')
            return verifySupersededValue({ page, original, trigger, list, dialog, report, save });
        await verifyMetadataContract({ demo, page, trigger, dialog, report, save });
        if (processing) for (const row of report.rows) verifyProcessingControl(row, processing);
        return;
    }
    const waitOpen = ps01 === 'keyboard-open';
    const denseOrder = ps01 === 'dense-order' || ps01 === 'dense-joined';
    const denseTrace = denseOrder || ps01 === 'dense-reopen';
    if (denseTrace) assert.ok(engine === 'chromium' && width === 320 && pointer === 'coarse');
    const traceReopen = denseTrace || ps01 === 'trace-reopen' || ps01 === 'selection-reopen';
    const selectionOnly = denseTrace || ps01 === 'selection-reopen' || ps01 === 'selection-only';
    const reopen = traceReopen || ps01 === 'guarded-reopen';
    const focusRepeat = ps01 === 'focus-rapid' || ps01 === 'focus-after-close';
    const mode = waitOpen ? 'task' : reopen || selectionOnly || focusRepeat ? 'guarded' : ps01;
    await demo.evaluate(instrument, { mode });
    if (traceFocus) await demo.evaluate(tracePriorityFocus);
    if (selectionOnly) await demo.evaluate(installSelectionOnlyProbe);
    if (selectionOnly || ps01 === 'trace-reopen') await demo.evaluate(tracePriorityChildWork);
    if (scalar) await demo.evaluate(installScalarProbe, scalar);
    if (denseTrace) await demo.evaluate(traceDensePriority, denseOrder);
    if (processing) await demo.evaluate(installProcessingProbe, processing);
    if (traceChooser) await demo.evaluate(traceChooserMutations);
    if (metadata) await demo.evaluate(installMetadataProbe, { mode: metadata });
    const points = {};
    if (!keyboard) for (const name of values) points[name] = await center(option(original, name));
    const launch = await center(trigger);
    const run = async (start, first, second, pace, delay, order) => {
        const reverse = order === 'return' ? first : second === 'high' ? 'low' : 'high';
        const row = { start, first, second, reverse, pace, delay, order };
        report.rows.push(row);
        try {
            await activate(option(original, start));
            await drain();
            const snapshot = () => page.evaluate(() => window.ps01.snapshot());
            const ready = state => state.value === start && state.lists.every(list => agrees(list, start));
            const initial = await snapshot();
            if (!ready(initial)) {
                // A failed previous burst may leave equal attributes and
                // divergent live values. Reset only between independent rows.
                row.setupDivergence = initial;
                for (const name of [...values.filter(v => v !== start), start]) {
                    await activate(option(original, name));
                    await drain();
                }
                assert.ok(ready(await snapshot()), 'Could not establish the next starting selection');
            }
            if (keyboard) await original.focus();
            if (order) await page.evaluate(value => window.ps01.armDense(value), order);
            await page.evaluate(delay => window.ps01.start(delay), delay);
            if (keyboard) {
                await press(key(first));
                await press('Tab');
                await press('Enter');
                // Separate diagnostic only. The normal synchronized sequence
                // waits before the edit but keeps immediate focus navigation.
                if (waitOpen) await expect(dialog).toBeVisible();
                if (onDone) await press('Shift+Tab');
            } else {
                await hit(points[first]);
                await hit(launch);
                if (order) {
                    await page.waitForFunction(() => window.ps01.denseHeld(), null, { timeout: 5000 });
                    if (order === 'early') await page.evaluate(() => window.ps01.consumeDense());
                }
            }
            if (pace !== 'rapid') await drain();
            if (keyboard) await press(key(second));
            else await hit(chooser[second]);
            if (pace !== 'rapid') await drain();
            if (keyboard) {
                await press('Escape');
                // Separate keyboard pacing control. No render is held and
                // no event or focus call is intercepted during this wait.
                if (ps01 === 'focus-after-close') await drain();
                await press('Shift+Tab');
                await press(key(reverse));
            } else {
                await hit(dismiss);
                await hit(points[reverse]);
            }
            if (reopen) {
                row.again = reverse === 'high' ? 'low' : 'high';
                if (keyboard) {
                    await press('Tab');
                    await press('Enter');
                    if (onDone) await press('Shift+Tab');
                    await press(key(row.again));
                } else {
                    await hit(launch);
                    await hit(chooser[row.again]);
                }
            }
            // Fail with the partial trace if a missing close strands the
            // controlled hold. Never insert this wait in the rapid probe.
            if (order && order !== 'early') await page.waitForFunction(() => !window.ps01.denseHeld(), null, { timeout: 5000 });
            await drain();
            await page.evaluate(() => window.ps01.mark('settled'));
            if (!reopen) {
                if (await dialog.isVisible()) await activate(done);
                await activate(trigger);
                await drain();
            }
            Object.assign(row, await page.evaluate(() => window.ps01.finish()));
            classify(row, pointer, mode);
            if (traceFocus) {
                row.focusReturn = summarizePriorityFocus(row);
                if (refocus === 'guard' && (!row.focusReturn.returned || row.focusReturn.moved ||
                    !row.focusReturn.tabFromLauncher || !row.focusReturn.reverseOnOriginal))
                    row.failures.push('focus route');
            }
            if (traceReopen) row.childWork = summarizeChildWork(row, pointer);
            if (selectionOnly) verifySelectionOnlyTrace(row);
            if (scalar) verifyScalarTrace(row, scalar);
            if (metadata) verifyMetadataTrace(row, metadata);
            if (processing) {
                verifyProcessingTrace(row, processing);
                checkReopeningTask(row);
            }
            if (denseTrace) {
                row.denseTransitions = summarizeDensePriority(row);
                if (row.denseTransitions.some(change => change.afterPair)) row.failures.push('dense rollback');
            }
            if (!reopen || await dialog.isVisible()) {
                await activate(done);
                await expect(trigger).toBeFocused();
            }
            console.log(start, first, second, pace, order ?? delay, row.frame, row.failures.join(', '));
        } catch (error) {
            row.partial = await page.evaluate(() => window.ps01.finish()).catch(() => null);
            throw error;
        } finally {
            await save('ps01', report);
        }
    };
    const paces = waitOpen ? ['after-open'] : reopen ? ['rapid'] : ['rapid', 'synchronized'];
    if (focusRepeat) {
        for (let i = 0; i < 24; i++) {
            const choice = i % 2 ? 'high' : 'low';
            await run('normal', choice, choice, 'rapid', null);
        }
    } else if (denseTrace) {
        for (let i = 0; i < 24; i++) {
            const order = ps01 === 'dense-joined' ? (i % 2 ? 'return' : 'joined') :
                denseOrder ? (i % 2 ? 'late' : 'early') : undefined;
            await run('high', 'normal', 'low', 'rapid', null, order);
        }
    } else for (const pace of paces) {
        for (const delay of [null, 'owner', 'surface', 'peer']) {
            for (const start of values) for (const first of values) for (const second of values) {
                if (first === start || (keyboard && (!key(first) || !key(second)))) continue;
                if (delay && (start !== 'low' || first !== 'high' || second !== 'low')) continue;
                await run(start, first, second, pace, delay);
            }
        }
    }
    assert.equal(report.rows.length, denseTrace || focusRepeat ? 24 : paces.length * (keyboard ? 11 : 21));
    const failures = report.rows.filter(r => r.failures.length);
    assert.equal(failures.length, 0, failures.length + ' failing PS-01 sequences of ' + report.rows.length);
}

// Separate from the timing run. Hold the author so the observable state
// survives screenshot and accessibility inspection. This is a stationary
// sample, never evidence of which pixels the first rapid frame painted.
export async function verifyPriorityViews({ page, engine, mode, scalar, traceChooser, metadata, processing, refocus, entryScroll, initialFocus, forced, output, save, settle }) {
    const { demo, original, trigger, dialog, list } = priorityExample(page);
    const name = mode + (forced ? '-forced' : '-light');
    await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await settle();
    if (mode === 'selection-only') {
        await demo.evaluate(instrument, { mode: 'guarded', views: true, entry: !!entryScroll, initialFocus });
        await demo.evaluate(installSelectionOnlyProbe);
        if (refocus) await demo.evaluate(tracePriorityFocus);
        await demo.evaluate(tracePriorityChildWork);
        if (scalar) await demo.evaluate(installScalarProbe, scalar);
        if (processing) await demo.evaluate(installProcessingProbe, processing);
        if (traceChooser) await demo.evaluate(traceChooserMutations);
        if (metadata) await demo.evaluate(installMetadataProbe, { mode: metadata });
        if (entryScroll) await installEntryMeasurements(demo, entryScroll);
        const report = await verifySelectionReadiness({ page, engine, name, output, save });
        if (initialFocus) await save(name, { ...report, initialFocus, processing });
        if (entryScroll) verifyScrollReadiness(report, entryScroll, initialFocus);
        if (processing) {
            verifyProcessingControl(report.edit, processing, ['low', 'high']);
            verifyProcessingControl(report.readiness, processing);
        }
        return;
    }
    await demo.evaluate(instrument, { mode, views: true });
    const first = await center(option(original, 'high')), launch = await center(trigger);
    await page.evaluate(() => window.ps01.start('owner'));
    await page.mouse.click(...first);
    await page.mouse.click(...launch);
    await expect(dialog).toBeVisible();
    const snapshot = await list.ariaSnapshot();
    const state = await page.evaluate(() => window.ps01.snapshot());
    const selected = mode === 'control' ? 'normal' : 'high';
    const report = { engine, mode, forced, snapshot, state };
    if (engine === 'chromium') {
        const client = await page.context().newCDPSession(page);
        const { nodes } = await client.send('Accessibility.getFullAXTree');
        report.options = nodes.filter(n => n.role.value === 'option' && !n.ignored).map(n => ({
            name: n.name.value, selected: n.properties.find(p => p.name === 'selected')?.value.value,
        }));
        await client.detach();
    }
    await dialog.screenshot({ path: resolve(output, name + '.png') });
    await page.evaluate(() => window.ps01.release());
    await page.evaluate(() => window.ps01.settle());
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    report.trace = await page.evaluate(() => window.ps01.finish().trace);
    await save(name, report);
    assert.equal(state.value, 'high');
    assert.ok(agrees(state.lists[1], selected));
    assert.match(snapshot, new RegExp('option "' + selected + '" \\[selected\\]', 'i'));
    if (report.options) assert.deepEqual(report.options.filter(o => o.selected).map(o => o.name.toLowerCase()), [selected]);
}
