// Pair fresh Chromium loads by keyboard sequence and input profile. Keep
// early skips, focus before Escape, and the result of closing independent.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { reviewMissingEntry } from './slider-menu-entry-trace.mjs';
import { reviewDeferredEntry } from './slider-menu-deferred.mjs';

const [plain, guarded, option] = process.argv.slice(2);
assert.ok(!option || option === '--entry');
const reviewEntry = option === '--entry';
const expected = ['Tab', 'Tab', 'Shift+Tab', 'Enter', 'Escape', 'Tab', 'Enter', 'Escape', 'Tab', 'Shift+Tab'];
const results = [];

// An empty panel can receive its menu container after opening. Only a
// disappearance or a different identity after insertion indicates churn.
function retained(events, key) {
    const first = events.findIndex(e => e[key] !== null);
    return first < 0 || events.slice(first).every(e => e[key] === events[first][key]);
}

// The standalone policy uses the same request for both empty states.
// Identify its origin at resolution, since a box can appear after Enter.
function reviewStandalone(events, closing, check) {
    const escape = events.at(-1);
    const all = events.concat(closing.slice(1));
    const stages = ['requested', 'consuming', 'lookup', 'resolved', 'consumed'];
    const calls = events.filter(e => stages.includes(e.type));
    const resolved = calls.find(e => e.type === 'resolved');
    const requests = all.filter(e => e.type === 'deferred');
    const outcomes = all.filter(e => e.type === 'cancelled' || e.type === 'delivering');
    const moves = all.filter(e => e.type === 'focusin' && e.target === e.first);
    const [request] = requests, [outcome] = outcomes, [move] = moves;
    // A button may already exist on reopening. Escape can beat the native
    // binding's sync even after the attachment check. Held misses still fail.
    if (calls.length === 1 && calls[0].type === 'requested') {
        check(calls[0].node === escape.trigger && escape.active === escape.trigger &&
            !requests.length && !outcomes.length && !moves.length &&
            !closing.some(e => stages.includes(e.type)), 'late entry after early Escape');
        return 'closed-before-consumption';
    }
    check(calls.map(e => e.type).join() === stages.join() && calls[2].node === escape.host,
        'missing or repeated standalone entry');
    if (!request) {
        check(!outcomes.length && resolved?.first && resolved.node === resolved.first &&
            moves.length === 1 && move.related === escape.trigger && move.target === resolved.node &&
            escape.active === move.target && move.label === 'Light', 'expected direct entry to Light');
        return 'direct';
    }
    const origin = request.box ?? request.trigger;
    check(requests.length === 1 && request.open && request.pending && !request.first &&
        request.node === origin && request.active === origin && resolved?.node === request.box &&
        (!request.box || request.tabindex === '-1'), 'wrong standalone entry origin');
    check(outcomes.length === 1 && outcome.at >= request.at && !outcome.pending &&
        outcome.host === request.host && outcome.panel === request.panel && outcome.node &&
        outcome.active === origin, 'missing or invalid standalone outcome');
    const from = request.box ? 'container' : 'trigger';
    if (outcome?.type === 'cancelled') {
        check(!moves.length && !escape.count && escape.active === origin && outcome.node === origin &&
            closing.includes(outcome), 'expected cancellation on early Escape');
        return from + '-cancelled';
    }
    check(moves.length === 1 && outcome?.open && outcome.node === outcome.first && outcome.at <= move.at &&
        move.stack.includes('deliverStandalone') && move.related === origin && move.target === outcome.node &&
        move.label === 'Light' && move.connected && move.open && move.tabindex === '-1' &&
        events.some(e => e.type === 'tabindex' && e.target === move.box && e.old === '-1' &&
            e.tabindex === null && e.at >= move.at && e.active === move.target) &&
        escape.active === move.target, 'expected one transfer to Light before removing tabindex');
    return from + '-delivered';
}

