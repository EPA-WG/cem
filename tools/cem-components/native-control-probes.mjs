import { chromium, firefox } from 'playwright';

// Evaluation evidence only: native platform behavior, not CEM or spoken-AT acceptance.
const reports = [];
for (const [name, engine] of Object.entries({ chromium, firefox })) {
    const browser = await engine.launch();
    try {
        const page = await browser.newPage();
        await page.setContent(`<!doctype html><html lang="en"><title>Native control probes</title>
            <details><summary disabled>Disclosure</summary><input aria-label="Draft" value="retained"></details>
            <h3><button type="button">Native heading</button></h3>
            <div role="heading" aria-level="3"><button type="button">ARIA heading</button></div>
            <form><label>Setting<input type="checkbox" switch role="switch" name="setting" value="yes" checked></label></form>
            <progress aria-label="Progress"></progress></html>`);
        const support = await page.evaluate(() => ({
            switch: 'switch' in HTMLInputElement.prototype,
            detailsName: 'name' in HTMLDetailsElement.prototype,
            detailsContent: CSS.supports('selector(::details-content)'),
            typedAttr: CSS.supports('width: attr(value type(<number>))'),
            borderArea: CSS.supports('background-clip: border-area'),
        }));
        const summary = page.locator('summary');
        await summary.focus(); await page.keyboard.press('Enter');
        const disclosure = await page.evaluate(async () => {
            const details = document.querySelector('details');
            const input = details.querySelector('input');
            const disabledSummaryStillOpens = details.open;
            // Wait for this activation's queued toggle before observing programmatic changes.
            await new Promise(resolve => setTimeout(resolve, 0));
            const events = [];
            const toggle = event => events.push({ bubbles: event.bubbles, trusted: event.isTrusted });
            details.addEventListener('toggle', toggle);
            details.open = false;
            await new Promise(resolve => details.addEventListener('toggle', resolve, { once: true }));
            const retained = input === details.querySelector('input') && input.value === 'retained';
            details.removeEventListener('toggle', toggle);
            return { disabledSummaryStillOpens, programmaticToggle: events, retained };
        });
        const switchControl = page.getByRole('switch');
        await switchControl.focus(); await page.keyboard.press('Space');
        const switchForm = await page.evaluate(() => {
            const input = document.querySelector('input[type=checkbox]'), form = input.form;
            const afterSpace = { checked: input.checked, values: [...new FormData(form)] };
            form.reset();
            return { afterSpace, afterReset: { checked: input.checked, values: [...new FormData(form)] } };
        });
        const progress = await page.locator('progress').evaluate(node => {
            return [[null, null], ['', ''], ['bad', '0'], ['5', '0'], ['12px', '100'], ['0x10', '100'], ['120', '80'], ['3', '12']].map(([value, max]) => {
                for (const [key, val] of Object.entries({ value, max })) {
                    if (val === null) node.removeAttribute(key); else node.setAttribute(key, val);
                }
                return { authoredValue: value, authoredMax: max, value: node.value, max: node.max, position: node.position };
            });
        });
        reports.push({ browser: name, version: browser.version(), support, disclosure, switchForm, progress,
            headingSnapshot: await page.locator('h3,[role=heading]').all().then(nodes => Promise.all(nodes.map(node => node.ariaSnapshot()))) });
    } finally { await browser.close(); }
}
// Explicit JSON report boundary, suitable for archiving alongside the assessment.
console.log(JSON.stringify(reports, null, 2));
