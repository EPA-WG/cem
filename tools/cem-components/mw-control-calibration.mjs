// A native-only baseline separates browser traversal preferences from CEM behavior.
export async function calibrate(browser) {
    const page = await browser.newPage();
    try {
        await page.setContent(`<!doctype html><a href="#target">Link</a><button>Button</button>
            <input aria-label="Text"><form><probe-field name="result"></probe-field></form>
            <section id="target" hidden="until-found">Label</section>`);
        const tab = [];
        for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
            await page.keyboard.press(key);
            tab.push(await page.evaluate(() => document.activeElement.localName));
        }
        const formValue = await page.evaluate(() => {
            customElements.define('probe-field', class extends HTMLElement {
                static formAssociated = true;
                connectedCallback() { this.attachInternals().setFormValue('sample'); }
            });
            return new FormData(document.forms[0]).get('result');
        });
        const fragment = await page.evaluate(async () => {
            const target = document.getElementById('target');
            const events = [];
            target.addEventListener('beforematch', event => events.push(event.isTrusted));
            location.hash = 'target';
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            return { events, revealed: !target.hasAttribute('hidden') && target.getBoundingClientRect().height > 0 };
        });
        await page.emulateMedia({ forcedColors: 'active' });
        const emulated = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
        return { tab, formValue, fragment, emulated };
    } finally { await page.close(); }
}

// Trusted keyboard inputs on the existing gallery, without changing focus policy.
export async function galleryControls(page) {
    const trigger = page.locator('header [part=trigger] button').first();
    const active = () => page.evaluate(() => {
        const e = document.activeElement;
        return { name: e.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 32),
            role: e.getAttribute('role'), menu: !!e.closest(':popover-open') };
    });
    const menu = [];
    for (const key of ['Enter', 'Space']) {
        await trigger.press(key);
        await page.waitForFunction(() => document.activeElement.closest(':popover-open') !== null);
        const entry = await active();
        await page.keyboard.press('ArrowDown');
        const next = await active();
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.querySelector(':popover-open'));
        menu.push({ key, entry, next, returned: await trigger.evaluate(e => e === document.activeElement) });
    }
    const form = page.locator('#split-form form');
    const lower = form.locator('[name=minimum]'), upper = form.locator('[name=maximum]');
    const prices = () => form.evaluate(e => [...new FormData(e).values()]);
    const values = [await prices()];
    await lower.press('End');
    values.push(await prices());
    const rectangles = await Promise.all([lower.boundingBox(), upper.boundingBox()]);
    await page.keyboard.press('Tab');
    const tabToUpper = await upper.evaluate(e => e === document.activeElement);
    await upper.press('ArrowRight');
    values.push(await prices());
    await form.getByRole('button', { name: 'Reset prices' }).press('Enter');
    values.push(await prices());
    return { menu, values, rectangles, tabToUpper };
}

// Check the initially absent slice before the first explicit radio change.
export async function editorHighlight(page) {
    const properties = page.locator('main .properties');
    const editor = properties.locator('cem-source-editor');
    const field = editor.locator('pre[part=control]');
    const original = await field.elementHandle();
    const rows = [];
    try {
        for (const label of [null, 'Plain source', 'Color automatically']) {
            if (label) {
                await properties.getByRole('radio', { name: label, exact: true }).press('Space');
                await properties.locator('cem-source-editor[highlight="' + (label === 'Plain source' ? 'off' : 'auto') + '"]').waitFor();
            }
            rows.push(await editor.evaluate(async (node, original) => {
                const runtime = window.cemPlaygroundRuntime;
                const owner = node.closest('.properties');
                await runtime.whenRenderSettled(node);
                const radios = [...owner.querySelectorAll('cem-radio[name=highlight] input')];
                return {
                    highlight: node.getAttribute('highlight'), checked: radios.map(r => r.checked),
                    retained: original === node.querySelector('pre[part=control]'), text: original.textContent,
                    errors: [...document.querySelectorAll('template[data-cem-island="instance"]')]
                        .flatMap(t => runtime.diagnosticsFor(t.parentElement)).map(d => d.code)
                        .filter(code => code.startsWith('cem.ql.')),
                };
            }, original));
        }
    } finally { await original.dispose(); }
    return rows;
}