function review(row) {
    const { focus, trace, id } = row;
    const failures = [...row.errors];
    const check = (ok, reason) => { if (!ok) failures.push(reason); };
    const mark = type => trace.events.find(e => e.type === type);
    const keys = focus.filter(e => e.type === 'keydown' && e.key !== 'Shift');
    const sequence = keys.map(e => (e.shift ? 'Shift+' : '') + e.key);
    const tab = trace.events.filter(e => e.type === 'keydown' && e.key === 'Tab')[1];
    const ready = mark('ready');
    let earlySkip = null;
    if (mark('entry').active === 'field') {
        if (!tab.button) earlySkip = 'absent';
        else if (tab.inert) earlySkip = 'inert';
    }
    // A fresh load can finish rendering before the second Tab. Validate
    // this shorter sequence independently, including readiness at keydown.
    const direct = row.sharedEntry && mark('entry').active === 'trigger';
    if (direct) {
        check(tab.target === 'index' && tab.bound && tab.hit && !tab.inert && tab.glyph?.visible &&
            ready.active === 'trigger' && ready.bound && ready.hit && !ready.inert && ready.glyph?.visible,
            'Tab reached an unready trigger or lost focus after dismissal');
    } else {
        check(earlySkip && tab.target === 'index', 'expected Tab from Playground to the field before readiness');
        check(ready.active === 'field' && ready.bound && ready.hit && !ready.inert && ready.glyph?.visible,
            'lost field focus or trigger unavailable at readiness');
        check(trace.events.slice(trace.events.indexOf(mark('entry')), trace.events.indexOf(ready)).every(e =>
            e.type === 'dom' || e.active === 'field'), 'focus left field during startup');
    }
    check(trace.events.filter(e => e.type === 'admission').length === Number(row.guarded), 'wrong admission count');
    check(trace.density === 'super-compact' && trace.zone === '0px' && trace.minHeight === '0px', 'sizing changed');
    check(mark('forward')?.active === 'field' && mark('reverse')?.active === 'trigger', 'final Tab sequence failed');
    check(focus.filter(e => e.type === 'click').length === 2 && focus.every(e => e.trusted !== false),
        'unexpected clicks or untrusted events');
    assert.deepEqual(sequence, direct ? expected.filter((_, i) => i !== 2) : expected, id);
    const phases = [direct ? 'entry' : 'recover', 'settled'].map((phase, i) => {
        const offset = (direct ? 2 : 3) + 3 * i;
        const enter = keys[offset], escape = keys[offset + 1];
        const start = focus.indexOf(enter), end = focus.indexOf(escape);
        const untilEscape = focus.slice(start, end + 1);
        const closing = focus.slice(end, focus.indexOf(keys[offset + 2]));
        const click = untilEscape.find(e => e.type === 'click');
        const opening = untilEscape.find(e => e.type === 'beforetoggle' && e.state === 'open');
        const close = closing.find(e => e.type === 'beforetoggle' && e.state === 'closed');
        const escapeUp = closing.find(e => e.type === 'keyup' && e.key === 'Escape');
        const returned = mark(phase + '-escape');
        check(mark(phase)?.active === 'trigger' && mark(phase).hit && enter.target === enter.trigger &&
            click?.target === enter.trigger && opening?.source === enter.trigger && opening.target === enter.panel &&
            mark(phase + '-menu')?.open, phase + ' activation failed');
        check(escape.open && close?.target === enter.panel && escapeUp?.open === false && returned?.open === false,
            phase + ' dismissal failed');
        check(returned?.active === 'trigger' && returned?.focusVisible, phase + ' missing return focus');
        const fallback = untilEscape.find(e => e.type === 'focusin' && e.target === e.box);
        const blur = untilEscape.find(e => e.type === 'blur' && e.target === fallback?.target);
        const removal = untilEscape.find(e => e.type === 'tabindex' && e.target === fallback?.target &&
            e.old === '-1' && e.tabindex === null);
        const stable = ['trigger', 'panel', 'host', 'box'].every(key => retained(untilEscape, key));
        const arrived = untilEscape.find(e => e.added?.includes(e.first));
        const lostOnRemoval = Boolean(fallback?.tabindex === '-1' && fallback.count === 0 && blur &&
            arrived && arrived.at >= fallback.at && arrived.at <= blur?.at && arrived.active === fallback.target &&
            blur.connected && blur.open && blur.related === null && blur.tabindex === null && blur.active === blur.body &&
            blur.stack.includes('composite-menu-capability.js') && blur.stack.includes('synchronize') &&
            blur.stack.includes('setAttribute') &&
            removal && removal.at >= blur.at && stable && escape.active === escape.body);
        const escapeFocus = escape.active === escape.body ? 'body' : escape.active === escape.trigger ? 'trigger' :
            escape.active === escape.box ? 'menu' : escape.label;
        check(stable, phase + ' popup identity changed');
        check(escapeFocus !== 'body', phase + ' focus lost before Escape');
        const waited = phase === row.deferredEscape;
        if (waited) check(mark(phase + '-item')?.open && escape.count > 0, phase + ' missing button at Escape');
        if (row.standaloneLinks) {
            const processed = mark(phase + '-processed');
            const consumed = untilEscape.find(e => e.type === 'consumed');
            if (waited && row.afterConsumption) {
                check(processed?.open && consumed?.at <= processed.at && mark(phase + '-item')?.at <= processed.at &&
                    processed.at <= escape.at, phase + ' missing consumption control');
            } else check(!processed, phase + ' unexpected consumption wait');
            const nextEnter = focus.findIndex((e, index) => index > end && e.type === 'keydown' && e.key === 'Enter');
            const tail = focus.slice(end, nextEnter < 0 ? undefined : nextEnter);
            check(!tail.some(e => e.type === 'delivering' || (e.type === 'focusin' && e.target === e.first)),
                phase + ' late standalone transfer');
        }
        let transferred = false;
        if (row.handoff) {
            const moves = untilEscape.filter(e => e.type === 'focusin' && e.stack.includes('transferEmptyMenu'));
            const [move] = moves;
            if (moves.length || (fallback && escape.count)) {
                transferred = Boolean(moves.length === 1 && stable && fallback?.count === 0 && fallback.tabindex === '-1' &&
                    blur?.related === move.target && blur.tabindex === '-1' && move.related === fallback.target &&
                    move.open && move.connected && move.tabindex === '-1' && move.target === move.first &&
                    move.label === 'Light' && removal && removal.at >= move.at && removal.active === move.target &&
                    escape.active === move.target);
                check(transferred, phase + ' missing or invalid fallback handoff');
            }
            check(!closing.some(e => e.type === 'focusin' && e.stack.includes('transferEmptyMenu')),
                phase + ' late transfer after dismissal');
        }
        const stayedOnTrigger = untilEscape.every(e => e.active === e.trigger);
        const deferred = row.deferEntry && reviewDeferredEntry(untilEscape, closing, check);
        const standalone = row.standaloneLinks && reviewStandalone(untilEscape, closing, check);
        if ((row.deferEntry || row.standaloneLinks) && waited) check(escapeFocus === 'Light', 'held opening missed Light');
        let missingEntry;
        if (reviewEntry && standalone !== 'closed-before-consumption' && waited && stayedOnTrigger && !enter.box && escape.count) {
            missingEntry = reviewMissingEntry(untilEscape, instrumented, check);
            if (instrumented) {
                const registration = focus.find(e => e.type === 'registered' && e.node === enter.host);
                check(registration?.at < enter.at, 'menu not registered at Enter');
                if (registration) missingEntry.registered = +(registration.at - enter.at).toFixed(1);
            }
            failures.push(phase + ' focus stayed on trigger after item arrival');
        }
        return {
            ...(row.standaloneLinks && { standalone }),
            ...(row.deferEntry && { deferred }),
            ...(missingEntry && { missingEntry }),
            ...(row.handoff && { transferred }),
            phase, waited, buttonsAtEnter: enter.count, buttonsAtEscape: escape.count, stable, escapeFocus,
            stayedOnTrigger,
            boxAtEnter: enter.box, boxAtEscape: escape.box, panel: enter.panel, trigger: enter.trigger,
            afterEscape: returned?.active, fallback: fallback && { at: fallback.at, tabindex: fallback.tabindex,
                buttons: fallback.count, popupEntry: fallback.stack.includes('popup-capability.js') },
            blur: blur && { at: blur.at, connected: blur.connected, open: blur.open, related: blur.related,
                tabindex: blur.tabindex, buttons: blur.count, first: blur.first,
                compositeSync: blur.stack.includes('synchronize') && blur.stack.includes('composite-menu-capability.js') },
            arrival: arrived?.at, removal: removal?.at, escape: escape.at, close: close?.at, lostOnRemoval,
        };
    });
    return { id, guarded: row.guarded, earlySkip, size: [ready.button.width, ready.button.height], phases, failures };
}

