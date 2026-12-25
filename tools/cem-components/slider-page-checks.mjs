import assert from 'node:assert/strict';

// Simulate larger root text separately from the ordinary density measurements.
async function verifyDoubleText(page, pairs) {
    const viewport = page.viewportSize();
    const style = await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    try {
        await page.setViewportSize({ width: 320, height: 900 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        const rows = await pairs.evaluateAll(nodes => nodes.map(node => {
            const [start, end] = [...node.querySelectorAll('input')].map(el => el.getBoundingClientRect());
            const captions = [...node.querySelectorAll('[part~=caption]')];
            return node.clientWidth >= node.scrollWidth && captions.every(el => el.clientWidth >= el.scrollWidth) &&
                captions[0].getBoundingClientRect().bottom <= start.top &&
                start.bottom <= captions[1].getBoundingClientRect().top && captions[1].getBoundingClientRect().bottom <= end.top;
        }));
        assert.ok(rows.length && rows.every(Boolean), 'All split captions fit above their own native controls');
    } finally {
        await style.evaluate(node => node.remove());
        await page.setViewportSize(viewport);
    }
}

// Both native inputs stay on the same rail. At equality, either half must
// remain operable. At a shared endpoint only the inward move is possible.
async function verifySharedTargets(page, slider, start, end) {
    const form = slider.locator('xpath=ancestor::form[1]');
    const before = await form.getAttribute('dir');
    try {
        for (const dir of ['ltr', 'rtl']) {
            await form.evaluate((node, dir) => node.dir = dir, dir);
            for (const [value, move, expected] of [
                [75, () => start.press('End'), ['start', 'end']],
                [100, async () => { await end.press('End'); await start.press('End'); }, ['start', 'start']],
                [0, async () => { await start.press('Home'); await end.press('Home'); }, ['end', 'end']],
            ]) {
                await move();
                const hits = await slider.evaluate(async (host, value) => {
                    const inputs = [...host.querySelectorAll('input')];
                    inputs[0].scrollIntoView({ block: 'center', behavior: 'instant' });
                    await new Promise(requestAnimationFrame);
                    const box = inputs[0].getBoundingClientRect();
                    const rtl = getComputedStyle(inputs[0]).direction === 'rtl';
                    const center = box.left + box.height / 2 + (box.width - box.height) * (rtl ? 100 - value : value) / 100;
                    const quarter = box.height / 4;
                    const y = box.top + box.height / 2;
                    return { values: inputs.map(e => e.valueAsNumber),
                        targets: [-quarter, quarter].map(dx => document.elementFromPoint(center + dx, y)?.slot) };
                }, value);
                assert.deepEqual(hits, { values: [value, value], targets: dir === 'rtl' ? [...expected].reverse() : expected });
            }
            await form.getByRole('button', { name: 'Reset', exact: true }).click();
        }
    } finally {
        await form.evaluate((node, dir) => dir === null ? node.removeAttribute('dir') : node.setAttribute('dir', dir), before);
    }
}

// The gallery switch edits only layout. Exercise the same price controls
// through native keyboard edits, label activation and the real reset button.
async function verifyPriceSwitch(page) {
    const demo = page.locator('cem-demo-element[legend="Native form and reset"] [slot=demo]');
    const toggle = demo.getByRole('checkbox', { name: 'Use separate tracks' });
    const slider = demo.locator('form cem-slider');
    const start = slider.getByRole('slider', { name: 'Minimum price' });
    const end = slider.getByRole('slider', { name: 'Maximum price' });
    await start.waitFor();
    const original = await slider.evaluateHandle(host => ({
        host, form: host.closest('form'), inputs: [...host.querySelectorAll('input')],
    }));
    async function check(split, minimum, maximum) {
        await slider.locator(split ? '[part~=root][data-layout=split]' : '[part~=root]:not([data-layout])').waitFor();
        assert.equal(await toggle.isChecked(), split);
        assert.equal(await slider.getAttribute('layout'), split ? 'split' : null);
        const observed = await slider.evaluate((node, before) => {
            const inputs = [...node.querySelectorAll('input')];
            return {
                retained: node === before.host && inputs.every((input, i) =>
                    input === before.inputs[i] && input.form === before.form),
                defaults: inputs.map(input => input.defaultValue),
                entries: [...new FormData(before.form)],
                tracks: node.querySelectorAll('[part~=track]').length,
            };
        }, original);
        assert.deepEqual(observed, {
            retained: true, defaults: ['25', '75'], entries: [['minimum', minimum], ['maximum', maximum]],
            tracks: split ? 2 : 1,
        });
    }
    await check(false, '25', '75');
    await end.press('End');
    await start.press('End');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await toggle.evaluate(node => node === document.activeElement));
    await page.keyboard.press('Space');
    await check(true, '100', '100');
    assert.ok(await toggle.evaluate(node => node === document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await start.evaluate(node => node === document.activeElement));
    await page.keyboard.press('ArrowLeft');
    await demo.locator('cem-checkbox label').click();
    await check(false, '95', '100');
    await toggle.press('Space');
    await check(true, '95', '100');
    await demo.getByRole('button', { name: 'Reset', exact: true }).click();
    await check(true, '25', '75');
    await verifyDoubleText(page, slider);
    await toggle.press('Space');
    await check(false, '25', '75');
    await verifySharedTargets(page, slider, start, end);
    await check(false, '25', '75');
    await original.dispose();
}

// Run against both repository pages and playgrounds from the installed package.
export async function verifySliderGallery(page, themes) {
    await verifyPriceSwitch(page);
    const pair = '[slot=demo] cem-slider[layout=split]';
    for (const theme of themes) {
        const matrix = page.locator(`[data-gallery-theme="${theme}"]`);
        assert.equal(await matrix.locator('[slot=demo] cem-slider:not([layout]) input[slot=start]').count(), 1);
        const split = matrix.locator(pair);
        await split.locator('[part~=root][data-layout=split]').waitFor();
        assert.deepEqual(await split.locator('[part~=caption]').allTextContents(), ['Minimum price', 'Maximum price']);
        assert.equal(await split.locator('[part~=track]').count(), 2);
        assert.equal(await split.locator('[part~=ticks]:visible').count(), 2);
    }
    const captions = page.locator('cem-demo-element[legend="Localized captions"]');
    assert.equal(await captions.locator('[slot=demo] cem-slider[layout=shared] [part~=track]').count(), 1);
    const french = captions.locator(pair);
    assert.deepEqual(await french.locator('[part~=caption]:visible').allTextContents(), ['Prix minimum', 'Prix maximum']);
    assert.equal(await french.locator('[part~=value]:visible').count(), 0);
    await verifyDoubleText(page, page.locator(pair));
    const form = page.locator('cem-demo-element[legend="Split tracks and reset"] [slot=demo] form');
    const values = () => form.evaluate(node => [...new FormData(node)]);
    const start = form.getByRole('slider', { name: 'Minimum price' });
    await start.press('End');
    assert.deepEqual(await values(), [['minimum', '75'], ['maximum', '75']]);
    await form.getByRole('button', { name: 'Reset prices' }).click();
    assert.deepEqual(await values(), [['minimum', '25'], ['maximum', '75']]);
}

export async function verifySliderLayout(page, host, radio) {
    const captions = host.locator('[part~=caption]');
    assert.equal(await host.getAttribute('layout'), null);
    assert.ok(await page.getByRole('group', { name: 'layout', exact: true }).getByRole('radio', { name: 'absent' }).isChecked());
    await radio('layout', 'shared');
    assert.equal(await host.locator('[part~=track]').count(), 1);
    await radio('layout', 'split');
    assert.deepEqual(await captions.allTextContents(), ['Native value', 'Maximum volume']);
    const endLabel = page.locator('.properties cem-field[label="end-label"] input');
    await endLabel.fill('Native value');
    await host.locator('[data-layout-issue=duplicate]').waitFor();
    assert.equal(await host.getAttribute('layout'), 'split');
    assert.equal(await captions.count(), 0);
    await endLabel.fill('Limite supérieure');
    await host.locator('[data-layout=split]').waitFor();
    assert.deepEqual(await captions.allTextContents(), ['Native value', 'Limite supérieure']);
    assert.deepEqual(await host.locator('input').evaluateAll(nodes => nodes.map(node => node.value)), ['75', '75']);

    const content = page.locator('cem-gallery-page > [part=content]');
    const viewport = page.viewportSize();
    const previous = await content.evaluate(node => [node.dataset.theme, node.dataset.cemDensity]);
    try {
        for (const width of [320, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']) {
                for (const density of ['normal', 'compact', 'super-compact']) {
                    await content.evaluate((node, [theme, density]) => {
                        node.dataset.theme = 'cem-theme-' + theme;
                        node.dataset.cemDensity = density;
                    }, [theme, density]);
                    const result = await host.evaluate(node => {
                        const [first, last] = [...node.querySelectorAll('input')].map(input => input.getBoundingClientRect());
                        const captions = [...node.querySelectorAll('[part~=caption]')];
                        return {
                            heights: [first.height, last.height],
                            separateRows: first.bottom < last.top,
                            fullWidth: first.width === last.width && first.width === node.getBoundingClientRect().width,
                            captionsFit: captions.length === 2 && captions.every(el => el.scrollWidth <= el.clientWidth),
                            overflow: [node.scrollWidth - node.clientWidth, document.documentElement.scrollWidth - innerWidth],
                        };
                    });
                    const height = { normal: 48, compact: 24, 'super-compact': 20 }[density];
                    assert.deepEqual(result, {
                        heights: [height, height], separateRows: true, fullWidth: true, captionsFit: true, overflow: [0, 0],
                    }, `${width} ${theme} ${density}`);
                }
            }
        }
    } finally {
        await content.evaluate((node, previous) => {
            ['theme', 'cemDensity'].forEach((key, index) => {
                if (previous[index] == null) delete node.dataset[key];
                else node.dataset[key] = previous[index];
            });
        }, previous);
        await page.setViewportSize(viewport);
    }
    await verifyDoubleText(page, host);
    await radio('layout', 'absent');
    assert.equal(await host.locator('[part~=track]').count(), 1);
    assert.equal(await host.getAttribute('layout'), null);
}
