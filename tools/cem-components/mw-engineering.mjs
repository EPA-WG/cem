import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { schemes } from './mw-profile-review.mjs';

const densityPicker = page => page.getByRole('combobox', { name: 'Example density', exact: true });

async function setDensity(page, density) {
    const picker = densityPicker(page);
    await picker.selectOption(density);
    const content = page.locator('cem-gallery-page > [part=content]');
    try {
        await expect(content).toHaveAttribute('data-cem-density', density);
    } catch (error) {
        await content.evaluate(async node => {
            const capture = type => window.routeLog.push({ type, at: performance.now(), density: node.dataset.cemDensity });
            capture('timeout');
            await window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement);
            capture('settled');
        });
        throw error;
    }
    await expect(picker).toHaveValue(density);
}

export async function verifySinglePriority(page) {
    const host = page.locator('#example-single');
    const list = host.getByRole('listbox', { name: 'Priority' });
    const before = await list.elementHandle();
    const events = await host.evaluateHandle(node => {
        const values = [];
        const listener = e => values.push([e.type, node.value]);
        for (const type of ['input', 'change']) node.addEventListener(type, listener);
        return { values, stop() {
            for (const type of ['input', 'change']) node.removeEventListener(type, listener);
        } };
    });
    try {
        await list.focus();
        // No intervening locator checks, frames or settlement between edits.
        for (const key of ['End', 'End', 'ArrowUp', 'Home', 'Home', 'ArrowDown']) await page.keyboard.press(key);
        await host.evaluate(node => window.cemPlaygroundRuntime.whenRenderSettled(node));
        await expect(host).toHaveJSProperty('value', 'normal');
        await expect(list.getByRole('option', { selected: true })).toHaveText('Normal');
        await expect(list).toBeFocused();
        assert.deepEqual(await events.evaluate(e => e.values), ['high', 'normal', 'low', 'normal']
            .flatMap(value => [['input', value], ['change', value]]));
        assert.ok(await list.evaluate((node, original) => node === original, before));
    } finally {
        await events.evaluate(e => e.stop());
        await events.dispose();
        await before.dispose();
    }
}

async function openOptions(page, name, touch) {
    const activate = node => touch ? node.tap() : node.click();
    let trigger;
    if (name.startsWith('cem-timepicker')) {
        trigger = page.locator('cem-timepicker input:visible:enabled').first();
        await trigger.focus();
        await page.keyboard.press('ArrowDown');
    } else if (name === 'cem-workspace.html') {
        trigger = page.getByRole('combobox', { name: 'layout', exact: true });
        await activate(trigger);
    } else if (name.startsWith('cem-select') || name.startsWith('cem-fieldset')) {
        trigger = page.locator('cem-select [role=combobox]:visible:not([aria-disabled=true])').first();
        if (!await trigger.count()) return false;
        await activate(trigger);
    }
    if (!trigger) return false;
    try {
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    } catch (error) {
        await trigger.evaluate(async control => {
            const host = control.closest('cem-select,cem-timepicker');
            if (!host) return;
            const capture = type => window.routeLog.push({ type, at: performance.now(),
                expanded: control.getAttribute('aria-expanded'), focused: document.activeElement === control,
                connected: control.isConnected, revision: control.getAttribute('data-cem-data-revision') });
            capture('timeout');
            await window.cemPlaygroundRuntime.whenRenderSettled(host);
            capture('settled');
        });
        throw error;
    }
    return true;
}

async function measure(content, original, scheme) {
    const [theme, colorScheme = theme.endsWith('dark') ? 'dark' : 'light'] = scheme.split('/');
    await content.page().emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    return content.evaluate(async (node, { original, theme }) => {
        node.setAttribute('data-theme', 'cem-theme-' + theme);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const targets = {};
        for (const [kind, selector] of Object.entries({
            option: '[role=option]', tab: '[role=tab]', tree: '[role=treeitem]',
            paginator: 'cem-paginator button', workspace: 'cem-workspace button',
        })) {
            const boxes = [...node.querySelectorAll(selector)]
                .filter(e => !e.matches(':disabled,[aria-disabled=true]') && e.checkVisibility())
                .map(e => e.getBoundingClientRect()).filter(box => box.width && box.height);
            if (boxes.length) targets[kind] = { count: boxes.length,
                width: Math.min(...boxes.map(b => b.width)), height: Math.min(...boxes.map(b => b.height)) };
        }
        const root = document.documentElement;
        return { same: original.every(e => node.contains(e)), targets,
            zone: getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim(),
            overflow: root.scrollWidth - root.clientWidth };
    }, { original, theme });
}