let timing, version, waitForItem, handoff, instrumented, deferEntry, standaloneLinks, afterConsumption, sharedEntry;
for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= 8; i++) {
    const id = 'early-' + pointer + '-' + i;
    for (const directory of [plain, guarded]) {
        const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        assert.equal(row.id, id);
        assert.equal(row.pointer, pointer);
        assert.ok(row.matched && !row.held.length);
        assert.equal(row.guarded, directory === guarded);
        handoff ??= Boolean(row.handoff);
        assert.equal(Boolean(row.handoff), handoff, id);
        if (handoff) assert.equal(row.replacements, 1, id);
        instrumented ??= Boolean(row.entryModules);
        assert.equal(Boolean(row.entryModules), instrumented, id);
        deferEntry ??= Boolean(row.deferEntry);
        assert.equal(Boolean(row.deferEntry), deferEntry, id);
        if (deferEntry) assert.ok(handoff && instrumented, id);
        standaloneLinks ??= Boolean(row.standaloneLinks);
        assert.equal(Boolean(row.standaloneLinks), standaloneLinks, id);
        afterConsumption ??= Boolean(row.afterConsumption);
        assert.equal(Boolean(row.afterConsumption), afterConsumption, id);
        sharedEntry ??= Boolean(row.sharedEntry);
        assert.equal(Boolean(row.sharedEntry), sharedEntry, id);
        if (afterConsumption || sharedEntry) assert.ok(standaloneLinks, id);
        if (standaloneLinks) {
            assert.ok(!handoff && instrumented && reviewEntry && row.frameReady, id);
            assert.deepEqual(row.entryModules.sort(), ['composite-menu-capability', 'native-popup-binding',
                ...(sharedEntry ? [] : ['popup-capability']), 'surface-references'].map(file => '/packages/cem-elements/dist/lib/' + file + '.js'), id);
        }
        if (instrumented) {
            if (!standaloneLinks) assert.equal(new Set(row.entryModules).size, 3, id);
            assert.ok(row.focus.some(e => e.type === 'registered' && e.node === e.host), id);
        }
        if (reviewEntry) assert.ok(row.deferredEscape, 'Entry review requires an opening held through item arrival');
        timing ??= Boolean(row.frameReady);
        waitForItem ??= Boolean(row.deferredEscape);
        assert.equal(row.deferredEscape ?? null, waitForItem ? (i % 2 ? 'recover' : 'settled') : null, id);
        version ??= row.version;
        assert.equal(Boolean(row.frameReady), timing, id);
        assert.equal(row.version, version);
        results.push(review(row));
    }
}
console.log(JSON.stringify({ version, frameReady: timing, waitForItem, ...(handoff && { handoff }),
    ...(standaloneLinks && { standaloneLinks, afterConsumption }),
    ...(sharedEntry && { sharedEntry }),
    ...(deferEntry && { deferEntry }),
    ...(reviewEntry && { instrumented }), results }, null, 2));
