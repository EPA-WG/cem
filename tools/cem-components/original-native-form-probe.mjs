import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Separate native form evidence; never replace the original pointer sequence.
export async function verifyOriginalNativeForm(page, fixture, hasTouch) {
    assert.equal(fixture, 'cem-action-gallery');
    const scope = page.locator('cem-demo-element[legend="Native forms"] [slot=demo]');
    const form = scope.locator('form'), input = scope.getByRole('textbox', { name: 'Example title', exact: true });
    const submit = scope.getByRole('button', { name: 'Submit', exact: true });
    const reset = scope.getByRole('button', { name: 'Reset', exact: true });
    const command = scope.getByRole('button', { name: 'Non-submitting command', exact: true });
    const external = scope.getByRole('button', { name: 'Submit without validation', exact: true });
    const original = await input.inputValue(), checks = [], openStates = [];
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const activate = async target => { await target.scrollIntoViewIfNeeded(); await target[hasTouch ? 'tap' : 'click'](); await settle(); };
    const edit = async value => { await activate(input); await expect(input).toBeFocused(); await page.keyboard.press('Control+a');
        if (value) await page.keyboard.type(value); else await page.keyboard.press('Backspace');
        await expect(input).toHaveValue(value); };
    const events = () => form.evaluate(node => node.formProbe.events);
    // The browser performs the real GET/new-tab submission. Only its response is
    // replaced with a receipt so the new tab does not initialize another gallery.
    const receipt = async route => {
        const request = route.request(), url = new URL(request.url());
        if (request.isNavigationRequest() && ['save', 'external'].includes(url.searchParams.get('intent'))) {
            assert.equal(request.method(), 'GET');
            await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Form receipt</title>' });
        } else await route.fallback();
    };
    const routePattern = '**/cem-action-gallery.html?*';
    await page.context().route(routePattern, receipt);
    try {
        for (const textSpacing of [false, true]) {
            if (textSpacing) { await page.evaluate(installTextSpacing); await settle(); assertSpacing(await page.evaluate(spacingSamples)); }
            await form.evaluate(node => {
                const abort = new AbortController(), events = [];
                node.formProbe = { abort, events };
                for (const type of ['submit', 'reset', 'invalid']) node.addEventListener(type, event => {
                    events.push({ type, trusted: event.isTrusted, submitter: event.submitter?.value });
                }, { capture: true, signal: abort.signal });
            });
            try {
                assert.equal(await external.evaluate(node => node.form === node.closest('[slot=demo]').querySelector('form')), true);
                assert.deepEqual(await external.evaluate(node => [node.type, node.formMethod, node.formEnctype, node.formTarget, node.formNoValidate]),
                    ['submit', 'get', 'application/x-www-form-urlencoded', '_blank', true]);
                await edit('Edited title');
                // DOM and sequential focus order stay aligned after wrapping.
                for (const control of [submit, reset, command, external]) {
                    await page.keyboard.press('Tab'); await expect(control).toBeFocused(); await settle();
                    const visible = await control.evaluate(node => { const r = node.getBoundingClientRect();
                        return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; });
                    assert.equal(visible, true, 'native form keyboard target remains fully visible');
                }
                for (const control of [command, reset, submit, input]) {
                    await page.keyboard.press('Shift+Tab'); await expect(control).toBeFocused();
                }
                const pageCount = page.context().pages().length;
                await activate(command); await expect(input).toHaveValue('Edited title');
                assert.deepEqual(await events(), []); assert.equal(page.context().pages().length, pageCount);
                await activate(reset); await expect(input).toHaveValue(original);
                assert.deepEqual(await events(), [{ type: 'reset', trusted: true, submitter: undefined }]);
                await edit(''); await activate(submit);
                await expect(input).toBeFocused();
                assert.equal(await input.evaluate(node => node.validity.valueMissing), true);
                assert.deepEqual((await events()).map(event => event.type), ['reset', 'invalid']);
                assert.equal(page.context().pages().length, pageCount);
                const submitted = [];
                const submitToNewTab = async (control, title, intent, hash) => {
                    const pending = page.waitForEvent('popup'); await activate(control);
                    const popup = await pending;
                    try {
                        await popup.waitForLoadState('domcontentloaded'); const url = new URL(popup.url());
                        assert.equal(url.origin, new URL(page.url()).origin);
                        assert.equal(url.pathname, new URL(page.url()).pathname);
                        assert.deepEqual([...url.searchParams], [['title', title], ['intent', intent]]);
                        assert.equal(url.hash, hash); submitted.push({ title, intent, hash });
                    } finally { await popup.close(); }
                };
                await edit('Layout & spacing é'); await submitToNewTab(submit, 'Layout & spacing é', 'save', '');
                await edit(''); await submitToNewTab(external, '', 'external', '#gallery-form');
                await activate(reset); await expect(input).toHaveValue(original);
                const captured = await events(); assert.ok(captured.every(event => event.trusted));
                assert.deepEqual(captured.filter(event => event.type === 'submit').map(event => event.submitter), ['save', 'external']);
                assert.equal(captured.filter(event => event.type === 'reset').length, 2);
                assert.equal(captured.filter(event => event.type === 'invalid').length, 1);
                checks.push({ textSpacing, submitted, events: captured, restoredValue: original, keyboardOrder: true });
                const state = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
                assert.ok(state.pageWidth <= state.viewport + 1);
                assert.deepEqual(state.targets.filter(target => target.legend === 'Native forms' && target.spacingConflicts.length), []);
                openStates.push({ state: textSpacing ? 'form restored with text spacing' : 'form restored', ...state });
            } finally {
                await form.evaluate(node => { node.formProbe.abort.abort(); delete node.formProbe; });
                if (textSpacing) { await page.evaluate(() => { window.reflowProbeRestore(); delete window.reflowProbeRestore; }); await settle(); }
            }
        }
    } finally { await page.context().unroute(routePattern, receipt); }
    return { input: hasTouch ? 'native emulated tap and keyboard' : 'native click and keyboard', checks, scrolls: [], openStates };
}
