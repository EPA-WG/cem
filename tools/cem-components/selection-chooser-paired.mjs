import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { expect } from 'playwright/test';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { assertSpacing, spacingSamples } from './text-spacing-interactions.mjs';

/** Exercise the shipped pair. The page owns all capture, write-back and form behavior. */
export async function verifyPairedChooser({ page, result, output, settle, activate, sample }) {
    page.setDefaultTimeout(10000);
    const owner = page.locator('demo-attendees');
    const dense = owner.locator('cem-select[name=attendee]');
    const larger = owner.locator('dialog cem-select');
    const dialog = owner.getByRole('dialog', { name: 'Larger attendee chooser', exact: true });
    const button = name => owner.getByRole('button', { name, exact: true });
    const trigger = button('Choose attendees');
    const option = (host, name) => host.getByRole('option', { name, exact: true });
    const entries = values => values.map(value => ['attendee', value]);
    const states = result.states = [], receipts = result.receipts = [];
    const layouts = result.layouts = [];
    const actions = result.geometry[0].targets.map(t => t.name);
    for (const name of ['Choose attendees', 'Reset attendees', 'Submit attendees']) {
        assert.equal(actions.filter(label => label === name).length, 1, name);
    }
    await expect(trigger).toBeVisible();
    await expect(owner.getByRole('form', { name: 'Meeting attendees' })).toHaveCount(1);
    await expect(dense.getByRole('listbox', { name: 'Dense attendees' })).toHaveAttribute('aria-multiselectable', 'true');
    const controls = await owner.evaluate(host => {
        const form = host.querySelector('form'), choices = [...host.querySelectorAll('cem-select')];
        const actions = [...host.querySelectorAll('button[type=reset],button[type=submit]')];
        const events = [], issues = [];
        const lists = choices.map(node => node.querySelector('[role=listbox]'));
        window.pairProbe = { choices, lists, events, issues, form };
        for (const type of ['input', 'change', 'pointerdown', 'reset', 'submit']) host.addEventListener(type, e => {
            if (type === 'pointerdown' && !e.target.closest('[role=option]')) return;
            events.push({ type, trusted: e.isTrusted, pointer: e.pointerType, label: e.target.closest('[role=option]')?.textContent,
                route: choices.indexOf(e.target), values: e.target.selectedValues });
        }, true);
        host.addEventListener('cem-interaction-error', e => issues.push(e.detail.code));
        return { owners: choices.map(c => [c.form === form, c.form === null, c.getAttribute('name')]),
            actions: actions.map(a => [a.type, a.form === form, !form.contains(a)]),
            names: [...form.elements].filter(c => c.name).map(c => c.name),
            zones: lists.map(c => getComputedStyle(c).getPropertyValue('--cem-coupling-zone-min').trim()),
            coarse: matchMedia('(pointer: coarse)').matches };
    });
    assert.deepEqual(controls, { owners: [[true, false, 'attendee'], [false, true, null]],
        actions: [['reset', true, true], ['submit', true, true]], names: ['attendee'], zones: ['0px', '3rem'], coarse: result.hasTouch });
    result.controls = controls;
    const check = async (label, values, edit = null) => {
        await settle();
        const state = await owner.evaluate(host => {
            const { choices, lists, form, events, issues } = window.pairProbe;
            const runtime = window.cemPlaygroundRuntime;
            return { values: choices.map(c => c.selectedValues), entries: [...new FormData(form)],
                replay: choices.map(c => c.getAttribute('value-request')),
                active: lists.map(list => document.getElementById(list.getAttribute('aria-activedescendant'))?.textContent.trim()),
                rows: lists.map(list => [...list.querySelectorAll('[role=option][aria-selected=true]')].map(row => row.textContent.trim())),
                retained: choices.every((c, i) => host.contains(c) && c.querySelector('[role=listbox]') === lists[i])
                    && choices[0].form === form && choices[1].form === null,
                focused: lists.indexOf(document.activeElement), modal: !!host.querySelector('dialog:modal'),
                diagnostics: [host, ...choices].flatMap(c => runtime.diagnosticsFor(c).map(d => d.code)),
                issues, events: events.splice(0), revision: runtime.readInstanceSnapshot(host).eventPayloads.attendees?.revision };
        });
        states.push({ label, ...state });
        assert.deepEqual(state.values, [values, values], label);
        assert.deepEqual(state.entries, entries(values), label);
        const names = values.map(v => v === 'ada' ? 'Ada Lovelace' : 'Grace Hopper');
        assert.deepEqual(state.rows, [names, names], label);
        assert.equal(state.retained, true, label);
        assert.deepEqual([...state.diagnostics, ...state.issues], [], label);
        const changes = state.events.filter(e => ['input', 'change'].includes(e.type));
        const last = changes.at(-1);
        if (last) assert.deepEqual(state.replay, [0, 1].map(i => i === last.route ? null : String(state.revision)), label);
        if (edit === null) assert.deepEqual(changes, [], label);
        else if (typeof edit === 'number') {
            assert.deepEqual(changes.map(e => [e.route, e.type, e.values]), [[edit, 'input', values], [edit, 'change', values]], label);
            assert.equal(state.focused, edit, label);
            assert.equal(state.modal, edit === 1, label);
            const hit = state.events.find(e => e.type === 'pointerdown');
            if (hit) assert.equal(state.active[edit], hit.label.trim(), label);
        }
        return state;
    };
    const layout = async open => {
        if (result.textSpacing) assertSpacing(await page.evaluate(spacingSamples));
        const measured = await page.evaluate(measureTextReflow, { mode: result.textSpacing ? 'spacing' : 'baseline', fixture: 'selection-chooser' });
        layouts.push({ open, ...measured });
        assert.ok(measured.pageWidth <= result.width + 1);
        assert.equal(measured.clippedTextCount, 0, JSON.stringify(measured.clippedText));
        assert.equal(measured.textEdgeCount, 0, JSON.stringify(measured.textEdges));
        if (open) {
            await sample(dialog);
            const targets = result.geometry.at(-1).targets;
            assert.deepEqual(targets.map(t => t.name), ['Ada Lovelace', 'Grace Hopper', 'Done']);
        }
    };
    const disabled = async (host, values) => {
        const row = option(host, 'Unavailable');
        await expect(row).toHaveAttribute('aria-disabled', 'true');
        await row.scrollIntoViewIfNeeded();
        const { x, y, width, height } = await row.boundingBox();
        await (result.hasTouch ? page.touchscreen.tap(x + width / 2, y + height / 2) : page.mouse.click(x + width / 2, y + height / 2));
        const state = await check('disabled row', values);
        assert.ok(state.events.some(e => e.type === 'pointerdown' && e.trusted && e.label.trim() === 'Unavailable'
            && e.pointer === (result.hasTouch ? 'touch' : 'mouse')));
    };
    const submit = async values => {
        const pending = page.waitForEvent('popup');
        await activate(button('Submit attendees'));
        const receipt = await pending;
        await receipt.waitForLoadState('domcontentloaded');
        const url = new URL(receipt.url());
        assert.equal(url.pathname, new URL(page.url()).pathname);
        assert.deepEqual([...url.searchParams], entries(values));
        receipts.push([...url.searchParams]);
        await receipt.close();
        const state = await check('native GET', values);
        assert.equal(state.events.filter(e => e.type === 'submit' && e.trusted).length, 1);
    };
    const open = async () => {
        await activate(trigger);
        await expect(dialog).toBeVisible();
        await expect(larger.getByRole('listbox', { name: 'Larger attendees' })).toHaveAttribute('aria-multiselectable', 'true');
        assert.ok(await dialog.evaluate(d => d.matches(':modal') && d.contains(document.activeElement)));
    };
    const close = async done => {
        if (done) await activate(button('Done'));
        else await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
    };
    await check('initial', []);
    await layout(false);
    await disabled(dense, []);
    await activate(option(dense, 'Grace Hopper')); await check('dense add Grace', ['grace'], 0);
    await activate(option(dense, 'Ada Lovelace')); await check('dense add Ada', ['ada', 'grace'], 0);
    await submit(['ada', 'grace']);
    await activate(option(dense, 'Grace Hopper')); await check('dense remove Grace', ['ada'], 0);
    await page.keyboard.press('Home'); await page.keyboard.press('Space'); await check('dense clear', [], 0);
    await submit([]);
    await open();
    await layout(true);
    await disabled(larger, []);
    await activate(option(larger, 'Ada Lovelace')); await check('larger add Ada', ['ada'], 1);
    await activate(option(larger, 'Grace Hopper')); await check('larger add Grace', ['ada', 'grace'], 1);
    if (result.textSpacing && result.width === 320 && !result.hasTouch)
        await page.screenshot({ path: resolve(output, result.theme + '-' + result.forcedColors + '.png') });
    await activate(option(larger, 'Ada Lovelace')); await check('larger remove Ada', ['grace'], 1);
    await page.keyboard.press('End'); await page.keyboard.press('Space'); await check('larger clear', [], 1);
    await page.keyboard.press('Space'); await check('larger select Grace', ['grace'], 1);
    await close(true);
    await submit(['grace']);
    await open(); await activate(option(larger, 'Ada Lovelace'));
    await check('larger reselect Ada', ['ada', 'grace'], 1);
    await close(false);
    const beforeReset = await check('Escape retains edits', ['ada', 'grace']);
    await owner.evaluate(h => h.querySelector('form').addEventListener('reset', e => e.preventDefault(), { once: true }));
    const reset = async (label, expected) => {
        await activate(button('Reset attendees'));
        const state = await check(label, expected);
        assert.equal(state.events.filter(e => e.type === 'reset' && e.trusted).length, 1);
        return state;
    };
    const canceled = await reset('canceled reset', ['ada', 'grace']);
    assert.equal(canceled.revision, beforeReset.revision);
    assert.deepEqual(canceled.replay, beforeReset.replay);
    const completed = await reset('completed reset', []);
    assert.equal(completed.revision, canceled.revision + 1);
    assert.deepEqual(completed.replay, [String(completed.revision), String(completed.revision)]);

    // Compare the latest complete selection with both lists and the form.
    // Keep cumulative toggle intent as a separate, stricter observation.
    const pointer = result.hasTouch ? 'tap' : 'click';
    await option(dense, 'Ada Lovelace')[pointer]();
    await trigger[pointer]();
    await option(larger, 'Grace Hopper')[pointer]();
    await page.keyboard.press('Escape');
    await option(dense, 'Ada Lovelace')[pointer]();
    const changes = await owner.evaluate(() => window.pairProbe.events.filter(e => e.type === 'change'));
    assert.deepEqual(changes.map(e => e.route), [0, 1, 0]);
    const intended = [['ada'], ['ada', 'grace'], ['grace']];
    const observed = changes.map(e => e.values);
    const cumulative = JSON.stringify(observed) === JSON.stringify(intended);
    result.rapid = { intended, observed, cumulative };
    const rapid = await check('rapid browser edits', observed.at(-1), 'burst');
    assert.deepEqual(rapid.events.filter(e => e.type === 'pointerdown' && e.trusted)
        .map(e => e.label.trim()), ['Ada Lovelace', 'Grace Hopper', 'Ada Lovelace']);
    assert.deepEqual(rapid.events.filter(e => e.type === 'input').map(e => e.values), observed);
    assert.equal(rapid.focused, 0);
    assert.equal(rapid.revision, completed.revision + 3);
    if (result.requireCumulative) assert.deepEqual(observed, intended, 'rapid cumulative toggle intent');
    await reset('rapid reset', []);
    await checkBursts(owner, check);
    await layout(false);
    result.steps.push('both directions, repeated GET, disabled hits, keyboard, modal return, resets and alternating bursts');
}

// Exercise publication ordering within a single task, separately from real browser input.
// The closed list is intentionally addressed by the synthetic test driver only.
async function checkBursts(owner, check) {
    for (const first of [0, 1]) for (const last of [['ada', 'grace'], []]) {
        const before = await owner.evaluate(host =>
            window.cemPlaygroundRuntime.readInstanceSnapshot(host).eventPayloads.attendees.revision);
        await owner.evaluate((host, { first, last }) => {
            const routes = host.querySelectorAll('cem-select');
            for (const [index, values] of [[first, ['ada']], [1 - first, ['grace']], [first, last]]) {
                routes[index].selectedValues = values;
                routes[index].dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, { first, last });
        const state = await check('synthetic alternating burst ' + first, last, 'burst');
        assert.equal(state.revision, before + 3);
        assert.deepEqual(state.events.map(e => [e.type, e.route]), [['change', first], ['change', 1 - first], ['change', first]]);
        await owner.evaluate(host => host.querySelector('form').reset());
        await check('burst reset', []);
    }
}
