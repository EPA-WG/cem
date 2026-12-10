import assert from 'node:assert/strict';

export const editorFixtures = ['cem-source-editor', 'cem-source-editor-gallery'];

export async function verifyEditorInteractions(page, fixture, observeState) {
    const checks = [];
    const settle = async () => page.evaluate(async () => {
        for (let round = 0; round < 2; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        }
    });
    const focus = async control => {
        await settle();
        const state = await control.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { label: node.getAttribute("aria-label"), legend: node.closest("cem-demo-element")?.getAttribute("legend"), documentFocused: document.hasFocus(), active: document.activeElement === node, visible: node.matches(':focus-visible'), bounds: r.toJSON(),
                viewport: [innerWidth, innerHeight], fullyVisible: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 };
        });
        checks.push({ focus: state });
        if (observeState) await observeState();
        assert.ok(state.active && state.visible && state.fullyVisible, `editor focus unavailable: ${JSON.stringify(state)}`);
    };
    const traversal = async control => {
        // The final gallery editor wraps to the first page link; reversing there
        // enters browser chrome. Exercise its preceding in-document boundary.
        const last = await control.evaluate(node => node.closest('cem-demo-element')?.getAttribute('legend') === 'Unsupported language');
        return last ? ['Shift+Tab', 'Tab'] : ['Tab', 'Shift+Tab'];
    };
    const tabTo = async control => {
        const [away, back] = await traversal(control);
        await control.focus(); await settle(); await page.keyboard.press(away); await settle();
        await page.keyboard.press(back); await focus(control);
    };
    const value = host => host.evaluate(node => node.value);
    const edit = async (host, mirror) => {
        const control = host.locator('[part=control]');
        const original = await value(host);
        const identity = await control.elementHandle();
        await tabTo(control);
        await page.keyboard.press('Control+a');
        const draft = 'long_source_'.repeat(30) + '\n<b>Literal source</b>';
        await page.keyboard.insertText(draft); await settle();
        assert.equal(await value(host), draft);
        if (mirror) assert.equal(await mirror.inputValue(), draft);
        assert.equal(await control.locator('b').count(), 0, 'source remains literal');
        assert.equal(await control.evaluate((node, old) => node === old, identity), true, 'native editing surface is retained');
        await page.keyboard.press('Control+Home'); await page.keyboard.press('End'); await settle();
        const caret = await control.evaluate(node => {
            const selection = document.getSelection(), range = selection.getRangeAt(0), r = range.getBoundingClientRect(), box = node.getBoundingClientRect();
            return { start: node.selectionStart, end: node.selectionEnd, left: r.left, right: r.right, scrollLeft: node.scrollLeft,
                clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, visible: r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 };
        });
        assert.equal(caret.start, draft.indexOf('\n')); assert.equal(caret.end, caret.start);
        assert.ok(caret.scrollWidth > caret.clientWidth && caret.visible, `long-line caret unavailable: ${JSON.stringify(caret)}`);
        checks.push({ caret });
        if (observeState) await observeState();
        await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!'); await settle();
        const edited = draft.slice(0, -1) + '!'; assert.equal(await value(host), edited);
        if (mirror) assert.equal(await mirror.inputValue(), edited);
        await page.keyboard.press('Control+z'); await settle(); assert.notEqual(await value(host), edited);
        await page.keyboard.press('Control+y'); await settle(); assert.equal(await value(host), edited);
        const markup = await control.innerHTML();
        const [away, back] = await traversal(control);
        await page.keyboard.press(away); await settle(); assert.equal(await value(host), edited);
        const boundary = await control.evaluate(node => {
            const active = document.activeElement, selection = document.getSelection();
            return { leftOriginal: active !== node, editable: active.isContentEditable,
                destination: { tag: active.localName, label: active.getAttribute('aria-label'),
                    legend: active.closest('cem-demo-element')?.getAttribute('legend') },
                originalOwnsSelection: node.contains(selection.anchorNode) && node.contains(selection.focusNode),
                destinationOwnsSelection: active.contains(selection.anchorNode) && active.contains(selection.focusNode) };
        });
        assert.ok(boundary.leftOriginal, 'Tab must leave the original editor');
        if (boundary.editable) {
            assert.ok(boundary.destinationOwnsSelection && !boundary.originalOwnsSelection, 'another editable surface takes the document selection');
        } else assert.ok(boundary.originalOwnsSelection, 'a non-editable boundary must preserve original selection ownership');
        await page.keyboard.press(back); await focus(control);
        const returned = await control.evaluate(node => {
            const selection = document.getSelection();
            return { start: node.selectionStart, end: node.selectionEnd,
                ownsSelection: node.contains(selection.anchorNode) && node.contains(selection.focusNode) };
        });
        assert.ok(returned.ownsSelection, 'return focus restores selection ownership to the original editor');
        assert.equal(await control.innerHTML(), markup, 'focus traversal preserves native editing DOM');
        assert.equal(await control.evaluate((node, old) => node === old, identity), true);
        assert.equal(await value(host), edited);
        if (!boundary.editable) assert.deepEqual([returned.start, returned.end], [edited.length, edited.length], 'non-editable boundary preserves exact caret');
        else {
            assert.ok(Number.isInteger(returned.start) && returned.start >= 0 && returned.start <= edited.length);
            assert.equal(returned.end, returned.start, 'native return provides a collapsed caret');
        }
        // Type at the browser's returned caret without setting or repairing it.
        await page.keyboard.type('X'); await settle();
        const inserted = edited.slice(0, returned.start) + 'X' + edited.slice(returned.end);
        assert.equal(await value(host), inserted);
        if (mirror) assert.equal(await mirror.inputValue(), inserted);
        await page.keyboard.press('Backspace'); await settle(); assert.equal(await value(host), edited);
        if (mirror) assert.equal(await mirror.inputValue(), edited);
        checks.push({ traversal: { away, back, boundary, returned, sourceLength: edited.length, nativeEditAfterReturn: true } });
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
        assert.equal(await value(host), original);
        await page.keyboard.press('Control+Home');
        await identity.dispose();
        checks.push('multiline literal input, retained surface, caret editing, undo/redo, blur persistence and restore');
    };
    if (fixture === 'cem-source-editor') {
        const properties = page.locator('main .properties');
        const host = properties.locator('cem-source-editor');
        const control = host.locator('[part=control]');
        const source = properties.getByRole('textbox', { name: 'value', exact: true });
        const original = await value(host);
        await tabTo(source); await page.keyboard.press('Control+a'); await page.keyboard.insertText('Bound source');
        await page.keyboard.press('Tab'); await settle(); assert.equal(await value(host), 'Bound source');
        await edit(host, source); assert.equal(await source.inputValue(), 'Bound source');
        await tabTo(source); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settle(); assert.equal(await value(host), original);
        for (const name of ['readonly', 'disabled', 'hidden']) {
            const toggle = properties.getByRole('checkbox', { name, exact: true });
            await tabTo(toggle); await page.keyboard.press('Space'); await settle();
            if (name === 'hidden') assert.equal(await host.isVisible(), false);
            else {
                assert.equal(await control.getAttribute(`aria-${name}`), 'true');
                assert.equal(await control.getAttribute('contenteditable'), 'false');
                if (name === 'disabled') assert.equal(await control.getAttribute('tabindex'), '-1');
                else {
                    await tabTo(control); await page.keyboard.type('X'); await settle();
                    assert.equal(await value(host), original);
                    await toggle.focus();
                }
            }
            await page.keyboard.press('Space'); await settle(); assert.equal(await toggle.isChecked(), false);
            checks.push({ mode: name, restored: true });
        }
        assert.equal(await control.getAttribute('contenteditable'), 'plaintext-only');
        await tabTo(control);
    } else {
        const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-source-editor`);
        for (const theme of ['light', 'dark', 'native']) {
            await edit(demo(`${theme} editable source`));
            const readonly = demo(`${theme} readonly source`);
            const before = await value(readonly); await tabTo(readonly.locator('[part=control]'));
            await page.keyboard.type('X'); await settle(); assert.equal(await value(readonly), before);
            assert.equal(await readonly.locator('[part=control]').getAttribute('contenteditable'), 'false');
            const disabled = demo(`${theme} disabled source`).locator('[part=control]');
            assert.equal(await disabled.getAttribute('tabindex'), '-1');
            assert.equal(await disabled.getAttribute('aria-disabled'), 'true');
            checks.push({ theme, readonlyAndDisabled: true });
        }
        for (const legend of ['HTML with nested CSS', 'Incomplete CSS', 'CSS selector query', 'Coloring disabled', 'Unsupported language']) await edit(demo(legend));
        const bounded = demo('Bounded editor and source range');
        await tabTo(bounded.locator('[part=control]'));
        const fit = await bounded.evaluate(node => {
            const outer = node.parentElement.getBoundingClientRect(), control = node.querySelector('[part=control]').getBoundingClientRect();
            return { outer: outer.toJSON(), control: control.toJSON(), contained: control.bottom <= outer.bottom + 1 && control.top >= outer.top - 1 };
        });
        checks.push({ bounded: fit }); assert.ok(fit.contained, `bounded editor overflow: ${JSON.stringify(fit)}`);
        await edit(bounded);
    }
    return checks;
}
