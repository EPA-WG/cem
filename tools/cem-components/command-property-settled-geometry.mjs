import assert from 'node:assert/strict';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Synthetic property changes isolate projection geometry. This evidence does not
// replace native input acceptance or alter the pointer helper's timing.
export async function measureCommandPropertySettledGeometry(page, fixture, density, retain) {
    const preview = page.locator(`main .preview ${fixture}`).first();
    const properties = page.locator('main .properties');
    const field = properties.getByRole('textbox', { name: fixture === 'cem-action' ? 'Label' : 'label', exact: true });
    const original = await field.inputValue();
    const states = [];
    const settle = () => page.evaluate(async () => {
        for (let round = 0; round < 3; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        }
    });
    const snapshot = () => preview.evaluate(host => {
        const control = host.querySelector('button,a');
        const rect = control.getBoundingClientRect();
        const attrs = node => Object.fromEntries([...node.attributes]
            .filter(attr => !attr.name.startsWith('data-')).map(attr => [attr.name, attr.value]));
        return { width: rect.width, height: rect.height, host: attrs(host),
            icon: host.querySelector('cem-icon') ? attrs(host.querySelector('cem-icon')) : null,
            density: document.querySelector('cem-gallery-page > [part=content]').getAttribute('data-cem-density'),
            zone: getComputedStyle(control).getPropertyValue('--cem-coupling-zone-min').trim() };
    });
    const observe = async state => {
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const immediate = await snapshot();
        await settle();
        const settled = await snapshot();
        const measurement = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        states.push({ state, immediate, settled, measurement });
        await retain(states);
        assert.equal(settled.density, density);
        if (density === 'super-compact') assert.equal(settled.zone, '0px');
        assert.ok(measurement.pageWidth <= measurement.viewport + 1, 'settled document overflow');
        assert.deepEqual(measurement.targets.filter(target => target.spacingConflicts.length), [], 'settled target spacing');
        return settled;
    };
    const compare = (actual, expected) => {
        assert.deepEqual(actual.host, expected.host, 'restored preview attributes');
        assert.deepEqual(actual.icon, expected.icon, 'restored nested icon attributes');
        assert.ok(Math.abs(actual.width - expected.width) < .1 && Math.abs(actual.height - expected.height) < .1,
            `Settled restoration dimensions: ${JSON.stringify({ actual, expected })}`);
    };
    const authored = await observe('authored initial');
    await field.fill('Pointer command'); await field.dispatchEvent('change');
    const edited = await observe('label edited');
    assert.equal(edited.host.label, 'Pointer command');
    for (const group of await properties.locator('fieldset').all()) {
        const radios = group.locator('input[type=radio]');
        const initial = await radios.evaluateAll(nodes => nodes.findIndex(node => node.checked));
        assert.ok(initial === 0 || initial === 1);
        const legend = (await group.locator('legend').innerText()).toLowerCase();
        for (const [index, state] of [[initial === 0 ? 1 : 0, 'changed'], [initial, 'restored']]) {
            await radios.nth(index).evaluate(node => {
                node.checked = true;
                node.dispatchEvent(new Event('change', { bubbles: true }));
            });
            const result = await observe(`${legend} ${state}`);
            if (state === 'restored') compare(result, edited);
        }
    }
    await field.fill(original); await field.dispatchEvent('change');
    compare(await observe('authored state restored'), authored);
    return { evidence: 'synthetic property changes; separate settled geometry only', states };
}
