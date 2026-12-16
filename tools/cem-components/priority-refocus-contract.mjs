import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// Stationary controls on a separate served page. Reviewer has no paired
// owner. The native text field is the next keyboard and pointer target.
function installControls(host) {
    const runtime = window.cemPlaygroundRuntime;
    const outside = document.createElement('input');
    outside.setAttribute('aria-label', 'Focus destination');
    outside.value = 'Native selection';
    host.after(outside);
    const active = () => {
        const node = document.activeElement;
        return node === outside ? 'outside' : node === document.body ? 'body' :
            host.contains(node) ? node.getAttribute('role') || node.type : node.localName;
    };
    let trace, hold, release, previous;
    const render = runtime.renderInstance;
    runtime.renderInstance = function (node, ...args) {
        const result = render.call(this, node, ...args);
        if (node !== host || !hold) return result;
        const request = this.queuedRenders.get(node);
        if (!request) return result;
        const compiled = request.compiled, behavior = compiled.behavior;
        const held = { ...compiled, behavior: { ...behavior, async prepareRender(...params) {
            if (request.compiled === held) request.compiled = compiled;
            hold = false;
            trace.push({ action: 'hold', active: active() });
            await new Promise(resolve => { release = resolve; });
            trace.push({ action: 'release', active: active() });
            return behavior.prepareRender(...params);
        } } };
        request.compiled = held;
        return result;
    };
    window.ps01 = {
        start(pause) {
            previous = document.activeElement;
            trace = [];
            hold = pause;
            release = undefined;
        },
        held: () => !!release,
        release() {
            outside.setSelectionRange(2, 8, 'backward');
            release();
        },
        choiceFocus(node, state, action) {
            if (trace && node === host) trace.push({ action, active: active(), refocus: state.refocus, epoch: state.inputEpoch });
        },
        finish() {
            const result = { trace, active: active(), value: host.value, oldConnected: previous.isConnected,
                retained: previous === document.activeElement, diagnostics: runtime.diagnosticsFor(host),
                selection: [outside.selectionStart, outside.selectionEnd, outside.selectionDirection] };
            trace = undefined;
            return result;
        },
    };
}

export async function verifyRefocusControls({ page, report, settle, save }) {
    const host = page.locator('cem-select[label="Reviewer"]');
    const combo = host.getByRole('combobox'), list = host.getByRole('listbox');
    const outside = page.getByRole('textbox', { name: 'Focus destination' });
    await host.evaluate(installControls);
    await combo.focus();
    const check = async (name, action, expected, value, replacement = false, transfer = false) => {
        await page.evaluate(pause => window.ps01.start(pause), transfer);
        await action();
        await settle();
        // The parent can finish before its newly projected radio items.
        await host.evaluate(node => Promise.all([...node.querySelectorAll('cem-radio')].map(
            radio => window.cemPlaygroundRuntime.whenRenderSettled(radio))));
        const row = { name, ...await page.evaluate(() => window.ps01.finish()), failures: [] };
        report.rows.push(row);
        if (row.active !== expected) row.failures.push('focus');
        if (row.value !== value) row.failures.push('value');
        if (row.diagnostics.length) row.failures.push('diagnostics');
        if (replacement && (row.oldConnected || !row.trace.some(e => e.action === 'rendered' && e.refocus)))
            row.failures.push('missing focused replacement');
        if (!replacement && !transfer && expected !== 'radio' && !row.retained) row.failures.push('retained control');
        if (expected === 'radio' && !await host.evaluate(node =>
            node.querySelector('input[type=radio]:checked') === document.activeElement)) row.failures.push('checked radio');
        const discarded = row.trace.filter(e => e.action === 'discard');
        if (discarded.length !== Number(transfer && report.refocus === 'guard') ||
            discarded.some(e => e.refocus || e.active !== 'outside')) row.failures.push('guard scope');
        if (transfer) {
            if (!row.trace.some(e => e.action === 'release' && e.active === 'outside')) row.failures.push('transfer ordering');
            if (row.selection.join() !== '2,8,backward') row.failures.push('native selection');
        }
        await save('ps01', report);
        console.log(name, row.active, row.failures.join(', '));
    };
    const attr = (name, value) => host.evaluate((node, [key, next]) => node.setAttribute(key, next), [name, value]);
    const press = key => page.keyboard.press(key);
    await check('open dropdown', () => press('Enter'), 'combobox', 'ada');
    await expect(combo).toHaveAttribute('aria-expanded', 'true');
    await check('escape dropdown', () => press('Escape'), 'combobox', 'ada');
    await expect(combo).toHaveAttribute('aria-expanded', 'false');
    await check('dropdown to list', () => attr('size', 4), 'listbox', 'ada', true);
    await check('list End', () => press('End'), 'listbox', 'grace');
    await check('list Home', () => press('Home'), 'listbox', 'ada');
    await check('list to dropdown', () => attr('size', 1), 'combobox', 'ada', true);
    await check('dropdown to radios', () => attr('radio-threshold', 7), 'radio', 'ada', true);
    // Establish a known starting control even if the preceding focus check failed.
    await host.locator('input[type=radio]:checked').focus();
    await check('native radio arrow', () => press('ArrowDown'), 'radio', 'grace');
    await check('radios to dropdown', () => attr('radio-threshold', 0), 'combobox', 'grace', true);
    await check('dropdown to list again', () => attr('size', 4), 'listbox', 'grace', true);
    for (const method of ['Tab', 'pointer']) {
        await list.focus();
        await check(method, async () => {
            await press(method === 'Tab' ? 'Home' : 'End');
            await page.waitForFunction(() => window.ps01.held(), null, { timeout: 5000 });
            if (method === 'Tab') await press('Tab');
            else await outside.click();
            await expect(outside).toBeFocused();
            await page.evaluate(() => window.ps01.release());
        }, 'outside', method === 'Tab' ? 'ada' : 'grace', false, true);
    }
    const failures = report.rows.filter(row => row.failures.length);
    assert.equal(failures.length, 0, failures.length + ' failing refocus controls of ' + report.rows.length);
}
