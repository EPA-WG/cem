import assert from 'node:assert/strict';

// A script-free rendered snapshot distinguishes runtime behavior from native
// editing in this layout. This is diagnostic evidence, never a passing retry.
export async function diagnoseNativeTouchEditing(page) {
    const html = await page.content();
    const snapshot = `<base href="${page.url()}">` + html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const results = [];
    for (const variant of ['center', 'left-center', 'mouse', 'no-scroll-padding', 'delayed', 'no-css']) {
        const native = await page.context().newPage();
        try {
            await native.setContent(snapshot);
            await native.waitForLoadState('networkidle');
            assert.equal(await native.evaluate(() => document.scripts.length === 0 && !window.cemPlaygroundRuntime && !customElements.get('cem-field')), true);
            if (variant === 'no-scroll-padding') await native.addStyleTag({ content: 'html { scroll-padding: 0 !important; }' });
            if (variant === 'no-css') await native.evaluate(() => document.querySelectorAll('style,link[rel=stylesheet]').forEach(node => node.remove()));
            const input = native.locator('main input[type=text]').first();
            const textarea = native.getByRole('region', { name: 'Field preview' }).getByRole('textbox');
            const original = await input.inputValue();
            await textarea.tap(); await native.keyboard.press('Control+a'); await native.keyboard.type('initial');
            await native.evaluate(() => {
                window.nativeEditingEvents = [];
                for (const type of ['focusin', 'keydown', 'keypress', 'beforeinput', 'input']) document.addEventListener(type, event => {
                    window.nativeEditingEvents.push({ type, key: event.key, tag: event.target.localName, value: event.target.value });
                }, true);
            });
            await input.scrollIntoViewIfNeeded();
            if (variant === 'mouse') await input.click();
            else await input.tap(variant === 'left-center' ? { position: { x: 20, y: 25 } } : undefined);
            if (variant === 'delayed') await native.waitForTimeout(500);
            const selection = await input.evaluate(node => ({ start: node.selectionStart, end: node.selectionEnd,
                active: node === document.activeElement, anchor: getSelection()?.anchorNode?.parentElement?.localName,
                box: node.getBoundingClientRect().toJSON() }));
            await native.keyboard.press('End'); await native.keyboard.type('x');
            const value = await input.inputValue();
            results.push({ variant, original, value, edited: value === original + 'x', selection,
                events: await native.evaluate(() => window.nativeEditingEvents) });
        } finally { await native.close(); }
    }
    return results;
}
