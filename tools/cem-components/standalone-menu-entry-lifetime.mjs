// Interrupt the same waiting opening before allowing a two-item group to
// arrive. The original binding and menu capability remain in charge.
import assert from 'node:assert/strict';

const interruptions = [
    'dismiss', 'tab', 'blur', 'refocus', 'outside', 'disable', 'keynav-off',
    'replace-trigger', 'replace-panel', 'replace-menu', 'replace-box',
    'reopen', 'reopen-pointer', 'reopen-up', 'preview',
];
export const lifetimeProfiles = ['empty', 'missing'].flatMap(timing =>
    [...interruptions, ...(timing === 'missing' ? ['supersede', 'supersede-none'] : [])]
        .map(policy => ({ timing, policy, inputs: [policy === 'preview' ? 'hover' : 'Enter'] })));

export async function interrupt(page, scenario, launcher) {
    const press = key => page.keyboard.press(key);
    const mark = type => page.evaluate(async type => {
        await window.review.settle();
        window.review.record(type);
    }, type);
    if (scenario === 'preview') await page.evaluate(async () => {
        const { nativePopupBinding } = await import('/packages/cem-elements/dist/lib/native-popup-binding.js');
        nativePopupBinding(window.review.panel).previewBranch();
    });
    await mark('opened');
    if (scenario === 'dismiss' || scenario.startsWith('reopen')) {
        await press('Escape');
        await mark('dismissed');
        if (scenario === 'reopen-pointer') await launcher.click();
        if (scenario === 'reopen') await press('Enter');
        if (scenario === 'reopen-up') await press('ArrowUp');
    }
    if (scenario === 'tab') await press('Tab');
    if (scenario.startsWith('supersede')) {
        if (scenario === 'supersede-none') await page.locator('section').evaluate(host => host.setAttribute('focus-target', 'none'));
        await press('ArrowUp');
    }
    await page.evaluate(async scenario => {
        const { menu, host, trigger, panel, record, settle, first, last } = window.review;
        let { box, menuHost } = window.review;
        const origin = document.activeElement;
        if (scenario === 'blur' || scenario === 'refocus') origin.blur();
        if (scenario === 'refocus') origin.focus();
        if (scenario === 'outside') document.querySelector('[interaction-name=outside]').focus();
        if (scenario === 'disable') host.setAttribute('disabled', '');
        if (scenario === 'keynav-off') menuHost.setAttribute('keynav', 'off');
        if (scenario === 'replace-trigger') {
            // Only authored attributes belong on a fresh launcher.
            const replacement = document.createElement('button');
            replacement.type = 'button';
            replacement.setAttribute('interaction-name', 'launcher');
            replacement.textContent = 'Replacement';
            trigger.replaceWith(replacement);
            replacement.focus();
        }
        if (scenario === 'replace-panel') {
            const replacement = document.createElement('aside');
            replacement.setAttribute('part', 'popup');
            panel.replaceWith(replacement);
            replacement.append(menuHost);
        }
        if (scenario === 'replace-menu') {
            const replacement = menuHost.cloneNode(false);
            menu.disconnected(menuHost);
            menuHost.replaceWith(replacement);
            menuHost = replacement;
            menu.connected(menuHost);
            menu.rendered(menuHost);
        }
        if (!box.isConnected) menuHost.append(box);
        await settle();
        if (scenario === 'replace-box') {
            const replacement = box.cloneNode(false);
            box.replaceWith(replacement);
            box = replacement;
        }
        await settle();
        record('interrupted');
        box.append(first, last);
        await settle();
        record('complete', { arrived: first.isConnected && last.isConnected });
    }, scenario);
}

export function checkLifetime({ events, policy, timing }) {
    const all = type => events.filter(e => e.type === type);
    const opened = all('opened')[0], interrupted = all('interrupted')[0], complete = all('complete')[0];
    const preview = policy === 'preview', reopen = policy.startsWith('reopen');
    const again = reopen || policy === 'supersede';
    const origin = timing === 'empty' && !preview ? 'Options' : 'Open';
    const expected = ['reopen-up', 'supersede'].includes(policy) ? 'Last' : 'First';
    assert.ok(opened.open && complete.arrived);
    assert.equal(opened.active, origin);
    assert.equal(all('click').length, preview ? 0 : 1 + Number(['reopen', 'reopen-pointer'].includes(policy)));
    assert.ok(all('click').every(e => e.trusted && !e.prevented && e.target === 'Open'));
    assert.equal(all('cem-interaction-error').length, 0);
    const steps = events.filter(e => ['deferred', 'cancelled', 'delivering'].includes(e.type));
    assert.deepEqual(steps.map(e => e.type), preview ? [] :
        ['deferred', 'cancelled', ...(again ? ['deferred', 'delivering'] : [])]);
    // Cleanup Escape must never be what finally cancels a stale request.
    assert.ok(steps.every(e => events.indexOf(e) < events.indexOf(complete)));
    if (reopen || policy === 'dismiss') {
        assert.ok(!all('dismissed')[0].open);
        assert.ok(events.indexOf(steps[1]) < events.indexOf(all('dismissed')[0]));
    }
    if (policy === 'tab' || policy === 'dismiss') assert.ok(!complete.open);
    if (policy === 'outside' || policy === 'tab') assert.equal(complete.active, 'Outside');
    if (policy === 'blur') assert.equal(complete.active, 'body');
    if (policy === 'replace-trigger') assert.equal(complete.active, 'Replacement');
    if (policy === 'supersede-none' || preview) assert.equal(complete.active, 'Open');
    if (again) {
        assert.ok(interrupted.open && complete.open);
        // A native click can be consumed after the empty box arrives.
        // The second lookup, not the first opening, determines its origin.
        assert.equal(all('lookup').length, 2);
        const secondOrigin = all('lookup')[1].box ? 'Options' : 'Open';
        assert.equal(steps[2].active, secondOrigin);
        assert.equal(interrupted.active, secondOrigin);
        assert.equal(steps[3].active, secondOrigin);
        assert.equal(complete.active, expected);
        assert.equal(steps.at(-1).target, expected);
    }
    assert.deepEqual(all('focusin').map(e => e.target).filter(t => ['First', 'Last'].includes(t)), again ? [expected] : []);
    assert.ok(!events.at(-1).open);
}
