// Observation points in Playwright responses only. Deferred entry is a
// separate opt-in extension of the empty-menu handoff.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { menuModule } from './slider-menu-handoff.mjs';
import { deferredMenu } from './slider-menu-deferred.mjs';

export async function sharedEntryResponses() {
    return entryResponses(undefined, false, true);
}

// Preserve the native timer, toggle listener and request writes. Tag each
// scheduled callback so a previous close can be identified after reopening.
export async function rapidEntryResponses() {
    const responses = await sharedEntryResponses();
    const binding = responses.get('/packages/cem-elements/dist/lib/native-popup-binding.js');
    for (const [anchor, replacement] of [
        ['this.enter = true;', "window.traceMenuEntry('before-click-request', panel, trigger, this.enter); this.enter = true;"],
        ['this.enter = enter;', `window.traceMenuEntry('before-request', this.panel, this.trigger, this.enter);
        this.enter = enter;
        window.traceMenuEntry('after-request', this.panel, this.trigger, this.enter);`],
        ['const timer = view.setTimeout(() => { this.timers.delete(timer);',
            `const ticket = window.traceMenuEntry('scheduled', panel, trigger, this.enter);
            const timer = view.setTimeout(() => {
                window.traceMenuEntry('timer', panel, trigger, this.enter, ticket);
                this.timers.delete(timer);`],
    ]) {
        assert.equal(binding.body.split(anchor).length, 2, anchor);
        binding.body = binding.body.replace(anchor, replacement);
    }
    return responses;
}

export async function entryResponses(candidate, defer = false, shared = false) {
    const responses = new Map();
    const noteActivation = defer ? 'this.fixtureKeyActivation = event.isTrusted && event.detail === 0; ' : '';
    const clearActivation = defer ? '\n            this.fixtureKeyActivation = false;' : '';
    const pending = ['!!state.pendingEntry', candidate && 'handoffs.has(host)', defer && 'deferredEntries.has(host)']
        .filter(Boolean).join(' || ');
    const resolveEntry = defer ? '\n        resolveMenuEntry(host, box, candidates[0]);' : '';
    async function instrument(file, probes) {
        const path = '/packages/cem-elements/dist/lib/' + file + '.js';
        let body = candidate && path === menuModule ? candidate.body :
            await readFile(new URL('../..' + path, import.meta.url), 'utf8');
        for (const [anchor, probe] of probes) {
            assert.equal(body.split(anchor).length, 2, 'Expected one entry trace anchor: ' + anchor);
            body = body.replace(anchor, probe);
        }
        if (defer && path === menuModule) body += deferredMenu;
        responses.set(path, { contentType: 'text/javascript', body });
    }
    await instrument('native-popup-binding', [
        ...(defer ? [
            ['options.closing();', 'this.fixtureKeyActivation = false;\n                options.closing();'],
        ] : []),
        ['this.enter = true;', `{ this.enter = true; ${noteActivation}window.traceMenuEntry('requested', panel, trigger, this.enter); }`],
        ['if (open && this.enter) {', `if (open && this.enter) {
            window.traceMenuEntry('consuming', this.panel, this.trigger, this.enter);`],
        ['this.options.entered();\n        }\n    }\n    disconnect()', `this.options.entered();${clearActivation}
            window.traceMenuEntry('consumed', this.panel, this.trigger, this.enter);
        }
    }
    disconnect()`],
    ]);
    await instrument('composite-menu-capability', [
        ...(defer ? [
            ['if (state.syncing)', 'if (!box) resolveMenuEntry(host, box);\n    if (state.syncing)'],
            ['disconnected(host) {', "disconnected(host) {\n        deferredEntries.get(host)?.finish('cancelled');"],
        ] : []),
        ['menus.add(host);', `menus.add(host);
        window.traceMenuEntry('registered', host.closest('[part~=popup]'), host);`],
        ...(shared ? [
            // Only trace the built policy. A successful move uses the same
            // cleanup as cancellation, so distinguish the two call sites.
            ['if (!menu)\n            return;', `window.traceMenuEntry('lookup', panel, menu);
        if (!menu) return;`],
            ["origin.addEventListener('blur', cancel);", `origin.addEventListener('blur', cancel);
    window.traceMenuEntry('deferred', panel, origin, true);`],
            ["const cancel = () => {\n        origin.removeEventListener", `const cancel = (delivery) => {
        if (delivery !== true) window.traceMenuEntry('cancelled', panel, origin, false);
        origin.removeEventListener`],
            ['cancel();\n    target.focus();', `window.traceMenuEntry('delivering', panel, target, false);
    cancel(true);
    target.focus();`],
        ] : [
            ['if (!menu)\n        return;', `window.traceMenuEntry('lookup', panel, menu);
    if (!menu)
        return;${defer ? '\n    deferMenuEntry(menu, panel, last);' : ''}`],
        ]),
        ['enterWhenReady(host);', `enterWhenReady(host);
        window.traceMenuEntry('synchronized', host.closest('[part~=popup]'), candidates[0],
            ${pending});${resolveEntry}`],
    ]);
    await instrument('surface-references', [
        ['if (focusable(target) && surface.contains(target))', `window.traceMenuEntry('resolved', surface, target);
    if (focusable(target) && surface.contains(target))`],
    ]);
    return responses;
}

// Re-read saved DOM traces without inferring internal runtime calls from
// event ordering. Only new instrumented loads can supply the request path.
export function reviewMissingEntry(events, instrumented, check) {
    const enter = events[0], escape = events.at(-1);
    const elapsed = e => e && +(e.at - enter.at).toFixed(1);
    const open = events.find(e => e.type === 'beforetoggle' && e.state === 'open');
    const box = events.find(e => e.added?.includes(e.box));
    const fallback = events.find(e => e.type === 'tabindex' && e.tabindex === '-1');
    const toggle = events.find(e => e.type === 'toggle' && e.state === 'open');
    const first = events.find(e => e.added?.includes(e.first));
    const removal = events.find(e => e.type === 'tabindex' && e.old === '-1' && e.tabindex === null);
    check(enter.host && open?.at <= box?.at && box?.at <= fallback?.at && fallback?.at <= first?.at &&
        first?.at <= removal?.at && removal.box === escape.box && first.first === escape.first,
        'missing container or button creation evidence');
    const timeline = { open: elapsed(open), container: elapsed(box), fallback: elapsed(fallback),
        toggle: elapsed(toggle), button: elapsed(first), removal: elapsed(removal), escape: elapsed(escape) };
    if (!instrumented) return timeline;

    const stages = ['requested', 'consuming', 'lookup', 'resolved', 'consumed'];
    const calls = events.filter(e => stages.includes(e.type));
    const [requested, consuming, lookup, resolved, consumed] = calls;
    check(calls.map(e => e.type).join() === stages.join() && requested.pending && requested.node === enter.trigger &&
        consuming.open && consuming.pending && lookup.node === enter.host && resolved.node === null &&
        consumed.pending === false && !consumed.box && consumed.at <= box?.at, 'unexpected popup entry sequence');
    const syncs = events.filter(e => e.type === 'synchronized');
    const eligible = syncs.find(e => e.node === escape.first);
    check(syncs.some(e => e.box && !e.first && e.tabindex === '-1') && eligible?.open &&
        syncs.every(e => e.pending === false), 'unexpected pending entry at container or item arrival');
    return { ...timeline, requested: elapsed(requested), consuming: elapsed(consuming), lookup: elapsed(lookup),
        resolved: elapsed(resolved), target: resolved?.node, consumed: elapsed(consumed), eligible: elapsed(eligible) };
}