export async function verifyEngineering(page, name, touch, row) {
    const content = page.locator('cem-gallery-page > [part=content]');
    const picker = densityPicker(page);
    await expect(picker).toHaveValue('normal');
    assert.ok(row.checks.every(c => !c.overflow), 'document reflow');
    await expect(page.locator('header[part=navigation]')).toHaveAttribute('data-cem-density', 'super-compact');
    const initial = await content.evaluateHandle(node => [...node.querySelectorAll(
        'cem-select,cem-paginator,cem-timepicker,cem-tabs,cem-tree,cem-workspace,textarea,#example-single [role=listbox]')]);
    row.density = [];
    await page.evaluate(() => {
        window.routeLog = [];
        for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'keydown', 'focusin', 'focusout', 'beforetoggle', 'toggle', 'change']) {
            document.addEventListener(type, event => {
                const target = event.target.closest('button,select,[role=combobox]') ?? event.target;
                window.routeLog.push({ type, key: event.key, at: performance.now(), tag: target.localName,
                    revision: target.getAttribute('data-cem-data-revision'), y: event.clientY, top: target.getBoundingClientRect().top, value: target.value,
                    expanded: target.getAttribute('aria-expanded'), scrollY });
            }, true);
        }
    });
    try {
        for (const width of [320, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const value of ['super-compact', 'compact', 'normal']) {
                await setDensity(page, value);
                if (name === 'cem-select.html') {
                    const priority = page.locator('#example-single');
                    if (value !== 'super-compact') {
                        await expect(priority).toHaveJSProperty('value', 'high');
                        await expect(priority.getByRole('option', { selected: true })).toHaveText('High');
                        await priority.getByRole('listbox').press('ArrowUp');
                    }
                    await verifySinglePriority(page);
                    if (value !== 'normal') {
                        const high = priority.getByRole('option', { name: 'High', exact: true });
                        if (touch) await high.tap();
                        else await high.click();
                        await expect(priority).toHaveJSProperty('value', 'high');
                    }
                }
                if (name === 'cem-tree-gallery.html') {
                    const controls = page.getByRole('checkbox', { name: 'Use normal tree rows' });
                    await expect(controls).toHaveCount(6);
                    for (const box of await controls.all()) await box.setChecked(value === 'normal');
                    await expect(content.locator('cem-tree[data-cem-density=normal]')).toHaveCount(value === 'normal' ? 11 : 0);
                }
                const popup = await openOptions(page, name, touch);
                for (const scheme of schemes) {
                    const sample = await measure(content, initial, scheme);
                    Object.assign(sample, { width, value, scheme, popup });
                    row.density.push(sample);
                    assert.ok(sample.same, 'retained control identity');
                    if (popup) assert.ok(sample.targets.option, 'visible popup options');
                    if (touch && name.startsWith('cem-paginator')) {
                        sample.reentry = await paginatorReentry(page, name);
                    }
                }
                if (popup) {
                    await page.keyboard.press('Escape');
                    await expect(content.locator('[role=combobox][aria-expanded=true]')).toHaveCount(0);
                }
            }
        }
        assert.equal(row.density.length, 42);
        for (const sample of row.density) {
            const { value, zone, targets } = sample;
            assert.equal(zone, value === 'super-compact' ? '0px' : value === 'compact' && !touch ? '1.5rem' : '3rem');
            assert.equal(sample.overflow, 0);
            assert.ok(Object.keys(targets).length > 0);
            if (value === 'normal') for (const target of Object.values(targets)) {
                assert.ok(Math.min(target.width, target.height) >= 48, JSON.stringify(sample));
            }
            if (sample.reentry) assert.deepEqual(sample.reentry, [['25', '25'], ['10', '10'], ['25', '25']]);
        }
    } finally {
        row.activations = await page.evaluate(() => window.routeLog);
        await initial.dispose();
    }
}

