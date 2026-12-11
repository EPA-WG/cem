import assert from 'node:assert/strict';
import { measureTextReflow } from './text-reflow-measurement.mjs';

export const workspaceFixtures = ['cem-workspace', 'cem-workspace-gallery'];
export async function verifyWorkspaceInteractions(page, fixture, observeState = async () => {}) {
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
            return { tag: node.localName, legend: node.closest('cem-demo-element')?.getAttribute('legend'),
                active: document.activeElement === node, visible: node.matches(':focus-visible'), bounds: r.toJSON(),
                viewport: [innerWidth, innerHeight], fullyVisible: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 };
        });
        checks.push({ focus: state });
        assert.ok(state.active && state.visible && state.fullyVisible, `workspace focus unavailable: ${JSON.stringify(state)}`);
    };
    const enter = async control => {
        // Stay within the document at the final gallery editing stop.
        await control.focus(); await page.keyboard.press('Shift+Tab'); await settle();
        await page.keyboard.press('Tab'); await focus(control);
    };
    const edit = async control => {
        const original = await control.inputValue();
        const identity = await control.elementHandle();
        await enter(control); await page.keyboard.press('Control+a');
        await page.keyboard.insertText('Workspace draft\nSecond line'); await settle();
        assert.equal(await control.inputValue(), 'Workspace draft\nSecond line'); await observeState();
        await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
        const edited = 'Workspace draft\nSecond lin!';
        assert.equal(await control.inputValue(), edited);
        await page.keyboard.press('Control+z'); assert.notEqual(await control.inputValue(), edited);
        await page.keyboard.press('Control+y'); assert.equal(await control.inputValue(), edited);
        await page.keyboard.press('Shift+Tab'); await settle(); await page.keyboard.press('Tab'); await focus(control);
        assert.equal(await control.inputValue(), edited);
        assert.equal(await control.evaluate((node, old) => node === old, identity), true);
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
        assert.equal(await control.inputValue(), original); await identity.dispose();
        checks.push('native multiline editing, deletion, undo/redo, blur persistence and restore');
        await observeState();
    };
    const regions = async (host, layout) => {
        for (const part of ['navigation', 'editor', 'preview', 'tools']) {
            const expected = !((layout === 'browser' && ['preview', 'tools'].includes(part)) || (layout === 'project' && part === 'tools'));
            assert.equal(await host.locator(`:scope > [part=root] > [part~=${part}]`).isVisible(), expected);
        }
        const geometry = await host.evaluate(node => {
            const wrapper = node.closest('.workspace-demo').getBoundingClientRect(), box = node.getBoundingClientRect();
            const regions = [...node.querySelectorAll(':scope > [part=root] > [part~=region]')].filter(n => n.checkVisibility()).map(n => n.getBoundingClientRect());
            return { width: box.width, wrapperWidth: wrapper.width, contained: regions.every(r => r.left >= wrapper.left - 1 && r.right <= wrapper.right + 1 && r.top >= wrapper.top - 1 && r.bottom <= wrapper.bottom + 1) };
        });
        assert.ok(geometry.width > 0 && geometry.width >= geometry.wrapperWidth - 1 && geometry.contained, `workspace layout unavailable: ${JSON.stringify(geometry)}`);
        checks.push({ layout, regions: true, geometry });
        await observeState();
    };
    if (fixture === 'cem-workspace') {
        const properties = page.locator('main .properties'), host = properties.locator('cem-workspace');
        const editor = host.locator('textarea'); const identity = await editor.elementHandle();
        const select = async (name, value) => {
            const control = properties.getByRole('combobox', { name, exact: true });
            await enter(control); await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.getAttribute('aria-expanded'), 'true');
            await observeState();
            await page.keyboard.press('Home'); await settle();
            const options = { layout: ['workbench', 'browser', 'project'], appearance: ['surface', 'flush'], dir: ['ltr', 'rtl'], fit: ['content', 'fill'] }[name];
            const index = options.indexOf(value); assert.ok(index >= 0);
            for (let i = 0; i < index; i++) { await page.keyboard.press('ArrowDown'); await settle(); }
            await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.getAttribute('value'), value);
            assert.equal(await control.getAttribute('aria-expanded'), 'false'); await focus(control); await observeState();
        };
        for (const layout of ['browser', 'project', 'workbench']) {
            await select('layout', layout); await regions(host, layout);
            assert.equal(await editor.evaluate((node, old) => node === old, identity), true);
            await edit(editor);
        }
        for (const [name, values] of [['appearance', ['flush', 'surface']], ['dir', ['rtl', 'ltr']], ['fit', ['fill', 'content']]]) {
            for (const value of values) {
                await select(name, value); assert.equal(await host.getAttribute(name), value);
                await enter(editor);
            }
        }
        for (const name of ['label', 'navigation-label', 'editor-label', 'preview-label', 'tools-label', 'aria-label']) {
            const control = properties.getByRole('textbox', { name, exact: true });
            const original = await control.inputValue(); await enter(control);
            await page.keyboard.press('Control+a'); await page.keyboard.insertText('Updated workspace label');
            await page.keyboard.press('Tab'); await settle();
            assert.equal(await host.getAttribute(name), 'Updated workspace label');
            await observeState();
            await enter(control); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
            await page.keyboard.press('Tab'); await settle(); assert.equal(await host.getAttribute(name), original);
        }
        const hidden = properties.getByRole('checkbox', { name: 'hidden', exact: true });
        await enter(hidden); await page.keyboard.press('Space'); await settle(); assert.equal(await host.isVisible(), false); await observeState();
        await page.keyboard.press('Space'); await settle(); assert.equal(await host.isVisible(), true); await observeState();
        assert.equal(await editor.evaluate((node, old) => node === old, identity), true); await identity.dispose();
        await enter(editor);
    } else {
        const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-workspace`);
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'native']) {
            const host = demo(`${theme} workspace`); await regions(host, 'workbench'); await edit(host.locator('textarea'));
        }
        for (const [legend, layout] of [['Bounded desktop workspace', 'workbench'], ['Independent project preview', 'project']]) {
            const host = demo(legend); await regions(host, layout); await edit(host.locator('textarea'));
        }
        await regions(demo('Accessible headings'), 'workbench');
        await regions(demo('Folder browser'), 'browser'); await regions(demo('Flush compact workspace'), 'project');
        const action = demo('light workspace').locator('button[title="Open in separate window"]');
        await enter(action); await page.keyboard.press('Enter'); await focus(action); await observeState();
        checks.push('projected preview action accepts native keyboard activation; no application command is authored');
    }
    const measured = await page.evaluate(measureTextReflow, { mode: 'workspace-interactions', fixture });
    const clipped = measured.clippedText.filter(row => row.category !== 'source/code');
    const edges = measured.textEdges.filter(row => row.category !== 'source/code');
    assert.equal(clipped.length, 0, `workspace clipping: ${JSON.stringify(clipped.slice(0, 5))}`);
    assert.equal(edges.length, 0, `workspace text edges: ${JSON.stringify(edges.slice(0, 5))}`);
    checks.push({ clipping: 0, textEdges: 0 });
    return checks;
}
