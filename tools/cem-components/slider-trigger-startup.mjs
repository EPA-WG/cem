// Chromium startup only. The opt-in guard runs in the browser fixture.
// Neither mode intercepts input, replays keys or changes runtime scheduling.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { declareOuterIcon, observeStartup, reduceSliderMatrix, startupProbes } from './slider-startup-probes.mjs';
import { chromium } from 'playwright';
import { handoffResponse, menuModule } from './slider-menu-handoff.mjs';
import { entryResponses, rapidEntryResponses, sharedEntryResponses } from './slider-menu-entry-trace.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
const url = 'http://127.0.0.1/packages/cem-components/playgrounds/cem-slider-gallery.html';
const index = 'cem-gallery-page > header [part=index] a';
const trigger = 'cem-gallery-page > header cem-theme-switch [part=trigger] button';
const field = 'cem-gallery-page > [part=content] a[href="./cem-field-gallery.html"]';
const gates = { switch: 'cem-theme-switch.xhtml', icon: 'cem-icon.xhtml', dropdown: 'cem-dropdown.xhtml' };
const guarded = process.argv.includes('--guard');
const reopenUp = process.argv.includes('--reopen-up');
const rapid = reopenUp || process.argv.includes('--rapid-keys');
const compareIcon = process.argv.includes('--compare-icon');
const indexAttached = process.argv.includes('--index-attached');
const compare = compareIcon || process.argv.includes('--compare-sliders');
const timing = compare || process.argv.includes('--startup-timing');
const standaloneLinks = timing || rapid || process.argv.includes('--standalone-links');
const afterConsumption = process.argv.includes('--after-consumption');
const matched = standaloneLinks || process.argv.includes('--match-focus');
const frameReady = standaloneLinks || process.argv.includes('--frame-ready');
const waitForItem = standaloneLinks || process.argv.includes('--escape-after-item');
const handoff = process.argv.includes('--handoff');
const traceEntry = standaloneLinks || process.argv.includes('--trace-entry');
const deferEntry = process.argv.includes('--defer-entry');

// A separate timeline on the same performance clock. Capture the synchronous
// blur stack before mutation delivery, without wrapping DOM or focus methods.
function observeFocus({ trigger, traceEntry, rapid, reopenUp }) {
    const events = [];
    const ids = new WeakMap();
    let next = 0;
    function id(node) {
        if (!node) return null;
        if (!ids.has(node)) ids.set(node, ++next);
        return ids.get(node);
    }
    const popup = 'cem-gallery-page > header cem-theme-switch [part=popup]';
    function record(type, target, detail) {
        const panel = document.querySelector(popup);
        const box = panel?.querySelector('[part~=composite]');
        const buttons = panel?.querySelectorAll('button');
        events.push({ at: performance.now(), type, target: id(target), tag: target.localName,
            label: target.getAttribute('aria-label'), connected: target.isConnected,
            active: id(document.activeElement), body: id(document.body), trigger: id(document.querySelector(trigger)),
            panel: id(panel), open: !!panel?.matches(':popover-open'), host: id(panel?.querySelector('cem-menu')),
            box: id(box), tabindex: box?.getAttribute('tabindex'), first: id(buttons?.[0]), count: buttons?.length,
            ...(rapid && { second: id(buttons?.[1]) }),
            ...(reopenUp && { last: id(buttons?.[buttons.length - 1]) }),
            ...detail });
    }
    if (traceEntry) window.traceMenuEntry = (type, panel, node, pending, ticket) => {
        if (!panel?.matches(popup)) return;
        record(type, panel, { node: id(node), pending, ...(ticket !== undefined && { ticket }) });
        return events.length - 1;
    };
    for (const type of ['keydown', 'keyup', 'click', 'focusin', 'focusout', 'blur', 'beforetoggle', 'toggle']) {
        document.addEventListener(type, e => {
            if (!(e.target instanceof Element)) return;
            record(type, e.target, { key: e.key, shift: e.shiftKey, trusted: e.isTrusted,
                related: id(e.relatedTarget), state: e.newState, source: id(e.source),
                stack: type === 'blur' || type === 'focusin' ? new Error().stack : undefined });
            // Read the final cancellation state at serialization, after propagation.
            if (rapid && type === 'keydown') Object.defineProperty(events.at(-1), 'prevented',
                { enumerable: true, get: () => e.defaultPrevented });
        }, true);
    }
    const observer = new MutationObserver(records => {
        for (const r of records) {
            if (!(r.target instanceof Element) || !r.target.closest('header cem-theme-switch')) continue;
            if (r.type === 'attributes') {
                if (r.target.matches('[part~=composite]')) record('tabindex', r.target, { old: r.oldValue });
            } else if (r.target.closest('[part=popup]') || r.target.matches('cem-dropdown')) {
                const elements = list => [...list].filter(n => n.nodeType === 1).map(id);
                const added = elements(r.addedNodes), removed = elements(r.removedNodes);
                if (added.length || removed.length) record('children', r.target, { added, removed });
            }
        }
    });
    observer.observe(document, { childList: true, subtree: true, attributeFilter: ['tabindex'], attributeOldValue: true });
    window.popupFocus = events;
}