// Begin at the first link insertion. No visibility check, wait for a button,
// delayed request, input interception or replay between the two Tabs.
export async function startupRoute(page, url, row, nativeTab, timeout) {
    const linkFirst = nativeTab[0] === 'a';
    assert.deepEqual(nativeTab, linkFirst ? ['a', 'button', 'a'] : ['button', 'input', 'button']);
    await page.addInitScript(() => {
        window.firstLink = new Promise(resolve => {
            const observer = new MutationObserver(() => {
                if (!document.querySelector('header [part=index] a')) return;
                observer.disconnect();
                resolve(performance.now());
            });
            observer.observe(document, { childList: true, subtree: true });
        });
        window.startupFocus = [];
        document.addEventListener('focusin', e => {
            const rect = e.target.getBoundingClientRect();
            window.startupFocus.push({ name: e.target.getAttribute('aria-label'), tag: e.target.localName,
                width: rect.width, height: rect.height, time: performance.now() });
        });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    row.linkAt = await page.evaluate(limit => Promise.race([window.firstLink,
        new Promise((_, reject) => setTimeout(() => reject(Error('header link missing')), limit))]), timeout);
    if (linkFirst) await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    row.early = await page.evaluate(() => window.startupFocus);
    assert.deepEqual(row.early.map(e => e.name), linkFirst ? ['Component playground', 'Change theme'] : ['Change theme']);
    assert.ok(row.early.every(e => e.width > 0 && e.height > 0));
    const nav = page.locator('header[part=navigation]');
    const button = nav.getByRole('button', { name: 'Change theme' });
    const stored = () => page.evaluate(() => localStorage.getItem('cem-playground-theme'));
    const owner = page.locator('cem-gallery-page');
    const native = row.early.at(-1).tag === 'select';
    if (native) {
        const picker = nav.getByRole('combobox', { name: 'Change theme' });
        await page.keyboard.press('End');
        await page.keyboard.press('Escape');
        // Separate the immediate native selection from the async page render.
        const state = () => owner.evaluate(node => ({
            at: performance.now(), theme: node.dataset.theme, storage: localStorage.getItem('cem-playground-theme'),
            value: node.querySelector('[part=theme-startup]').value, focused: document.activeElement.localName,
        }));
        row.immediate = await state();
        assert.equal(row.immediate.value, 'cem-theme-native');
        await expect(page.locator('header [part=trigger] button[aria-expanded] [part~=glyph]')).toBeAttached({ timeout });
        await owner.evaluate(node => window.cemPlaygroundRuntime.whenRenderSettled(node));
        row.published = await state();
        await expect(owner).toHaveAttribute('data-theme', 'cem-theme-native');
        await expect(picker).toBeFocused();
        await expect(nav.locator('[part=theme]')).toBeHidden();
        assert.equal(await stored(), 'cem-theme-native');
        if (linkFirst) {
            await page.keyboard.press('Shift+Tab');
            await expect(nav.getByRole('link')).toBeFocused();
            await page.keyboard.press('Tab');
        } else {
            await page.keyboard.press('Tab');
            await page.keyboard.press('Shift+Tab');
        }
    }
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(nav.getByRole('menuitemradio').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await page.keyboard.press('Space');
    await nav.getByRole('menuitemradio', { name: 'Dark', exact: true }).click();
    row.menuSelection = await owner.evaluate(async node => {
        const read = () => ({ at: performance.now(), theme: node.dataset.theme,
            storage: localStorage.getItem('cem-playground-theme') });
        const immediate = read();
        const runtime = window.cemPlaygroundRuntime;
        await runtime.whenRenderSettled(node.querySelector('header cem-theme-switch'));
        await runtime.whenRenderSettled(node);
        return { immediate, published: read() };
    });
    await expect(owner).toHaveAttribute('data-theme', 'cem-theme-dark');
    assert.equal(await stored(), 'cem-theme-dark');
    row.settled = await page.evaluate(() => window.startupFocus);
}

async function paginatorReentry(page, name) {
    const host = name.endsWith('-gallery.html')
        ? page.locator('cem-demo-element[legend="Direction and hidden"] [slot=demo] cem-paginator:not([hidden])').first()
        : page.locator('main cem-paginator');
    const select = host.locator('select');
    const sizes = [];
    await select.tap();
    for (const key of ['Escape', 'Tab', 'Shift+Tab', 'Home', 'Tab', 'Shift+Tab', 'ArrowDown', 'Tab']) {
        await page.keyboard.press(key);
        if (key === 'Tab') {
            sizes.push(await host.evaluate(async node => {
                await window.cemPlaygroundRuntime.whenRenderSettled(node);
                return [node.querySelector('select').value, node.getAttribute('page-size')];
            }));
        }
    }
    return sizes;
}

// An explicit replacement and undo are separate from the historical
// center-tap caret assertion. Let the browser own the selection throughout.
export async function verifyReplacement(page, name, row) {
    const control = page.locator(name.startsWith('cem-source-editor')
        ? 'cem-source-editor [contenteditable=plaintext-only]:visible'
        : name.startsWith('cem-workspace') ? 'cem-workspace textarea:visible:enabled'
        : 'cem-textarea textarea:visible:enabled:not([readonly])').first();
    const initial = await control.elementHandle();
    const state = () => control.evaluate((node, original) => ({
        same: node === original, focused: document.activeElement === node,
        text: node.isContentEditable ? node.closest('cem-source-editor').value : node.value,
    }), initial);
    try {
        row.replacements = [];
        for (const width of [320, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const density of ['normal', 'compact', 'super-compact']) {
                await page.locator('cem-gallery-page > [part=content]').evaluate((node, density) => {
                    node.dataset.cemDensity = density;
                }, density);
                const before = await state();
                assert.equal(typeof before.text, 'string');
                const sample = { width, density, before };
                row.replacements.push(sample);
                await control.tap();
                await control.tap();
                await page.keyboard.press('Control+a');
                await page.keyboard.press('x');
                sample.replaced = await state();
                await page.keyboard.press('Control+z');
                sample.undo = await state();
                assert.deepEqual(sample.replaced, { same: true, focused: true, text: 'x' });
                assert.deepEqual(sample.undo, { ...before, same: true, focused: true });
            }
        }
    } finally { await initial.dispose(); }
}