const failed = results.filter(r => r.failures.length);
for (const arm of [false, true]) {
    const rows = results.filter(row => row.guarded === arm);
    const phases = rows.flatMap(row => row.phases);
    const transfers = phases.filter(p => p.transferred).length;
    const delivered = phases.filter(p => p.deferred === 'delivered').length;
    if (standaloneLinks) {
        for (const waited of [true, false]) {
            const counts = {};
            for (const p of phases) if (p.waited === waited) counts[p.standalone] = (counts[p.standalone] ?? 0) + 1;
            console.error(arm ? 'guarded' : 'plain', waited ? 'held' : 'immediate', counts);
        }
    }
    if (deferEntry && waitForItem && !delivered) {
        console.error('No deferred entry exercised in this arm');
        process.exitCode = 1;
    }
    if (handoff && waitForItem && !transfers) {
        console.error('No fallback handoff exercised in this arm');
        process.exitCode = 1;
    }
    console.error(arm ? 'guarded' : 'plain', {
        ...(deferEntry && { delivered, cancelled: phases.filter(p => p.deferred === 'cancelled').length }),
        ...(reviewEntry && { missingEntry: phases.filter(p => p.missingEntry).length }),
        ...(handoff && { transfers }),
        absentSkips: rows.filter(r => r.earlySkip === 'absent').length,
        inertSkips: rows.filter(r => r.earlySkip === 'inert').length,
        ...(sharedEntry && { directTabs: rows.filter(r => r.phases[0].phase === 'entry').length }),
        lostOnRemoval: phases.filter(p => p.lostOnRemoval).length,
        triggerAtDeferredEscape: phases.filter(p => p.waited && p.escapeFocus === 'trigger').length,
    });
}
console.error(failed.length, 'of', results.length, 'loads with findings');
if (failed.length) process.exitCode = 1;