function install({ index, trigger, field, guarded, matched, compareIcon }) {
    performance.setResourceTimingBufferSize(4096);
    const events = [];
    const select = selector => document.querySelector(selector);
    const name = node => node.matches(trigger) ? 'trigger' : node.matches(index) ? 'index'
        : node.matches(field) ? 'field' : node.getAttribute('aria-label') || node.localName;
    const nodes = () => {
        const header = select('cem-gallery-page > header');
        const host = header?.querySelector('cem-theme-switch');
        return { header, label: header?.querySelector('[part=theme-label]'), index: select(index),
            ...(compareIcon && { indexGlyph: header?.querySelector('[part=index] a [part~=glyph]') }),
            host, child: host?.querySelector('[part=trigger]'), button: select(trigger),
            glyph: host?.querySelector('[part=trigger] [part~=glyph]'), popup: host?.querySelector('[part=popup]'),
            field: select(field), reset: select('cem-demo-element[legend="Native form and reset"] [slot=demo] button') };
    };
    // Keep layout measurable while withholding just this button. Do not
    // claim an existing inert state, move focus or touch its native binding.
    let pending;
    if (guarded) {
        const css = new CSSStyleSheet();
        css.replaceSync(trigger + '[inert] { opacity: 0; }');
        document.adoptedStyleSheets.push(css);
    }
    const bound = (button, popup) => !!popup && popup.popover === 'auto' &&
        button?.popoverTargetElement === popup && button.popoverTargetAction === 'toggle' &&
        button.getAttribute('aria-controls') === popup.id;
    // Mutation callbacks record insertion separately from pre-paint layout.
    // Avoid forcing a layout for every mutation or replacing any native methods.
    let previous = {};
    const observer = new MutationObserver(() => {
        const current = nodes();
        if (guarded && current.button && current.button !== previous.button &&
            !current.button.inert && current.button !== document.activeElement) {
            pending = current.button;
            pending.inert = true;
        }
        const changes = Object.keys(current).filter(key => (current[key] ?? null) !== (previous[key] ?? null));
        if (changes.length) events.push({ at: performance.now(), type: 'dom',
            changes: Object.fromEntries(changes.map(key => [key, Boolean(current[key])])) });
        previous = current;
    });
    observer.observe(document, { childList: true, subtree: true });
    const rect = node => {
        if (!node) return null;
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, width, height, visible: width > 0 && height > 0 &&
            node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
            x < innerWidth && y < innerHeight && x + width > 0 && y + height > 0 };
    };
    function sample(type, detail = {}) {
        const { header, label, index, indexGlyph, host, button, glyph, field, popup } = nodes();
        const box = rect(button);
        const link = rect(index);
        const row = { type, at: performance.now(), width: innerWidth, active: name(document.activeElement),
            header: rect(header), label: rect(label), index: link, host: rect(host),
            ...(compareIcon && { indexGlyph: rect(indexGlyph), indexFocusVisible: !!index?.matches(':focus-visible'),
                indexHit: !!link?.visible && index.contains(document.elementFromPoint(link.x + link.width / 2, link.y + link.height / 2)) }),
            button: box, glyph: rect(glyph), field: rect(field), open: !!popup?.matches(':popover-open'),
            named: button?.getAttribute('aria-label'), enabled: !!button && !button.disabled && button.tabIndex >= 0,
            ...((guarded || matched) && { inert: !!button?.inert, bound: bound(button, popup) }),
            focusVisible: !!button?.matches(':focus-visible'),
            hit: !!box?.visible && button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)),
            ...detail };
        events.push(row);
        return row;
    }
    let frame;
    function tick(timestamp) {
        if (pending) {
            const { button, glyph, popup } = nodes();
            if (button === pending && bound(button, popup) && !button.matches(':disabled,[aria-disabled=true]') &&
                glyph?.checkVisibility({ visibilityProperty: true }) &&
                [button, glyph].every(node => node.offsetWidth && node.offsetHeight)) {
                sample('before-admission');
                pending.inert = false;
                pending = undefined;
                sample('admission');
            }
        }
        sample('frame', { timestamp });
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    for (const type of ['keydown', 'keyup', 'focusin', 'click']) {
        document.addEventListener(type, e => sample(type, { target: name(e.target), key: e.key,
            shift: e.shiftKey, trusted: e.isTrusted }), true);
    }
    window.triggerTrace = { sample, finish() {
        cancelAnimationFrame(frame);
        observer.disconnect();
        const css = getComputedStyle(select(trigger));
        return { events, density: select('cem-gallery-page').dataset.cemDensity,
            zone: css.getPropertyValue('--cem-coupling-zone-min').trim(), minHeight: css.minHeight,
            paint: performance.getEntriesByType('paint').map(e => e.toJSON()),
            visibility: performance.getEntriesByType('visibility-state').map(e => e.toJSON()),
            resources: performance.getEntriesByType('resource').filter(e =>
                /cem-(gallery-page|theme-switch|icon-button|icon|dropdown)\.xhtml/.test(e.name))
                .map(e => ({ name: e.name, start: e.startTime, end: e.responseEnd })) };
    } };
}

async function run(browser, mode, touch, iteration, workload, position, iconSource) {
    const pointer = touch ? 'touch' : 'mouse';
    const id = [mode, pointer, iteration, workload, iconSource].filter(Boolean).join('-');
    const viewport = { width: 320, height: 900 };
    const page = await browser.newPage({ hasTouch: touch, viewport: mode === 'inset' ? { width: 1280, height: 720 } : viewport });
    // Vary which opening stays open through item arrival. Keep immediate
    // dismissal in the other phase, with identical timing in both arms.
    const deferredEscape = waitForItem && !rapid ? (iteration % 2 ? 'recover' : 'settled') : null;
    const row = { id, mode, pointer, guarded, ...(matched && { matched, frameReady, deferredEscape }),
        ...(compare && { workload, position, iconSource, galleryResponses: 0 }),
        ...(indexAttached && { indexAttached }),
        ...(handoff && { handoff: true, replacements: 0 }),
        ...(traceEntry && { entryModules: [] }),
        ...(standaloneLinks && { standaloneLinks, sharedEntry: true }),
        ...(reopenUp ? { reopenUp: iteration % 2 ? 'rapid' : 'processed' } :
            rapid && { rapid: iteration % 2 ? 'arrow' : 'escape' }),
        ...(afterConsumption && { afterConsumption }),
        ...(deferEntry && { deferEntry }),
        version: browser.version(), held: [], errors: [] };
    page.on('pageerror', error => row.errors.push(error.message));
    page.on('requestfailed', req => {
        if (req.url().startsWith('http://127.0.0.1/')) row.errors.push([req.url(), req.failure()]);
    });
    let release;
    const gate = new Promise(done => { release = done; });
    await page.route('**/*', async route => {
        const u = new URL(route.request().url());
        const path = resolve(root, '.' + u.pathname);
        if (u.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
        if (compare && u.href === url) {
            row.galleryResponses++;
            const name = iconSource === 'outer' ? workload + '-outer' : workload;
            return route.fulfill({ contentType: 'text/html', body: galleries[name] });
        }
        if (instrumented?.has(u.pathname)) {
            row.entryModules.push(u.pathname);
            if (handoff && u.pathname === menuModule) row.replacements++;
            return route.fulfill(instrumented.get(u.pathname));
        }
        if (handoff && u.pathname === menuModule) {
            row.replacements++;
            return route.fulfill(candidate);
        }
        if (gates[mode] && path.endsWith('/' + gates[mode])) {
            row.held.push(u.pathname);
            await gate;
        }
        await route.fulfill({ path }).catch(() => route.abort());
    });
    const mark = type => page.evaluate(type => window.triggerTrace.sample(type), type);
    const press = key => page.keyboard.press(key);
    const menu = page.locator('cem-theme-switch :popover-open');
    async function activate(phase) {
        await press('Enter');
        if (mode === 'dropdown' && phase === 'entry') {
            await mark('release');
            release();
        }
        const opened = await menu.waitFor({ timeout: 2000 }).then(() => true, () => false);
        await mark(phase + '-menu');
        if (opened) {
            if (phase === deferredEscape) {
                await menu.locator('button').first().waitFor({ state: 'attached', timeout: 2000 });
                await mark(phase + '-item');
                if (afterConsumption) {
                    // An existing item can satisfy the locator before the
                    // native binding processes this opening. Never await focus.
                    await page.waitForFunction(() => {
                        const events = window.popupFocus;
                        const enter = events.findLastIndex(e => e.type === 'keydown' && e.key === 'Enter');
                        return enter >= 0 && events.slice(enter).some(e => e.type === 'consumed' && e.open);
                    }, null, { timeout: 2000 });
                    await mark(phase + '-processed');
                }
            }
            await press('Escape');
            await menu.waitFor({ state: 'hidden', timeout: 2000 });
            try {
                await page.waitForFunction(selector => document.activeElement.matches(selector), trigger, { timeout: 2000 });
            } catch (error) {
                // A closed menu with missing return focus still permits the
                // independent settled check. Leave the failed focus untouched.
                if (!(guarded || matched) || error.name !== 'TimeoutError') throw error;
                row.errors.push(phase + '-escape: ' + error.message);
            }
            await mark(phase + '-escape');
        }
    }
    try {
        if (timing) await page.addInitScript(observeStartup);
        if (matched) await page.addInitScript(observeFocus, { trigger, traceEntry, rapid, reopenUp });
        await page.addInitScript(install, { index, trigger, field, guarded, matched, compareIcon });
        await page.goto(url, { waitUntil: mode === 'inset' ? 'load' : 'commit' });
        if (mode === 'inset') {
            // Match the ordering of the original gallery pilot before inspection.
            await page.waitForLoadState('networkidle');
            await page.setViewportSize(viewport);
            const price = page.locator('cem-demo-element[legend="Native form and reset"] > [slot=demo]');
            await price.locator('form button[type=reset]').waitFor();
            await price.locator('input[type=checkbox]').waitFor();
            await page.evaluate(() => document.fonts.ready);
            await mark('price-ready');
        }
        if (timing) row.driver = { waiting: Date.now() };
        // The separate attachment control removes the locator's visibility
        // requirement. The browser still chooses both Tab destinations.
        await page.locator(index).waitFor({ timeout: 10000, state: indexAttached ? 'attached' : 'visible' });
        if (timing) row.driver.first = Date.now();
        await press('Tab');
        if (mode === 'created' || mode === 'icon') {
            await page.locator(trigger).waitFor({ state: 'attached', timeout: 10000 });
        }
        if (mode === 'dropdown') {
            await page.locator(trigger + ' [part~=glyph]').waitFor({ timeout: 10000 });
        }
        if (timing) row.driver.second = Date.now();
        await press('Tab');
        const entry = await mark('entry');
        if (gates[mode]) {
            await page.screenshot({ path: resolve(output, id + '.png') });
            if (mode !== 'dropdown' || entry.active !== 'trigger') {
                await mark('release');
                release();
            }
        }
        if (!timing && !rapid && entry.active === 'trigger') await activate('entry');
        // The locator can observe the glyph hundreds of milliseconds after
        // it appears. A separate matched batch checks readiness each frame.
        if (!frameReady) await page.locator(trigger + ' [part~=glyph]').waitFor({ timeout: 10000 });
        if (matched) {
            // Use the same observable readiness boundary in both arms. Only
            // the guarded arm ever changes whether the trigger is inert.
            await page.waitForFunction(() => {
                const sample = window.triggerTrace.sample('check-ready');
                return sample.bound && !sample.inert && sample.hit && sample.glyph?.visible;
            }, null, { timeout: 10000 });
        } else if (guarded) {
            await page.waitForFunction(selector => document.querySelector(selector)?.inert === false, trigger, { timeout: 10000 });
        } else await page.waitForLoadState('networkidle');
        const ready = await mark('ready');
        if (entry.active === 'field' && ready.active === 'field') {
            await press('Shift+Tab');
            const recovered = await mark('recover');
            if (!timing && !rapid && (guarded || matched) && recovered.active === 'trigger') await activate('recover');
        }
        if (timing) {
            row.timing = await page.evaluate(() => window.startupTiming);
        } else if (reopenUp) {
            await reopenWithArrowUp(page, row.reopenUp, press, mark);
        } else if (rapid) {
            await rapidKeys(page, row.rapid, press, mark);
        } else {
            if (guarded || matched) await page.waitForLoadState('networkidle');
            // Independent settled check. Only this control starts with explicit focus.
            await page.locator(index).focus();
            await press('Tab');
            const settled = await mark('settled');
            if (settled.active === 'trigger') await activate('settled');
        }
        if (!timing) {
            await press('Tab');
            await mark('forward');
            await press('Shift+Tab');
            await mark('reverse');
        }
    } catch (error) {
        row.errors.push(error.message);
    } finally {
        release();
        if (matched) row.focus = await page.evaluate(() => window.popupFocus).catch(error => {
            row.errors.push(error.message);
        });
        row.trace = await page.evaluate(() => window.triggerTrace?.finish()).catch(error => {
            row.errors.push(error.message);
        });
        await writeFile(resolve(output, id + '.json'), JSON.stringify(row) + '\n', { flag: 'wx' });
        await page.close();
    }
    const at = type => row.trace?.events.find(e => e.type === type)?.active;
    console.log(id, at('entry'), at('ready'), at(timing ? 'recover' : reopenUp ? 'rapid-up' : rapid ? 'arrow-reopen' : 'settled'), row.errors.length);
    if (row.errors.length) process.exitCode = 1;
}

// Establish the last item independently. Only the processed comparison
// waits between Enter and Escape. Neither sequence waits before ArrowUp.
async function reopenWithArrowUp(page, first, press, mark) {
    await page.waitForFunction(() => {
        const buttons = document.querySelectorAll('cem-theme-switch [part=popup] button[role=menuitemradio]');
        return buttons.length === 6 && [...buttons].every(button => !button.disabled && button.tabIndex === -1);
    }, null, { timeout: 10000 });
    const settle = async name => {
        // Observe all pending native callbacks without conditioning on focus.
        await page.waitForFunction(() => {
            const events = window.popupFocus;
            return events.filter(e => e.type === 'scheduled').length === events.filter(e => e.type === 'timer').length;
        }, null, { timeout: 2000 });
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        await mark(name);
    };
    for (const phase of ['baseline', first, first === 'rapid' ? 'processed' : 'rapid']) {
        if (phase !== 'baseline') {
            await press('Enter');
            if (phase === 'processed') {
                await page.waitForFunction(() => {
                    const events = window.popupFocus;
                    const enter = events.findLastIndex(e => e.type === 'keydown' && e.key === 'Enter');
                    return enter >= 0 && events.slice(enter).some(e => e.type === 'consumed' && e.open);
                }, null, { timeout: 2000 });
            }
            await press('Escape');
        }
        await press('ArrowUp');
        await settle(phase + '-up');
        await press('Escape');
        await settle(phase + '-closed');
    }
}

// No page reads, focus calls or waits within a rapid burst. The separate
// control waits only between Enter and the second key, never on reopening.
// Alternate which sequence runs on the first opening and on the warm menu.
async function rapidKeys(page, first, press, mark) {
    const settle = async name => {
        // Observe the completed group regardless of the focus outcome.
        await page.waitForFunction(() =>
            document.querySelectorAll('cem-theme-switch [part=popup] button').length === 6, null, { timeout: 10000 });
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        await mark(name);
    };
    const pair = async key => {
        await press('Enter');
        if (afterConsumption) {
            await page.waitForFunction(() => {
                const events = window.popupFocus;
                const enter = events.findLastIndex(e => e.type === 'keydown' && e.key === 'Enter');
                return enter >= 0 && events.slice(enter).some(e => e.type === 'consumed' && e.open) &&
                    document.querySelectorAll('cem-theme-switch [part=popup] button').length === 6;
            }, null, { timeout: 10000 });
        }
        await press(key);
    };
    for (const mode of first === 'arrow' ? ['arrow', 'escape'] : ['escape', 'arrow']) {
        if (mode !== first) await page.waitForLoadState('networkidle');
        if (mode === 'arrow') {
            await pair('ArrowDown');
            await settle('arrow');
            await press('Escape');
            await pair('ArrowDown');
            await settle('arrow-reopen');
        } else {
            await pair('Escape');
            await pair('Escape');
            await press('Enter');
            await settle('escape-control');
        }
        await press('Escape');
        await settle(mode + '-closed');
    }
}

const flags = ['--index-attached', '--compare-icon', '--compare-sliders', '--startup-timing', '--rapid-keys', '--reopen-up', '--guard', '--hold-dropdown', '--match-focus', '--frame-ready', '--escape-after-item',
    '--handoff', '--trace-entry', '--defer-entry', '--standalone-links', '--after-consumption'];
assert.ok(process.argv.slice(3).every(flag => flags.includes(flag)));
const timingFlag = compareIcon ? '--compare-icon' : compare ? '--compare-sliders' : '--startup-timing';
assert.ok(!indexAttached || compareIcon);
if (timing) assert.ok(process.argv.slice(3).every(flag => [timingFlag, '--guard', '--index-attached'].includes(flag)));
else if (reopenUp) assert.ok(process.argv.slice(3).every(flag => ['--reopen-up', '--guard'].includes(flag)));
else if (rapid) assert.ok(process.argv.slice(3).every(flag => ['--rapid-keys', '--guard', '--after-consumption'].includes(flag)));
assert.ok(!afterConsumption || standaloneLinks);
assert.ok(!handoff || matched);
assert.ok(!traceEntry || matched);
assert.ok(!deferEntry || (traceEntry && handoff));
// Observe the built standalone policy without layering the
// earlier Theme-specific handoff or missing-container shortcut on top.
assert.ok(!standaloneLinks || !handoff);
const candidate = handoff && await handoffResponse();
const instrumented = rapid ? await rapidEntryResponses() : standaloneLinks ? await sharedEntryResponses() :
    traceEntry ? await entryResponses(candidate, deferEntry) : null;
if (timing) await startupProbes(instrumented, compareIcon);
assert.ok(!waitForItem || frameReady);
assert.ok(!frameReady || matched);
assert.ok(!matched || !process.argv.includes('--hold-dropdown'));
const modes = matched ? ['early'] : process.argv.includes('--hold-dropdown') ?
    ['dropdown'] : ['early', 'created', 'inset', 'switch', 'icon'];
await mkdir(output);
const galleries = {};
if (compare) {
    galleries.full = await readFile(resolve(root, '.' + new URL(url).pathname), 'utf8');
    galleries.reduced = reduceSliderMatrix(galleries.full);
    if (compareIcon) {
        for (const workload of ['full', 'reduced']) galleries[workload + '-outer'] = declareOuterIcon(galleries[workload]);
    }
    for (const [name, body] of Object.entries(galleries)) {
        await writeFile(resolve(output, name + '.html'), body, { flag: 'wx' });
    }
}
const browser = await chromium.launch();
try {
    for (const mode of modes) {
        const repeats = compareIcon ? 4 : matched ? 8 : gates[mode] ? 1 : 3;
        for (const touch of [false, true]) for (let i = 1; i <= repeats; i++) {
            if (compare) {
                // Fresh contexts, adjacent pairs and balanced order within each pointer profile.
                const order = i % 2 ? ['full', 'reduced'] : ['reduced', 'full'];
                for (const [position, workload] of order.entries()) {
                    if (compareIcon) {
                        // Compare declarations within a workload. Counterbalance both orders independently.
                        const sources = i <= 2 ? ['nested', 'outer'] : ['outer', 'nested'];
                        for (const [slot, source] of sources.entries()) {
                            await run(browser, mode, touch, i, workload, slot, source);
                        }
                    } else await run(browser, mode, touch, i, workload, position);
                }
            } else await run(browser, mode, touch, i);
        }
    }
} finally {
    await browser.close();
}
