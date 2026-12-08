import { verifySheetDemoForm } from './sheet-demo-form-probe.mjs';
import assert from 'node:assert/strict';
import { measureIconFonts } from './icon-font-probes.mjs';

export const familyComponents = ['field', 'text-field', 'textarea', 'checkbox', 'radio', 'switch', 'select', 'autocomplete', 'dialog', 'dialog-shell', 'tooltip', 'fieldset', 'list', 'suggestions', 'datepicker', 'timepicker', 'slider', 'nav', 'tabs', 'stepper', 'tree', 'accordion', 'expansion', 'dropdown', 'table', 'sort-header', 'paginator', 'chip', 'app-bar', 'sheet', 'card', 'badge', 'alert', 'progress', 'progress-spinner', 'skeleton', 'recovery-status', 'toast', 'stack', 'grid', 'divider', 'text', 'icon', 'avatar', 'surface', 'media-preview', 'data-view', 'tab', 'step', 'tree-item', 'option', 'option-group', 'theme-switch'];
export const familyFixtures = familyComponents.flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export async function verifyFamilyInteractions(page, fixture, nativePointer, observeOpen) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const checks = [];
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    let settleRoot = null;
    const settle = async () => {
        await page.evaluate(async root => {
            for (let round = 0; round < 2; round++) {
                await Promise.all([...(root ?? document).querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => requestAnimationFrame(done));
            }
        }, settleRoot);
    };
    const focus = async control => {
        await settle();
        const state = await control.evaluate(node => { const r = node.getBoundingClientRect(); return {
            name: node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 60), tag: node.tagName,
            active: document.activeElement === node, focusVisible: node.matches(':focus-visible'), bounds: r.toJSON(),
            viewport: [innerWidth, innerHeight], fullyVisible: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1,
            intersects: r.bottom > 0 && r.top < innerHeight && r.left >= -1 && r.right <= innerWidth + 1 }; });
        checks.push({ focus: state });
        let diagnostics;
        if (process.argv.includes('--focus-diagnostics') && !state.fullyVisible) {
            const inspect = () => control.evaluate(node => ({
                control: node.outerHTML, labels: [...(node.labels ?? [])].map(label => label.textContent),
                scroll: [scrollX, scrollY], active: document.activeElement === node,
                bounds: node.getBoundingClientRect().toJSON(),
                ancestors: (() => { const rows = []; for (let parent = node.parentElement; parent; parent = parent.parentElement) {
                    const css = getComputedStyle(parent); rows.push({ tag: parent.localName, part: parent.getAttribute('part'),
                        overflow: [css.overflowX, css.overflowY], scrollBehavior: css.scrollBehavior,
                        scrollTop: parent.scrollTop, bounds: parent.getBoundingClientRect().toJSON() });
                } return rows; })(),
            }));
            const initial = await inspect(); await page.waitForTimeout(100); const after100 = await inspect();
            await page.waitForTimeout(400); const after500 = await inspect();
            diagnostics = { initial, after100, after500 };
            checks.push({ focusDiagnostics: diagnostics });
        }
        assert.ok(state.active && state.focusVisible && state.fullyVisible, `unavailable focus: ${JSON.stringify({ ...state, observation: checks.length, diagnostics })}`);
    };
    const tabTo = async control => {
        await control.focus(); await settle();
        await page.keyboard.press('Tab'); await settle();
        await page.keyboard.press('Shift+Tab'); await focus(control);
    };
    const edit = async (control, multiline = false) => {
        const original = await control.inputValue();
        await tabTo(control); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged draft');
        if (multiline) { await page.keyboard.press('Enter'); await page.keyboard.type('Second line'); }
        const expected = multiline ? 'Enlarged draft\nSecond line' : 'Enlarged draft';
        await page.keyboard.press('Tab'); await settle(); assert.equal(await control.inputValue(), expected);
        await page.keyboard.press('Shift+Tab'); await focus(control);
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
        assert.equal(await control.inputValue(), original); checks.push('keyboard edit, blur persistence, reverse Tab, restore');
    };
    const passiveContent = async roots => {
        const states = await roots.evaluateAll(nodes => nodes.map(node => {
            const r = node.getBoundingClientRect();
            const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), boxes = [];
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                const range = document.createRange(); range.selectNodeContents(walker.currentNode);
                boxes.push(...range.getClientRects());
            }
            return { text: node.textContent.trim(), role: node.getAttribute('role'), tone: node.getAttribute('data-tone'),
                passive: !node.querySelector('button,input,select,textarea,a[href],[tabindex]') && !node.hasAttribute('tabindex'),
                contained: boxes.every(b => b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1),
                inline: getComputedStyle(node).display === 'inline', width: node.clientWidth, scroll: node.scrollWidth };
        }));
        assert.ok(states.length);
        assert.ok(states.every(s => s.passive && s.contained && (s.inline || s.scroll <= s.width + 1)), `passive content: ${JSON.stringify(states)}`);
        checks.push({ passiveContent: states });
        return states;
    };
    if (['tab', 'step', 'tree-item', 'option', 'option-group'].includes(name)) {
        const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:not([hidden])`)
            : page.locator(`main .properties cem-${name}`).first();
        const inspect = async () => {
            await passiveContent(hosts.locator(':scope > [part=root]'));
            const states = await hosts.evaluateAll(nodes => nodes.map(host => {
                const root = host.querySelector('[part=root]'), r = root.getBoundingClientRect();
                return { role: root.getAttribute('role'), hostRole: host.getAttribute('role'), tab: root.getAttribute('tabindex'),
                    hostTab: host.getAttribute('tabindex'), text: root.textContent.trim(), direction: getComputedStyle(root).direction,
                    contained: r.left >= -1 && r.right <= innerWidth + 1 };
            }));
            for (const state of states) {
                assert.equal(state.role, null); assert.equal(state.hostRole, null);
                assert.equal(state.tab, null); assert.equal(state.hostTab, null); assert.ok(state.contained);
            }
            checks.push({ payloads: states });
        };
        await inspect();
        if (!gallery) {
            const field = page.getByRole('textbox', { name: 'label', exact: true }), original = await field.inputValue();
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged payload');
            await page.keyboard.press('Tab'); await settle(); assert.equal(await hosts.getAttribute('label'), 'Enlarged payload');
            await page.keyboard.press('Shift+Tab'); await focus(field); await page.keyboard.press('Control+a');
            await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
            assert.equal(await hosts.getAttribute('label'), original);
            const content = page.getByRole('group', { name: 'content', exact: true });
            await tabTo(content.getByRole('radio', { name: 'fallback', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
            await focus(content.getByRole('radio', { name: 'projected', exact: true }));
            if (name === 'tree-item') assert.equal(await hosts.locator('cem-tree-item[label="Child node"]').count(), 1);
            else if (name === 'option-group') assert.equal(await hosts.locator('cem-option').innerText(), 'Child option');
            else assert.equal(await hosts.locator('strong').innerText(), 'Projected content');
            await inspect();
            for (const property of name === 'step' ? ['disabled','completed','optional','editable','invalid'] : name === 'tree-item' ? ['disabled','expandable','loading'] : name === 'option' ? ['selected', 'disabled'] : ['disabled']) {
                const group = page.getByRole('group', { name: property, exact: true });
                await tabTo(group.getByRole('radio', { name: 'absent', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
                await focus(group.getByRole('radio', { name: 'present', exact: true })); assert.notEqual(await hosts.getAttribute(property), null); await inspect();
                await page.keyboard.press('ArrowUp'); await settle(); await focus(group.getByRole('radio', { name: 'absent', exact: true }));
                assert.equal(await hosts.getAttribute(property), null);
            }
            const dir = page.getByRole('group', { name: 'dir', exact: true });
            await tabTo(dir.getByRole('radio', { name: 'ltr', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
            await focus(dir.getByRole('radio', { name: 'rtl', exact: true })); assert.equal(await hosts.getAttribute('dir'), 'rtl'); await inspect();
            await page.keyboard.press('ArrowUp'); await settle(); await focus(dir.getByRole('radio', { name: 'ltr', exact: true }));
            await tabTo(content.getByRole('radio', { name: 'projected', exact: true })); await page.keyboard.press('ArrowUp'); await settle();
            await focus(content.getByRole('radio', { name: 'fallback', exact: true })); assert.equal((await hosts.locator(':scope > [part=root]').textContent()).trim(), '');
        } else if (['option', 'option-group'].includes(name)) {
            const owners = page.locator('cem-demo-element [slot=demo] cem-select');
            assert.equal(await owners.count(), 5);
            for (let index = 0; index < await owners.count(); index++) {
                const owner = owners.nth(index), control = owner.getByRole('listbox');
                const options = owner.getByRole('option');
                assert.equal(await options.count(), 2);
                assert.equal(await options.nth(1).getAttribute('aria-disabled'), 'true');
                if (name === 'option-group') assert.equal(await owner.getByRole('group', { name: 'Group', exact: true }).count(), 1);
                await tabTo(control);
                await page.keyboard.press('Home'); await settle();
                await page.keyboard.press('End'); await focus(control);
                const active = await control.evaluate(node => document.getElementById(node.getAttribute('aria-activedescendant'))?.textContent.trim());
                assert.equal(active, 'One');
                // Persistent single-select choices commit on navigation. Space is a
                // multi-select toggle; here its native default would scroll the page.
                assert.equal(await options.first().getAttribute('aria-selected'), 'true');
                checks.push({ choiceOwner: { options: 2, disabledSkipped: true, active } });
            }
        } else {
            const ownerName = name === 'tab' ? 'tabs' : name === 'step' ? 'stepper' : 'tree';
            const owners = page.locator(`cem-demo-element [slot=demo] cem-${ownerName}`);
            const semantics = await owners.evaluateAll((nodes, name) => nodes.map(host => {
                const items = [...host.querySelectorAll(name === 'tab' ? '[part=tab]' : name === 'step' ? '[part=header]' : '[role=treeitem]')];
                return { count: items.length, roles: items.map(n => n.getAttribute('role')), disabled: items.map(n => n.matches(':disabled') || n.getAttribute('aria-disabled') === 'true'),
                    width: host.getBoundingClientRect().width, contained: host.getBoundingClientRect().right <= innerWidth + 1 };
            }), name);
            assert.equal(semantics.length, 5);
            for (const state of semantics) { assert.equal(state.count, 2); assert.ok(state.contained && state.width > 0);
                if (name !== 'step') { assert.deepEqual(state.disabled, [false, true]); assert.deepEqual(state.roles, [name === 'tab' ? 'tab' : 'treeitem', name === 'tab' ? 'tab' : 'treeitem']); } }
            checks.push({ payloadOwners: semantics });
            const owner = demo('light variation matrix').locator(`cem-${ownerName}`);
            if (name === 'tab') {
                const tabs = owner.getByRole('tab'); const first = tabs.first();
                await tabTo(first); await page.keyboard.press('ArrowRight'); await focus(first);
                assert.equal(await tabs.nth(1).isDisabled(), true); await page.keyboard.press('Space'); await settle();
                assert.equal(await first.getAttribute('aria-selected'), 'true');
                await edit(owner.getByRole('textbox', { name: 'Draft', exact: true }));
            } else if (name === 'step') {
                const headers = owner.locator('[part=header]'), first = headers.first(), second = headers.nth(1);
                await tabTo(first); await page.keyboard.press('ArrowRight'); await focus(second);
                assert.equal(await first.getAttribute('aria-current'), 'step');
                await page.keyboard.press('Enter'); await settle(); assert.equal(await second.getAttribute('aria-current'), 'step');
                assert.equal(await owner.locator('[part=panel]:visible').innerText(), 'Optional');
                await page.keyboard.press('Home'); await focus(first); assert.equal(await first.getAttribute('aria-disabled'), 'true');
                await page.keyboard.press('Space'); await settle(); assert.equal(await second.getAttribute('aria-current'), 'step');
                // The completed first step is deliberately not editable. Reset through the owner's public selection API.
                await owner.evaluate(node => { node.selectedIndex = 0; }); await settle();
                assert.equal(await first.getAttribute('aria-current'), 'step');
                assert.equal(await owner.locator('[part=panel]:visible').innerText(), 'Complete');
                const reachable = [];
                for (let index = 0; index < await owners.count(); index++) {
                    const sample = owners.nth(index), buttons = sample.locator('[part=header]');
                    await tabTo(buttons.first());
                    for (const [key, button] of [['End', buttons.last()], ['Home', buttons.first()]]) {
                        await page.keyboard.press(key); await focus(button);
                        const state = await button.evaluate(node => {
                            const port = node.closest('[part=steps]'), p = port.getBoundingClientRect(), style = getComputedStyle(port);
                            const range = document.createRange(); range.selectNodeContents(node.querySelector('[part=status]'));
                            const r = range.getBoundingClientRect();
                            return { text: range.toString(), width: port.clientWidth, scroll: port.scrollWidth,
                                contained: r.left >= p.left + (parseFloat(style.scrollPaddingLeft) || 0) - 1 &&
                                    r.right <= p.right - (parseFloat(style.scrollPaddingRight) || 0) + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1 };
                        });
                        assert.ok(state.contained, `step status outside header scrollport: ${JSON.stringify(state)}`); reachable.push(state);
                    }
                    assert.equal(await buttons.first().getAttribute('aria-current'), 'step');
                }
                checks.push({ payloadHeaderScroll: reachable });
            } else {
                const branch = owner.getByRole('treeitem', { name: 'One', exact: true }), child = owner.getByRole('treeitem', { name: 'Two', exact: true });
                await tabTo(branch); await page.keyboard.press('ArrowDown'); await focus(branch);
                assert.equal(await child.getAttribute('aria-disabled'), 'true'); assert.equal(await child.isDisabled(), true);
                await page.keyboard.press('End'); await focus(branch); await page.keyboard.press('ArrowLeft'); await settle();
                assert.equal(await branch.getAttribute('aria-expanded'), 'false');
                await page.keyboard.press('Space'); await settle(); assert.equal(await branch.getAttribute('aria-expanded'), 'true');
            }
        }
        await inspect(); checks.push('passive payload semantics, native property edits and consuming-owner keyboard behavior; restore');
    } else if (name === 'theme-switch') {
        const scopes = await page.locator('cem-gallery-page > [part=content] cem-theme-switch:not([hidden])').evaluateAll(nodes => nodes.map(host => {
            const trigger = host.querySelector('[part=trigger] button'), rect = trigger.getBoundingClientRect();
            const choices = [...host.querySelectorAll('cem-menu button[role=menuitemradio]')];
            return { theme: host.getAttribute('data-theme'), count: choices.length,
                selected: choices.filter(node => node.getAttribute('aria-checked') === 'true').map(node => node.closest('cem-icon-button').getAttribute('value')),
                label: trigger.getAttribute('aria-label'), width: rect.width, height: rect.height,
                contained: rect.left >= -1 && rect.right <= innerWidth + 1 };
        }));
        assert.equal(scopes.length, gallery ? 38 : 1);
        for (const scope of scopes) {
            assert.equal(scope.count, 6); assert.deepEqual(scope.selected, [scope.theme]);
            assert.equal(scope.label, 'Change theme'); assert.ok(scope.contained && scope.width > 0 && scope.height > 0);
        }
        checks.push({ themeScopes: scopes });
        const hosts = gallery ? page.locator('cem-demo-element [slot=demo] cem-theme-switch:not([hidden])') : page.locator('main cem-theme-switch');
        assert.equal(await hosts.count(), gallery ? 2 : 1);
        for (let index = 0; index < await hosts.count(); index++) {
            const host = hosts.nth(index), trigger = host.locator('[part=trigger] button');
            // Startup settles the whole gallery. Each independent theme key updates only this scope.
            settleRoot = await host.elementHandle();
            const original = await host.getAttribute('data-theme'), field = host.locator('input');
            const input = await field.count() ? await field.elementHandle() : null;
            const originalInput = input ? await field.inputValue() : null;
            if (input) {
                await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged draft');
                await page.keyboard.press('Tab'); await settle();
            }
            const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
            for (const [choice, mode] of themes.entries()) {
                await tabTo(trigger); await page.keyboard.press('Enter'); await settle();
                assert.equal(await trigger.getAttribute('aria-expanded'), 'true', `theme menu opens for ${mode}`);
                await page.keyboard.press('Home'); await settle();
                for (let step = 0; step < choice; step++) { await page.keyboard.press('ArrowDown'); await settle(); }
                const item = host.locator(`cem-icon-button[value="cem-theme-${mode}"] button`);
                await focus(item); await page.keyboard.press(choice % 2 ? 'Space' : 'Enter'); await settle();
                assert.equal(await host.getAttribute('data-theme'), `cem-theme-${mode}`);
                // Theme selection renders the nested action after its owning scope.
                await host.locator(`cem-icon-button[value="cem-theme-${mode}"] button[aria-checked=true]`).waitFor({ state: 'attached' });
                assert.equal(await item.getAttribute('aria-checked'), 'true', `theme selected ${mode}`);
                assert.equal(await trigger.getAttribute('aria-expanded'), 'false'); await focus(trigger);
                assert.equal(await host.evaluate(node => localStorage.getItem(node.getAttribute('storage-key'))), `cem-theme-${mode}`);
                if (input) { assert.ok(await field.evaluate((node, original) => node === original, input)); assert.equal(await field.inputValue(), 'Enlarged draft'); }
                checks.push({ themeSelection: { mode, retained: !!input } });
            }
            // Restore via the same keyboard path, including the authored initial mode.
            await tabTo(trigger); await page.keyboard.press('Enter'); await settle(); await page.keyboard.press('Home'); await settle();
            for (let step = 0; step < themes.indexOf(original.replace('cem-theme-', '')); step++) { await page.keyboard.press('ArrowDown'); await settle(); }
            await page.keyboard.press('Enter'); await settle(); assert.equal(await host.getAttribute('data-theme'), original);
            await page.keyboard.press('Space'); await settle(); await page.keyboard.press('Escape'); await settle();
            assert.equal(await trigger.getAttribute('aria-expanded'), 'false'); await focus(trigger);
            if (input) { await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(originalInput); await page.keyboard.press('Tab'); await settle(); }
            // Keep storage aligned with the live binding; the browser profile is isolated.
            assert.equal(await host.evaluate(node => localStorage.getItem(node.getAttribute('storage-key'))), original);
            await settleRoot.dispose(); settleRoot = null;
        }
        checks.push('six keyboard theme selections, stored values, retained input identity, Escape return and restore');
    } else if (['surface', 'media-preview', 'data-view'].includes(name)) {
        const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:visible`) : page.locator(`main cem-${name}`);
        const inspect = async () => {
            const states = await hosts.evaluateAll(nodes => nodes.map(host => {
                const root = host.querySelector('[part=root]'), r = root.getBoundingClientRect();
                const scroll = root.querySelector('[part=scroll], [part=text]');
                return { label: root.getAttribute('aria-label'), expectedLabel: host.getAttribute('aria-label') ?? host.getAttribute('label') ?? (host.localName === 'cem-media-preview' ? 'Media preview' : host.localName === 'cem-data-view' ? 'Data' : null),
                    tag: root.localName, role: root.getAttribute('role'), state: root.getAttribute('data-state'), busy: root.getAttribute('aria-busy'),
                    expectedState: host.hasAttribute('busy') ? 'loading' : host.hasAttribute('empty') ? 'empty' : null,
                    mode: host.getAttribute('mode') || 'media', text: root.textContent.trim(),
                    contained: r.left >= -1 && r.right <= innerWidth + 1 && root.scrollWidth <= root.clientWidth + 1,
                    width: r.width, height: r.height, scrollRole: scroll?.getAttribute('role'), scrollLabel: scroll?.getAttribute('aria-label'),
                    scrollTabindex: scroll?.getAttribute('tabindex'), scrollWidth: scroll?.scrollWidth, scrollClient: scroll?.clientWidth,
                    frames: [...root.querySelectorAll('iframe')].map(f => ({title: f.title, sandbox: f.getAttribute('sandbox'),
                        width: f.getBoundingClientRect().width, contained: f.getBoundingClientRect().right <= r.right + 1})) };
            }));
            assert.ok(states.length);
            for (const state of states) {
                assert.ok(state.contained && state.width > 0 && state.height > 0, `preview layout: ${JSON.stringify(state)}`);
                assert.equal(state.label, state.expectedLabel);
                if (name === 'surface') {
                    assert.equal(state.tag, 'section'); assert.equal(state.state, state.expectedState);
                    assert.equal(state.busy, state.expectedState === 'loading' ? 'true' : null);
                } else if (name === 'data-view') {
                    assert.equal(state.role, 'group');
                    if (state.scrollRole) { assert.equal(state.scrollRole, 'region'); assert.equal(state.scrollTabindex, '0'); }
                } else {
                    assert.equal(state.tag, 'figure');
                    if (state.mode === 'text') { assert.equal(state.scrollRole, 'region'); assert.equal(state.scrollTabindex, '0'); }
                    for (const frame of state.frames) { assert.ok(frame.contained && frame.width > 0); assert.equal(frame.title, state.label);
                        assert.equal(frame.sandbox, state.mode === 'document' ? '' : 'allow-same-origin'); }
                }
            }
            checks.push({ previewContent: states });
        };
        const scrollAccess = async region => {
            await region.focus(); await settle(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await settle();
            const state = await region.evaluate(node => { const r = node.getBoundingClientRect(); return {
                active: document.activeElement === node, focusVisible: node.matches(':focus-visible'),
                visible: r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight,
                label: node.getAttribute('aria-label'), scrollWidth: node.scrollWidth, clientWidth: node.clientWidth }; });
            assert.ok(state.active && state.focusVisible && state.visible && state.label, `scroll-region focus: ${JSON.stringify(state)}`);
            await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
            await region.evaluate(node => { node.scrollLeft = 0; node.scrollTop = 0; });
            checks.push({ previewScroll: state });
        };
        await inspect();
        if (name === 'surface') {
            if (gallery) {
                await edit(demo('Presence and state precedence').getByRole('textbox', { name: 'Filter', exact: true }).first());
                await edit(demo('Direction and hidden').getByRole('textbox', { name: 'Filter', exact: true }));
            } else {
                const field = hosts.getByRole('textbox', { name: 'Filter', exact: true }), original = await field.inputValue();
                await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged filter'); await page.keyboard.press('Tab'); await settle();
                for (const property of ['empty', 'busy']) {
                    const group = page.getByRole('group', { name: property, exact: true });
                    await tabTo(group.getByRole('radio', { name: 'absent', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
                    await focus(group.getByRole('radio', { name: 'present', exact: true })); assert.ok(await hosts.getAttribute(property) !== null);
                    assert.equal(await field.inputValue(), 'Enlarged filter'); await inspect();
                }
                for (const property of ['busy', 'empty']) {
                    const group = page.getByRole('group', { name: property, exact: true });
                    await tabTo(group.getByRole('radio', { name: 'present', exact: true })); await page.keyboard.press('ArrowUp'); await settle();
                    await focus(group.getByRole('radio', { name: 'absent', exact: true })); assert.equal(await hosts.getAttribute(property), null); await inspect();
                }
                await tabTo(field); assert.equal(await field.inputValue(), 'Enlarged filter');
                await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
                assert.equal(await field.inputValue(), original);
            }
        } else if (name === 'media-preview') {
            if (gallery) {
                await scrollAccess(demo('Literal text and truncation').locator('[part=text]').first());
                const literal = demo('Literal text and truncation').locator('cem-media-preview[mode=text]').first();
                assert.equal(await literal.locator('[part=text]').textContent(), await literal.getAttribute('value'));
                const truncated = demo('Literal text and truncation').locator('cem-media-preview[truncated]');
                assert.equal(await truncated.locator('[part=text]').getAttribute('aria-label'), 'Long result (truncated)');
                const live = demo('Live CEM view').locator('iframe');
                await live.scrollIntoViewIfNeeded();
                const button = live.contentFrame().getByRole('button', { name: 'Try it', exact: true });
                await button.focus(); await page.keyboard.press('Tab');
                // Firefox visits the frame document before its last control on reverse Tab.
                for (let step = 0; step < 2; step++) {
                    await page.keyboard.press('Shift+Tab'); await settle();
                    if (await button.evaluate(node => document.activeElement === node)) break;
                }
                const outer = await live.boundingBox(), viewport = await page.evaluate(() => [innerWidth, innerHeight]);
                assert.ok(outer && outer.x >= -1 && outer.y >= -1 && outer.x + outer.width <= viewport[0] + 1 && outer.y + outer.height <= viewport[1] + 1);
                const frameFocus = await button.evaluate(node => { const r = node.getBoundingClientRect(); return {
                    active: document.activeElement === node, visible: node.matches(':focus-visible'),
                    contained: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
                assert.ok(frameFocus.active && frameFocus.visible && frameFocus.contained, `live preview focus: ${JSON.stringify(frameFocus)}`);
                await page.keyboard.press('Space');
                await live.contentFrame().getByText('Hello from light DOM', { exact: true }).waitFor();
                checks.push({ livePreviewFocus: frameFocus });
            } else {
                const mode = page.getByRole('radiogroup', { name: 'mode', exact: true });
                await tabTo(mode.getByRole('radio', { name: 'media', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
                await focus(mode.getByRole('radio', { name: 'text', exact: true })); assert.equal(await hosts.getAttribute('mode'), 'text'); await inspect();
                await edit(page.getByRole('textbox', { name: 'value', exact: true }), true);
                assert.equal(await hosts.locator('[part=text]').textContent(), await hosts.getAttribute('value'));
                await scrollAccess(hosts.locator('[part=text]'));
                await tabTo(mode.getByRole('radio', { name: 'text', exact: true })); await page.keyboard.press('ArrowDown'); await settle();
                await focus(mode.getByRole('radio', { name: 'document', exact: true })); await inspect();
                await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await settle();
                await focus(mode.getByRole('radio', { name: 'media', exact: true })); assert.equal(await hosts.getAttribute('mode'), 'media');
            }
        } else if (gallery) {
            await scrollAccess(demo('Typed JSON values').locator('[part=scroll]'));
            await scrollAccess(demo('Quoted CSV').locator('[part=scroll]'));
            assert.equal(await demo('Malformed and unsupported input').getByRole('alert').count(), 2);
            assert.ok((await demo('Bounded nested structure').innerText()).includes('Depth limit: 4'));
        } else {
            const field = page.getByRole('textbox', { name: 'Source value', exact: true }), original = await field.inputValue();
            const setSource = async value => { await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(value); await page.keyboard.press('Tab'); await settle(); };
            await setSource('[{"name":"Enlarged draft","score":7}]');
            assert.equal((await hosts.locator('tbody').innerText()).includes('Enlarged draft'), true); await inspect();
            await scrollAccess(hosts.locator('[part=scroll]'));
            await setSource('['); assert.equal(await hosts.getByRole('alert').count(), 1); await inspect();
            await setSource(original); assert.equal(await hosts.getByRole('alert').count(), 0);
            assert.equal(await hosts.locator('tbody tr').count(), 2);
        }
        await inspect(); checks.push('native preview editing/access and authored-state restoration');
    } else if (['text', 'icon', 'avatar'].includes(name)) {
        const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:visible`)
            : name === 'icon' ? page.getByRole('region', { name: 'Icon preview', exact: true }).locator('cem-icon') : page.locator(`main cem-${name}`);
        const inspect = async () => {
            const states = await hosts.evaluateAll(nodes => nodes.map(host => {
                const root = host.querySelector('[part=content], [part=root]'), bounds = root.getBoundingClientRect();
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), boxes = [];
                while (walker.nextNode()) {
                    if (!walker.currentNode.textContent.trim() || walker.currentNode.parentElement.closest('[part~=glyph]')) continue;
                    const range = document.createRange(); range.selectNodeContents(walker.currentNode); boxes.push(...range.getClientRects());
                }
                const glyph = host.querySelector('[part=icon]');
                return { text: root.textContent.trim(), role: root.getAttribute('role'), label: root.getAttribute('aria-label'),
                    expectedLabel: host.getAttribute('label') ?? 'Avatar', glyphName: glyph?.getAttribute('aria-label'), glyphRole: glyph?.getAttribute('role'),
                    glyphHidden: glyph?.getAttribute('aria-hidden'), expectedGlyphName: host.getAttribute('aria-label') || null,
                    passive: !root.querySelector('button,input,select,textarea,[tabindex]') && !root.hasAttribute('tabindex') && !host.hasAttribute('tabindex'),
                    links: root.querySelectorAll('a[href]').length,
                    contained: boxes.every(b => b.left >= bounds.left - 1 && b.right <= bounds.right + 1),
                    viewportContained: bounds.left >= -1 && bounds.right <= innerWidth + 1,
                    width: bounds.width, height: bounds.height, glyph: !!glyph, variant: host.getAttribute('variant'),
                    direction: root.getAttribute('data-direction'), expectedDirection: host.getAttribute('direction') || 'row' };
            }));
            assert.ok(states.length);
            for (const state of states) {
                assert.ok(state.passive && state.contained && state.viewportContained, `identity content: ${JSON.stringify(state)}`);
                if (name === 'avatar') { assert.equal(state.role, 'img'); assert.equal(state.label, state.expectedLabel); }
                if (name !== 'icon') assert.equal(state.links, 0);
                if (name === 'text') assert.equal(state.role, null);
                if (name === 'icon') {
                    assert.equal(state.direction, state.expectedDirection);
                    if (state.glyph) {
                        assert.equal(state.glyphName, state.expectedGlyphName);
                        assert.equal(state.glyphRole, state.expectedGlyphName ? 'img' : null);
                        assert.equal(state.glyphHidden, state.expectedGlyphName ? null : 'true');
                    }
                }
            }
            checks.push({ identityContent: states });
        };
        await inspect();
        if (name === 'icon') {
            const fonts = await page.evaluate(measureIconFonts);
            assert.equal(fonts.materialUnshaped.length, 0, `unshaped glyphs: ${JSON.stringify(fonts.materialUnshaped)}`);
            assert.ok(fonts.materialCount > 0);
            checks.push({ iconFonts: fonts });
            if (gallery) {
                const link = demo('Visible labels and projected content').getByRole('link', { name: 'Details', exact: true });
                await tabTo(link); await page.keyboard.press('Enter'); await settle();
                assert.equal(new URL(page.url()).hash, '#icon-labels');
                await page.evaluate(() => history.replaceState(null, '', location.pathname));
                checks.push('projected native link keyboard activation and fragment restoration');
            }
        }
        if (!gallery) {
            const property = name === 'text' ? 'text' : 'label';
            const field = page.getByRole('textbox', { name: property, exact: true });
            const original = await field.inputValue();
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged draft');
            await page.keyboard.press('Tab'); await settle();
            assert.equal(await hosts.getAttribute(property), 'Enlarged draft'); await inspect();
            await page.keyboard.press('Shift+Tab'); await focus(field);
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
            assert.equal(await hosts.getAttribute(property), original); await inspect();
            const changes = name === 'text' ? [['variant','body','caption'], ['kind','none','project'], ['dir','ltr','rtl']]
                : name === 'avatar' ? [['content','fallback','projected'], ['dir','ltr','rtl']]
                : [['size','normal','small'], ['direction','row','column'], ['image-mode','value','empty']];
            for (const [property, first, second] of changes) {
                const group = page.getByRole('group', { name: property, exact: true });
                const initial = group.getByRole('radio', { name: first, exact: true });
                await tabTo(initial); await page.keyboard.press('ArrowDown'); await settle();
                await focus(group.getByRole('radio', { name: second, exact: true })); await inspect();
                await page.keyboard.press('ArrowUp'); await settle(); await focus(initial); await inspect();
            }
            checks.push('native text editing and variant/content/direction controls; restore authored state');
        }
    } else if (['stack', 'grid'].includes(name)) {
        const inspect = async hosts => {
            await passiveContent(hosts.locator('[part=root]'));
            await passiveContent(hosts.locator('[part=root] > p'));
            const states = await hosts.evaluateAll(nodes => nodes.map(node => {
                const root = node.querySelector('[part=root]'), css = getComputedStyle(root), r = root.getBoundingClientRect();
                const children = [...root.children].filter(n => n.localName === 'p').map(n => n.getBoundingClientRect());
                return { gap: node.getAttribute('gap') || 'md', columns: node.getAttribute('columns') || 'auto',
                    display: css.display, direction: css.flexDirection, tracks: css.gridTemplateColumns, gapSize: css.gap,
                    count: children.length, contained: children.every(c => c.left >= r.left - 1 && c.right <= r.right + 1 && c.top >= r.top - 1 && c.bottom <= r.bottom + 1),
                    ordered: children.every((c,i) => !i || c.top >= children[i-1].top - 1),
                    overlap: children.some((c,i) => children.slice(i+1).some(d => c.right > d.left + 1 && c.left < d.right - 1 && c.bottom > d.top + 1 && c.top < d.bottom - 1)) };
            }));
            for (const state of states) {
                assert.equal(state.display, name === 'stack' ? 'flex' : 'grid');
                assert.equal(state.count, name === 'stack' ? 3 : 4);
                assert.ok(state.contained && state.ordered && !state.overlap, `layout: ${JSON.stringify(state)}`);
                if (name === 'stack') assert.equal(state.direction, 'column');
                else if (/^[1-4]$/.test(state.columns)) assert.equal(state.tracks.split(' ').length, Number(state.columns));
            }
            checks.push({ layout: states }); return states;
        };
        if (gallery) {
            await inspect(demo('gap variants').locator(`cem-${name}`));
            await inspect(demo('Direction and hidden').locator(`cem-${name}:not([hidden])`));
            if (name === 'grid') await inspect(demo('columns variants').locator('cem-grid'));
        } else {
            const host = page.locator(`main cem-${name}`); await inspect(host);
            const group = page.getByRole('group', { name: 'gap', exact: true });
            const md = group.getByRole('radio', { name: 'md', exact: true });
            await tabTo(md);
            for (const value of ['sm', 'lg']) {
                await page.keyboard.press('ArrowDown'); await settle(); await focus(group.getByRole('radio', { name: value, exact: true }));
                assert.equal(await host.getAttribute('gap'), value); await inspect(host);
            }
            await page.keyboard.press('ArrowDown'); await settle(); await focus(md); assert.equal(await host.getAttribute('gap'), 'md');
            if (name === 'grid') {
                const columns = page.getByRole('group', { name: 'columns', exact: true }), auto = columns.getByRole('radio', { name: 'auto', exact: true });
                await tabTo(auto); await page.keyboard.press('ArrowDown'); await settle(); await focus(columns.getByRole('radio', { name: '1', exact: true }));
                assert.equal(await host.getAttribute('columns'), '1'); await inspect(host);
                await page.keyboard.press('ArrowUp'); await settle(); await focus(auto); assert.equal(await host.getAttribute('columns'), 'auto');
            }
            await inspect(host); checks.push('native gap/column controls, child containment and authored-state restoration');
        }
    } else if (name === 'divider') {
        const inspect = async hosts => {
            const states = await hosts.evaluateAll(nodes => nodes.map(node => {
                const root = node.querySelector('[part=root]'), r = root.getBoundingClientRect(), parent = node.parentElement.getBoundingClientRect();
                return { decorative: node.hasAttribute('decorative'), expected: node.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal',
                    role: root.getAttribute('role'), hidden: root.getAttribute('aria-hidden'), orientation: root.getAttribute('aria-orientation'),
                    passive: !root.hasAttribute('tabindex'), width: r.width, height: r.height,
                    contained: r.left >= parent.left - 1 && r.right <= parent.right + 1 && r.top >= parent.top - 1 && r.bottom <= parent.bottom + 1 };
            }));
            for (const state of states) {
                assert.equal(state.role, state.decorative ? null : 'separator');
                assert.equal(state.hidden, state.decorative ? 'true' : null);
                assert.equal(state.orientation, state.decorative ? null : state.expected);
                assert.ok(state.passive && state.contained && state.width > 0 && state.height > 0, `divider: ${JSON.stringify(state)}`);
            }
            checks.push({ dividers: states }); return states;
        };
        if (gallery) {
            for (const legend of ['orientation variants', 'spacing variants', 'Presence and state precedence', 'Direction and hidden'])
                await inspect(demo(legend).locator('cem-divider:not([hidden])'));
        } else {
            const host = page.locator('main cem-divider'); await inspect(host);
            for (const [property, first, second] of [['orientation','horizontal','vertical'], ['decorative','absent','present'], ['inset','absent','present']]) {
                const group = page.getByRole('group', { name: property, exact: true }), initial = group.getByRole('radio', { name: first, exact: true });
                await tabTo(initial); await page.keyboard.press('ArrowDown'); await settle(); await focus(group.getByRole('radio', { name: second, exact: true }));
                await inspect(host); await page.keyboard.press('ArrowUp'); await settle(); await focus(initial); await inspect(host);
            }
            checks.push('native orientation/decorative/inset controls and separator restoration');
        }
    } else if (['skeleton', 'toast'].includes(name)) {
        const roots = gallery ? demo('Fallback and projected content').locator(`cem-${name} [part=root]`) : page.locator(`main cem-${name} [part=root]`);
        const inspect = async () => {
            await passiveContent(roots);
            const states = await roots.evaluateAll(nodes => nodes.map(node => ({
                text: node.textContent.trim(), inert: node.inert, hidden: node.getAttribute('aria-hidden'),
                role: node.getAttribute('role'), live: node.getAttribute('aria-live'),
                width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height,
            })));
            for (const state of states) {
                assert.ok(state.width > 0 && state.height > 0);
                if (name === 'skeleton') { assert.equal(state.inert, true); assert.equal(state.hidden, 'true'); assert.equal(state.live, null); }
                else { assert.equal(state.inert, false); assert.equal(state.role, 'status'); assert.equal(state.live, 'polite'); }
            }
            checks.push({ feedback: states }); return states;
        };
        const initial = await inspect();
        if (gallery) assert.deepEqual(initial.map(s => s.text), ['Fallback message', 'Projected message']);
        else {
            const content = page.getByRole('group', { name: 'content', exact: true });
            const fallback = content.getByRole('radio', { name: 'fallback', exact: true }), projected = content.getByRole('radio', { name: 'projected', exact: true });
            await tabTo(fallback); await page.keyboard.press('ArrowDown'); await settle(); await focus(projected);
            assert.equal((await inspect())[0].text, 'Authored message markup');
            await page.keyboard.press('ArrowUp'); await settle(); await focus(fallback);
            assert.equal((await inspect())[0].text, initial[0].text);
            checks.push('native content controls preserve focus, feedback semantics and authored state');
        }
    } else if (name === 'recovery-status') {
        const host = gallery ? demo('Projected label and accessible name').locator('cem-recovery-status') : page.locator('main cem-recovery-status');
        const summary = host.locator('summary'), details = host.locator('details'), status = host.locator('[part=status]');
        assert.equal(await details.evaluate(node => node.open), false);
        assert.equal(await status.getAttribute('role'), 'status'); assert.equal(await status.getAttribute('aria-live'), 'polite');
        assert.equal(await status.getAttribute('aria-atomic'), 'true');
        if (gallery) assert.equal(await summary.getAttribute('aria-label'), 'Session recovery diagnostics');
        await tabTo(summary); await page.keyboard.press('Enter'); await settle(); await focus(summary);
        assert.equal(await details.evaluate(node => node.open), true);
        await passiveContent(host.locator('[part=description]'));
        if (!gallery) {
            const states = page.getByRole('group', { name: 'state', exact: true });
            const initial = states.getByRole('radio', { name: 'unconfigured', exact: true });
            await tabTo(initial); await page.keyboard.press('ArrowDown'); await settle();
            await focus(states.getByRole('radio', { name: 'observing', exact: true }));
            assert.ok((await status.textContent()).includes('Status observed'));
            assert.equal(await details.evaluate(node => node.open), true);
            await page.keyboard.press('ArrowUp'); await settle(); await focus(initial);
            assert.ok((await status.textContent()).includes('Not configured'));
            assert.equal(await details.evaluate(node => node.open), true);
            await tabTo(summary);
        }
        await page.keyboard.press('Space'); await settle(); await focus(summary);
        assert.equal(await details.evaluate(node => node.open), false);
        checks.push('native recovery disclosure Enter/Space, polite status and retained open state through metadata changes');
    } else if (['progress', 'progress-spinner'].includes(name)) {
        const spinner = name === 'progress-spinner';
        const inspect = async host => {
            const state = await host.evaluate(node => {
                const progress = node.querySelector('progress'), root = node.querySelector('[part=root]'), r = root.getBoundingClientRect();
                const svg = node.querySelector('svg'), indicator = node.querySelector('[part=indicator]');
                return { label: progress.getAttribute('aria-label'), value: progress.value, max: progress.max, position: progress.position,
                    hasValue: progress.hasAttribute('value'), indeterminate: progress.matches(':indeterminate'),
                    passive: progress.tabIndex === -1 && !node.querySelector('[tabindex],button,input,select,textarea,a[href]'),
                    bounds: r.toJSON(), contained: r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= innerWidth + 1,
                    describedby: progress.getAttribute('aria-describedby'),
                    description: progress.getAttribute('aria-describedby')?.split(/\s+/).map(id => document.getElementById(id)?.textContent.trim()).join(' '),
                    svgHidden: svg?.getAttribute('aria-hidden'), svgFocusable: svg?.getAttribute('focusable'),
                    dash: indicator?.getAttribute('stroke-dasharray'), animation: indicator ? getComputedStyle(indicator).animationName : null,
                    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches };
            });
            assert.ok(state.label && state.passive && state.contained, `progress semantics/containment: ${JSON.stringify(state)}`);
            assert.equal(state.indeterminate, state.position === -1);
            if (!state.hasValue) assert.equal(state.position, -1);
            if (spinner) {
                assert.equal(state.svgHidden, 'true'); assert.equal(state.svgFocusable, 'false');
                assert.equal(state.reducedMotion, true); assert.equal(state.animation, 'none');
                const percent = state.indeterminate ? 25 : state.value / state.max * 100;
                assert.equal(state.dash, `${percent} ${100 - percent}`);
            }
            checks.push({ progress: state }); return state;
        };
        if (gallery) {
            const hosts = demo('Value and range normalization').locator(`cem-${name}`);
            assert.equal(await hosts.count(), 6);
            // Firefox treats empty/invalid native value attributes as unknown;
            // the shared spinner deliberately normalizes those values to zero.
            const invalidPosition = !spinner && page.context().browser().browserType().name() === 'firefox' ? -1 : 0;
            const expected = [[0,100,-1], [0,100,invalidPosition], [0,spinner ? 100 : 1,invalidPosition], [80,80,1], [0,100,0], [3,12,.25]];
            for (let index = 0; index < expected.length; index++) {
                const state = await inspect(hosts.nth(index));
                assert.deepEqual([state.value,state.max,state.position], expected[index]);
            }
            if (spinner) {
                const state = await inspect(demo('Task context').locator('cem-progress-spinner'));
                assert.equal(state.description, 'Transferring three of twelve records.');
            }
        } else {
            const host = page.locator(`main cem-${name}`), mode = page.getByRole('group', { name: 'mode', exact: true });
            const unknown = mode.getByRole('radio', { name: 'indeterminate', exact: true }), known = mode.getByRole('radio', { name: 'determinate', exact: true });
            const original = await inspect(host); assert.equal(original.position, -1);
            if (spinner) assert.equal(original.description, 'Transferring the selected files.');
            await tabTo(unknown); await page.keyboard.press('ArrowDown'); await settle(); await focus(known);
            assert.equal((await inspect(host)).position, .25);
            const valueField = page.locator('main cem-element.properties').getByRole('textbox', { name: 'value', exact: true });
            const maxField = page.locator('main cem-element.properties').getByRole('textbox', { name: 'max', exact: true });
            const setNumber = async (field, value) => {
                await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type(value); await page.keyboard.press('Tab'); await settle();
                assert.equal(await field.inputValue(), value);
            };
            await setNumber(valueField, '50'); assert.equal((await inspect(host)).position, .5);
            await setNumber(maxField, '200'); assert.equal((await inspect(host)).position, .25);
            await setNumber(valueField, '25'); await setNumber(maxField, '100');
            await known.focus(); await page.keyboard.press('ArrowUp'); await settle(); await focus(unknown);
            const restored = await inspect(host); assert.equal(restored.position, -1); assert.equal(restored.max, original.max);
            checks.push('native mode selection, numeric editing, semantic updates and indeterminate restoration');
        }
    } else if (name === 'card') {
        const host = gallery ? demo('Direction and hidden').locator('cem-card:not([hidden])') : page.locator('main cem-card');
        const field = host.getByRole('textbox', { name: 'Note', exact: true });
        await edit(field);
        const state = await field.evaluate(node => {
            const r = node.getBoundingClientRect(), root = node.closest('cem-card').querySelector('[part=root]').getBoundingClientRect();
            return { bounds: r.toJSON(), root: root.toJSON(), contained: r.left >= root.left - 1 && r.right <= root.right + 1 && r.top >= root.top - 1 && r.bottom <= root.bottom + 1 };
        });
        assert.ok(state.contained, `card editor containment: ${JSON.stringify(state)}`); checks.push({ cardEditor: state });
        await observeOpen?.();
        if (!gallery) {
            const original = await field.inputValue(); await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Retained card draft');
            const group = page.getByRole('group', { name: 'busy', exact: true });
            const absent = group.getByRole('radio', { name: 'absent', exact: true }), present = group.getByRole('radio', { name: 'present', exact: true });
            await tabTo(absent); await page.keyboard.press('ArrowDown'); await settle(); await focus(present);
            assert.equal(await host.locator('[part=root]').getAttribute('aria-busy'), 'true');
            assert.equal(await field.inputValue(), 'Retained card draft');
            await observeOpen?.();
            await page.keyboard.press('ArrowUp'); await settle(); await focus(absent);
            assert.equal(await host.locator('[part=root]').getAttribute('aria-busy'), null);
            assert.equal(await field.inputValue(), 'Retained card draft');
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
            assert.equal(await field.inputValue(), original);
            checks.push('card retained native edits through busy state and restore');
        }
    } else if (['badge', 'alert'].includes(name)) {
        if (gallery) {
            const roots = demo(name === 'badge' ? 'Supported tones' : 'Severity and explicit urgency').locator(`cem-${name} [part=root]`);
            const states = await passiveContent(roots);
            const tones = ['info', 'success', 'warning', 'danger', 'info'];
            assert.deepEqual(states.map(s => s.tone), name === 'badge' ? tones : tones.flatMap(t => [t, t]));
            if (name === 'alert') assert.deepEqual(states.map(s => s.role), tones.flatMap(() => ['status', 'alert']));
            await observeOpen?.();
        } else {
            const host = page.locator(`main cem-${name}`), root = host.locator('[part=root]');
            await passiveContent(root);
            const content = page.getByRole('group', { name: 'content', exact: true });
            const fallback = content.getByRole('radio', { name: 'fallback', exact: true }), projected = content.getByRole('radio', { name: 'projected', exact: true });
            await tabTo(fallback); await page.keyboard.press('ArrowDown'); await settle(); await focus(projected);
            assert.equal((await root.textContent()).trim(), name === 'badge' ? 'Projected content' : 'Authored message markup');
            await passiveContent(root);
            await observeOpen?.();
            await page.keyboard.press('ArrowUp'); await settle(); await focus(fallback);
            const tone = page.getByRole('group', { name: 'tone', exact: true }), info = tone.getByRole('radio', { name: 'info', exact: true });
            await tabTo(info); await page.keyboard.press('ArrowDown'); await settle();
            await focus(tone.getByRole('radio', { name: 'success', exact: true })); assert.equal(await root.getAttribute('data-tone'), 'success');
            await observeOpen?.();
            await page.keyboard.press('ArrowUp'); await settle(); await focus(info); assert.equal(await root.getAttribute('data-tone'), 'info');
            if (name === 'alert') {
                const role = page.getByRole('group', { name: 'role', exact: true }), status = role.getByRole('radio', { name: 'status', exact: true });
                await tabTo(status); await page.keyboard.press('ArrowDown'); await settle(); await focus(role.getByRole('radio', { name: 'alert', exact: true }));
                assert.equal(await root.getAttribute('role'), 'alert');
                await observeOpen?.();
                await page.keyboard.press('ArrowUp'); await settle(); await focus(status); assert.equal(await root.getAttribute('role'), 'status');
            }
            await passiveContent(root); checks.push('native content/tone controls and explicit alert urgency; restore authored state');
        }
    } else if (name === 'chip') {
        const host = gallery ? demo('Direction and hidden').locator('cem-chip:not([hidden])') : page.locator('main cem-chip');
        const button = host.getByRole('button'), initial = await button.getAttribute('aria-pressed');
        if (gallery) {
            // This is the gallery's final control: move backward first so the
            // round trip stays in page content rather than browser chrome.
            await button.focus(); await settle(); await page.keyboard.press('Shift+Tab'); await settle();
            assert.equal(await button.evaluate(node => document.activeElement === node), false);
            await page.keyboard.press('Tab'); await focus(button);
        } else await tabTo(button);
        await page.keyboard.press('Enter'); await settle(); await focus(button);
        assert.equal(await button.getAttribute('aria-pressed'), initial === 'true' ? 'false' : 'true');
        await observeOpen?.();
        await page.keyboard.press('Space'); await settle(); await focus(button);
        assert.equal(await button.getAttribute('aria-pressed'), initial);
        checks.push('chip Enter/Space toggle, aria-pressed and restoration');
    } else if (name === 'app-bar') {
        if (!gallery) {
            const choices = page.getByRole('group', { name: 'content', exact: true });
            const fallback = choices.getByRole('radio', { name: 'fallback', exact: true });
            await tabTo(fallback); await page.keyboard.press('ArrowDown'); await settle();
            await focus(choices.getByRole('radio', { name: 'projected', exact: true }));
            const action = page.locator('main cem-app-bar').getByRole('button', { name: 'Account', exact: true });
            const layout = await page.locator('main cem-app-bar [part=root]').evaluate(root => {
                const title = root.querySelector('[part=title]'), action = root.querySelector('[part=actions]');
                const t = title.getBoundingClientRect(), a = action.getBoundingClientRect();
                const range = document.createRange(); range.selectNodeContents(title);
                const boxes = [...range.getClientRects()].filter(r => r.width && r.height);
                return { width: root.clientWidth, scroll: root.scrollWidth,
                    titleWidth: t.width, titleScroll: title.scrollWidth,
                    titleContained: boxes.every(r => r.left >= t.left - 1 && r.right <= t.right + 1),
                    overlap: boxes.some(r => r.right > a.left + 1 && r.left < a.right - 1 && r.bottom > a.top + 1 && r.top < a.bottom - 1) };
            });
            checks.push({ appBarLayout: layout });
            assert.ok(layout.titleContained && !layout.overlap && layout.scroll <= layout.width + 1, `projected app-bar layout: ${JSON.stringify(layout)}`);
            await observeOpen?.();
            await tabTo(action); await page.keyboard.press('Enter'); await settle(); await focus(action);
            await page.keyboard.press('Space'); await settle(); await focus(action);
            await choices.getByRole('radio', { name: 'projected', exact: true }).focus();
            await page.keyboard.press('ArrowUp'); await settle(); await focus(fallback);
            assert.equal(await action.count(), 0);
            checks.push('projected app-bar action keyboard access, activation and fallback restoration');
        } else {
            const host = demo('Compact application heading').locator('cem-app-bar');
            const state = await host.evaluate(node => {
                const root = node.querySelector('[part=root]'), title = node.querySelector('[slot=title]');
                const r = root.getBoundingClientRect(), t = title.getBoundingClientRect();
                return { text: title.textContent, heading: title.localName, passive: !node.querySelector('button,input,[tabindex]'),
                    contained: t.left >= r.left - 1 && t.right <= r.right + 1 && t.top >= r.top - 1 && t.bottom <= r.bottom + 1,
                    width: root.clientWidth, scroll: root.scrollWidth };
            });
            assert.equal(state.heading, 'h1'); assert.ok(state.text.includes('content/article.md'));
            assert.ok(state.passive && state.contained && state.scroll <= state.width + 1);
            await observeOpen?.();
            checks.push({ appBarHeading: state });
        }
    } else if (name === 'sheet') {
        const scope = gallery ? demo('Application-controlled visibility') : page.locator('main cem-element.properties');
        const host = scope.locator('cem-sheet'), field = host.locator('input');
        if (gallery) {
            const closed = scope.getByRole('radio', { name: 'Closed', exact: true }), open = scope.getByRole('radio', { name: 'Open', exact: true });
            assert.equal(await field.isVisible(), false);
            await tabTo(closed); await page.keyboard.press('ArrowDown'); await settle(); await focus(open);
            assert.equal(await field.isVisible(), true);
            await observeOpen?.();
            const original = await field.inputValue();
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Retained enlarged draft');
            await open.focus(); await page.keyboard.press('ArrowUp'); await settle(); await focus(closed);
            assert.equal(await field.isVisible(), false);
            await page.keyboard.press('ArrowDown'); await settle(); await focus(open);
            assert.equal(await field.inputValue(), 'Retained enlarged draft');
            await observeOpen?.();
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
            await open.focus(); await page.keyboard.press('ArrowUp'); await settle(); await focus(closed);
            assert.equal(await field.isVisible(), false);
            await verifySheetDemoForm(page, demo('Native form ownership'), { focus: tabTo, activate: async control => { await tabTo(control); await page.keyboard.press('Enter'); await settle(); }, settle });
            checks.push('sheet native visibility controls retain focus and edited content; restore closed state; native form reset and submit ownership');
        } else {
            await observeOpen?.();
            const original = await field.inputValue(); await edit(field);
            await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Reset draft');
            await observeOpen?.();
            const reset = host.getByRole('button', { name: 'Reset', exact: true });
            await tabTo(reset); await page.keyboard.press('Enter'); await settle(); await focus(reset);
            assert.equal(await field.inputValue(), original);
            checks.push('persistent sheet native editing and form reset');
        }
    } else if (name === 'table') {
        const host = gallery ? demo('Native asset table in RTL').locator('cem-table') : page.locator('main cem-table');
        const state = await host.evaluate(node => ({ native: node.hasAttribute('native'),
            caption: node.querySelector('caption')?.textContent,
            columns: node.querySelectorAll('th[scope=col]').length,
            rows: node.querySelectorAll('th[scope=row]').length,
            cells: node.querySelectorAll('[role=cell]').length,
            passive: !node.querySelector('button,input,select,[tabindex]'),
            overflow: [...node.querySelectorAll('[part~=root]')].map(root => ({width:root.clientWidth, scroll:root.scrollWidth})) }));
        assert.ok(state.passive);
        if (gallery) { assert.ok(state.caption); assert.equal(state.columns, 2); assert.equal(state.rows, 2); }
        else assert.equal(state.cells, 4);
        assert.ok(state.overflow.every(root => root.scroll <= root.width + 1), 'table content needs keyboard-accessible local scrolling');
        checks.push({ table: state });
        if (observeOpen) await observeOpen();
    } else if (name === 'sort-header') {
        const host = gallery ? demo('Direction and hidden').locator('cem-sort-header:not([hidden])').first() : page.locator('main cem-sort-header');
        const button = host.getByRole('button');
        const initial = await host.getAttribute('direction') || 'none';
        const directions = ['none', 'ascending', 'descending'];
        await tabTo(button);
        for (let step = 1; step <= 3; step++) {
            await page.keyboard.press(step === 2 ? 'Space' : 'Enter'); await settle();
            assert.equal(await host.getAttribute('direction') || 'none', directions[(directions.indexOf(initial) + step) % 3]);
            const direction = directions[(directions.indexOf(initial) + step) % 3];
            assert.equal(await host.locator('[role=columnheader]').getAttribute('aria-sort'), direction === 'none' ? null : direction);
            await focus(button);
            if (step === 1 && observeOpen) await observeOpen();
        }
        checks.push('keyboard sort cycle and state restoration');
    } else if (name === 'paginator') {
        const host = gallery ? demo('Direction and hidden').locator('cem-paginator:not([hidden])') : page.locator('main cem-paginator');
        const next = host.locator('[data-page-action=next]'), previous = host.locator('[data-page-action=previous]');
        const initial = Number(await host.getAttribute('page-index') || 0);
        await tabTo(next); await page.keyboard.press('Enter'); await settle(); await focus(next);
        assert.equal(Number(await host.getAttribute('page-index')), initial + 1);
        if (observeOpen) await observeOpen();
        await tabTo(previous); await page.keyboard.press('Space'); await settle(); await focus(previous);
        assert.equal(Number(await host.getAttribute('page-index')), initial);
        const select = host.locator('select'); const original = await select.inputValue();
        await tabTo(select); await page.keyboard.press('Home'); await settle(); await focus(select);
        await page.keyboard.press('Tab'); await settle();
        assert.equal(await select.inputValue(), '10');
        if (observeOpen) await observeOpen();
        await select.focus(); await page.keyboard.press('Home'); await settle();
        await page.keyboard.press('ArrowDown'); await settle(); await focus(select);
        await page.keyboard.press('Tab'); await settle();
        assert.equal(await select.inputValue(), original);
        for (let step = 0; step < initial && Number(await host.getAttribute('page-index') || 0) < initial; step++) {
            await next.focus(); await page.keyboard.press('Enter'); await settle(); await focus(next);
        }
        assert.equal(Number(await host.getAttribute('page-index') || 0), initial);
        checks.push('pagination Enter/Space, native page-size selection and restore');
    } else if (['field', 'text-field', 'textarea'].includes(name)) {
        const scope = gallery ? demo(name === 'text-field' ? 'Label and help slots' : name === 'textarea' ? 'Text selection requests' : 'Indicator appearances') : page.getByRole('region', { name: 'Field preview' });
        await edit(scope.getByRole('textbox').first(), name === 'textarea');
    } else if (['checkbox', 'switch', 'radio'].includes(name)) {
        const scope = gallery ? demo(name === 'radio' ? 'Native radio groups' : 'Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = scope.locator(`cem-${name} input`).first();
        const initial = await control.isChecked(); await tabTo(control);
        if (gallery && name === 'radio') {
            await page.keyboard.press('ArrowDown'); await settle();
            const pro = scope.getByRole('radio', { name: 'Pro', exact: true }); await focus(pro); assert.equal(await pro.isChecked(), true);
            assert.equal(await scope.getByRole('radio', { name: 'Unavailable', exact: true }).isChecked(), false);
            await page.keyboard.press('ArrowDown'); await focus(scope.getByRole('radio', { name: 'Native peer', exact: true }));
            checks.push('radio arrows skip disabled and include native peer');
        } else {
            await page.keyboard.press('Space'); await settle(); assert.equal(await control.isChecked(), name === 'radio' ? true : !initial);
            checks.push('Space selection');
        }
        await scope.getByRole('button', { name: gallery ? name === 'radio' ? 'Reset plan' : 'Reset choices' : 'Reset choice', exact: true }).focus();
        await page.keyboard.press('Enter'); await settle(); assert.equal(await control.isChecked(), initial); checks.push('native form reset');
    } else if (name === 'select') {
        const host = gallery ? demo('Grouped rich choices').locator('cem-select') : page.getByRole('region', { name: 'Select preview' }).locator('cem-select');
        const control = host.getByRole('combobox'); await tabTo(control);
        const original = await control.evaluate(node => node.value);
        assert.equal(typeof original, 'string');
        await page.keyboard.press('ArrowDown'); await settle(); assert.equal(await control.getAttribute('aria-expanded'), 'true');
        const originalIndex = await host.locator('[role=option][aria-selected=true]').getAttribute('data-option-index');
        await page.keyboard.press('Escape'); await settle(); assert.equal(await control.getAttribute('aria-expanded'), 'false');
        assert.equal(await control.evaluate(node => node.value), original);
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.evaluate(node => node.value), 'grace'); await focus(control);
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('Home'); await settle();
        const activeIndex = () => control.evaluate(node => node.ownerDocument.getElementById(node.getAttribute('aria-activedescendant'))?.getAttribute('data-option-index'));
        for (let step = 0; step < 10 && await activeIndex() !== originalIndex; step++) { await page.keyboard.press('ArrowDown'); await settle(); }
        assert.equal(await activeIndex(), originalIndex); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.evaluate(node => node.value), original);
        await focus(control); checks.push('select open/cancel, End/Enter commit, keyboard restore');
    } else if (name === 'autocomplete') {
        const scope = gallery ? demo('Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = scope.getByRole('combobox'); const original = await control.inputValue();
        await tabTo(control); await page.keyboard.press('Control+a'); await page.keyboard.type('Grace'); await settle();
        // Editing clears the active option; autocomplete deliberately does not filter.
        await page.keyboard.press('ArrowDown'); await settle();
        await page.keyboard.press('ArrowDown'); await settle();
        await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.inputValue(), 'Grace Hopper');
        await page.keyboard.press('Tab'); await settle(); assert.equal(await control.inputValue(), 'Grace Hopper');
        await scope.getByRole('button', { name: 'Reset person', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.inputValue(), original); checks.push('autocomplete type, keyboard commit, blur and reset');
    } else if (['dialog', 'dialog-shell'].includes(name)) {
        const scope = gallery ? demo('Native form validation and result') : page.locator(`main cem-${name}`).first();
        const trigger = scope.getByRole('button', { name: gallery ? 'Confirm details' : 'Open task', exact: true });
        await tabTo(trigger); await page.keyboard.press('Enter'); await settle();
        const dialog = scope.locator('dialog'); assert.equal(await dialog.evaluate(node => node.open), true);
        await observeOpen?.();
        const field = dialog.getByRole('textbox');
        // Nonmodal property pages intentionally retain native opening policy.
        if (!gallery) await field.focus();
        await focus(field);
        if (gallery) {
            const save = dialog.getByRole('button', { name: 'Save', exact: true });
            await save.focus(); await page.keyboard.press('Enter'); await settle(); assert.equal(await dialog.evaluate(node => node.open), true);
            await focus(field); assert.equal(await field.evaluate(node => node.validity.valueMissing), true);
            await page.keyboard.type('Enlarged draft'); await save.focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await dialog.evaluate(node => node.returnValue), 'saved');
        } else {
            await edit(field); await dialog.getByRole('button', { name: 'Done', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
        }
        assert.equal(await dialog.evaluate(node => node.open), false); await focus(trigger);
        // Reset the retained native form for the next matrix condition.
        if (gallery) {
            await page.keyboard.press('Enter'); await settle(); await field.focus(); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace');
            await dialog.getByRole('button', { name: 'Cancel', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await dialog.evaluate(node => node.open), false); await focus(trigger);
        }
        checks.push(gallery ? 'modal autofocus, required validation, edit/submit, result, cancel and focus return' : 'nonmodal open, edit, close and focus return');
    } else if (['accordion', 'expansion'].includes(name)) {
        const accordion = name === 'accordion';
        const host = gallery ? demo(accordion ? 'Direction and accessible name' : 'Direction and hidden').locator(`cem-${name}:not([hidden])`) : page.locator(`main cem-${name}`);
        const sections = accordion ? host.locator('cem-expansion') : host;
        const first = sections.first(), trigger = first.locator('[part=header]'), panel = first.locator('[part=panel]');
        const initial = await trigger.getAttribute('aria-expanded');
        await tabTo(trigger);
        if (initial === 'true') { await page.keyboard.press('Space'); await settle(); }
        assert.equal(await panel.isVisible(), false);
        await page.keyboard.press('Enter'); await settle(); await focus(trigger);
        assert.equal(await panel.isVisible(), true, 'expanded body must have visible area');
        if (observeOpen) await observeOpen();
        const field = first.locator('input');
        const intoBody = async () => {
            await page.keyboard.press('Tab'); await settle();
            if (await panel.evaluate(node => document.activeElement === node)) { await focus(panel); await page.keyboard.press('Tab'); }
            await focus(field);
            const bounds = await field.evaluate(node => {
                const panel = node.closest('[part=panel]'), box = node.getBoundingClientRect(), port = panel.getBoundingClientRect();
                const group = node.closest('cem-accordion[fit=fill]')?.querySelector(':scope > [part=root]').getBoundingClientRect() ?? port;
                return { box: box.toJSON(), port: port.toJSON(), group: group.toJSON(), scrolls: getComputedStyle(panel).overflowY === 'auto',
                    contained: box.left >= Math.max(port.left, group.left) - 1 && box.right <= Math.min(port.right, group.right) + 1
                        && box.top >= Math.max(port.top, group.top) - 1 && box.bottom <= Math.min(port.bottom, group.bottom) + 1 };
            });
            assert.ok(bounds.contained, `editor outside disclosure body: ${JSON.stringify(bounds)}`);
            checks.push({ disclosureBody: bounds });
        };
        const outOfBody = async () => {
            await page.keyboard.press('Shift+Tab'); await settle();
            if (await panel.evaluate(node => document.activeElement === node)) { await focus(panel); await page.keyboard.press('Shift+Tab'); }
            await focus(trigger);
        };
        if (await field.count()) {
            const original = await field.inputValue();
            await intoBody();
            await page.keyboard.press('Control+a'); await page.keyboard.type('Retained enlarged draft'); await settle();
            await outOfBody();
            await page.keyboard.press('Space'); await settle(); assert.equal(await panel.isVisible(), false);
            assert.equal(await field.inputValue(), 'Retained enlarged draft');
            await page.keyboard.press('Enter'); await settle();
            await intoBody();
            assert.equal(await field.inputValue(), 'Retained enlarged draft');
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
            await outOfBody();
            checks.push('native field edit retained across collapse/reopen and restored');
        }
        if (accordion) {
            const second = sections.nth(1).locator('[part=header]');
            // Close the first body so sequential Tab reaches the next independent header.
            await page.keyboard.press('Space'); await settle();
            await page.keyboard.press('Tab'); await focus(second);
            assert.equal(await second.getAttribute('aria-expanded'), 'true');
            await page.keyboard.press('Space'); await settle();
            assert.equal(await second.getAttribute('aria-expanded'), 'false');
            await page.keyboard.press('Enter'); await settle();
            await page.keyboard.press('Shift+Tab'); await focus(trigger);
            await page.keyboard.press('Enter'); await settle();
            assert.equal(await second.getAttribute('aria-expanded'), 'true');
            checks.push('independent sections and sequential Tab/Shift+Tab');
        }
        if (initial === 'false') { await page.keyboard.press('Space'); await settle(); }
        assert.equal(await trigger.getAttribute('aria-expanded'), initial);
        checks.push('Enter/Space disclosure, retained body, initial state restored');
    } else if (name === 'dropdown') {
        const host = gallery ? demo('Menu in dropdown').locator('cem-dropdown') : page.locator('main cem-dropdown');
        const trigger = host.locator(':scope > [part=base] button'), popup = host.locator(':scope > aside');
        // The property sample starts open; restore that authored state after testing.
        const initiallyOpen = await popup.evaluate(node => node.matches(':popover-open'));
        if (initiallyOpen) { await trigger.focus(); await page.keyboard.press('Escape'); await settle(); }
        await tabTo(trigger); await page.keyboard.press('Enter'); await settle();
        assert.equal(await popup.evaluate(node => node.matches(':popover-open')), true);
        const first = gallery ? host.getByRole('menuitem', { name: 'First link', exact: true }) : host.getByRole('menuitem', { name: 'Run', exact: true });
        await focus(first);
        const bounds = await popup.evaluate(node => { const box = node.getBoundingClientRect(); return { box: box.toJSON(), viewport: [innerWidth, innerHeight], contained: box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1 }; });
        assert.ok(bounds.contained, `dropdown outside viewport: ${JSON.stringify(bounds)}`); checks.push({ surface: bounds });
        if (observeOpen) await observeOpen();
        await page.keyboard.press('End'); await focus(gallery ? host.getByRole('menuitem', { name: 'Third link', exact: true }) : host.getByRole('menuitem', { name: 'More', exact: true }));
        if (!gallery) {
            await page.keyboard.press('ArrowRight'); await focus(host.getByRole('menuitem', { name: 'Nested', exact: true }));
            if (observeOpen) await observeOpen();
            await page.keyboard.press('Escape'); await focus(host.getByRole('menuitem', { name: 'More', exact: true }));
            assert.equal(await popup.evaluate(node => node.matches(':popover-open')), true);
        }
        await page.keyboard.press('Escape'); await settle(); await focus(trigger);
        assert.equal(await popup.evaluate(node => node.matches(':popover-open')), false);
        await page.keyboard.press('Space'); await settle(); await focus(first);
        await page.keyboard.press('Enter'); await settle();
        assert.equal(await popup.evaluate(node => node.matches(':popover-open')), false);
        if (gallery) assert.equal(new URL(page.url()).hash, '#one');
        if (initiallyOpen) { await trigger.focus(); await page.keyboard.press('Enter'); await settle(); }
        checks.push('Enter/Space open, End menu access, Escape dismissal, leaf activation and restore');
    } else if (name === 'nav') {
        const host = gallery ? demo('Presence and collapsed content').locator('cem-nav').first() : page.locator('main cem-nav');
        const trigger = host.getByRole('button', { name: 'Workspace navigation', exact: true });
        const initial = await trigger.getAttribute('aria-expanded');
        await tabTo(trigger);
        if (initial === 'true') { await page.keyboard.press('Space'); await settle(); }
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.equal(await host.getByRole('link', { name: 'Overview', exact: true }).count(), 0);
        await page.keyboard.press('Enter'); await settle();
        assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
        if (observeOpen) await observeOpen();
        await page.keyboard.press('Tab'); await focus(host.getByRole('link', { name: 'Overview', exact: true }));
        await page.keyboard.press('Enter'); await settle(); assert.equal(new URL(page.url()).hash, '#overview');
        await page.keyboard.press('Tab');
        const current = host.getByRole('link', { name: 'Current page', exact: true });
        await focus(current); assert.equal(await current.getAttribute('aria-current'), 'page');
        await page.keyboard.press('Enter'); await settle(); assert.equal(new URL(page.url()).hash, '#current');
        await page.keyboard.press('Tab');
        assert.equal(await host.evaluate(node => node.contains(document.activeElement)), false);
        await page.keyboard.press('Shift+Tab'); await focus(current);
        await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await focus(trigger);
        if (initial === 'false') { await page.keyboard.press('Space'); await settle(); }
        assert.equal(await trigger.getAttribute('aria-expanded'), initial);
        checks.push('native disclosure Enter/Space, link activation/current page, disabled links skipped and restore');
    } else if (['tabs', 'stepper'].includes(name)) {
        const tabs = name === 'tabs';
        const host = gallery ? demo('Persistent panels and vertical navigation').locator(`cem-${name}`) : page.locator(`main cem-${name}`);
        const headers = host.locator(tabs ? '[part=tab]' : '[part=header]');
        const first = headers.first(), second = headers.nth(1), last = headers.nth(tabs ? 1 : 2);
        const selected = () => headers.evaluateAll((nodes, tabs) => nodes.findIndex(node => tabs ? node.getAttribute('aria-selected') === 'true' : node.getAttribute('aria-current') === 'step'), tabs);
        const field = host.getByRole('textbox'); const original = await field.inputValue();
        const panel = host.getByRole('tabpanel');
        const intoPanel = async () => {
            await page.keyboard.press('Tab');
            if (tabs) { await focus(panel); await page.keyboard.press('Tab'); }
            await focus(field);
        };
        const outOfPanel = async () => {
            await page.keyboard.press('Shift+Tab');
            if (tabs) { await focus(panel); await page.keyboard.press('Shift+Tab'); }
            await focus(first);
        };
        await tabTo(first); assert.equal(await selected(), 0);
        await intoPanel();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged retained draft');
        // Let native caret scrolling finish before the next navigation gesture.
        await settle(); await outOfPanel();
        await page.keyboard.press(gallery ? 'ArrowDown' : 'ArrowRight'); await focus(second);
        assert.equal(await selected(), 0);
        await page.keyboard.press('Enter'); await settle(); assert.equal(await selected(), 1);
        assert.equal(await field.count(), 0);
        if (observeOpen) await observeOpen();
        await page.keyboard.press('End'); await focus(last); assert.equal(await selected(), 1);
        if (tabs) assert.equal(await headers.nth(2).isDisabled(), true);
        await page.keyboard.press('Home'); await focus(first); assert.equal(await selected(), 1);
        await page.keyboard.press('Space'); await settle(); assert.equal(await selected(), 0);
        await intoPanel();
        assert.equal(await field.inputValue(), 'Enlarged retained draft');
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
        await settle(); await outOfPanel();
        checks.push('orientation arrows/Home/End browse without selecting, Enter/Space activation, retained panel edits and restore');
        const horizontal = gallery ? demo('Direction and hidden').locator(`cem-${name}:not([hidden])`) : host;
        const row = horizontal.locator(tabs ? '[part=list]' : '[part=steps]');
        const rowHeaders = row.locator('button');
        const enabled = row.locator('button:not(:disabled)');
        const currentBefore = await horizontal.getAttribute('selected-index');
        const entry = row.locator('button[tabindex="0"]');
        await entry.focus(); await settle();
        const local = async control => {
            await focus(control);
            const bounds = await control.evaluate(node => {
                const row = node.closest('[part=list], [part=steps]'), css = getComputedStyle(row);
                const port = row.getBoundingClientRect(), box = node.getBoundingClientRect();
                return { port: port.toJSON(), box: box.toJSON(), clearance: [parseFloat(css.scrollPaddingLeft) || 0, parseFloat(css.scrollPaddingRight) || 0] };
            });
            assert.ok(bounds.box.left >= bounds.port.left + bounds.clearance[0] - 1 && bounds.box.right <= bounds.port.right - bounds.clearance[1] + 1, `header outside local scrollport: ${JSON.stringify(bounds)}`);
            checks.push({ horizontalFocus: bounds });
        };
        await page.keyboard.press('Home'); await local(enabled.first());
        await page.keyboard.press('End'); await local(enabled.last());
        const extent = await row.evaluate(node => ({ width: node.clientWidth, scrollWidth: node.scrollWidth, rtl: getComputedStyle(node).direction === 'rtl', overscroll: getComputedStyle(node).overscrollBehaviorInline }));
        if (extent.scrollWidth > extent.width + 1) {
            const box = await row.evaluate(node => node.getBoundingClientRect().toJSON());
            // Firefox's protocol pointer coordinates follow device pixels under native page zoom.
            const pointerScale = page.context().browser().browserType().name() === 'firefox' ? await page.evaluate(() => devicePixelRatio) : 1;
            for (const end of [true, false]) {
                if (nativePointer) await nativePointer(box.x + box.width / 2, box.y + box.height / 2);
                else await page.mouse.move((box.x + box.width / 2) * pointerScale, (box.y + box.height / 2) * pointerScale);
                await settle();
                assert.ok(await row.evaluate(node => node.matches(':hover')), 'wheel pointer must hit the tested scrollport');
                const delta = (end !== extent.rtl ? 1 : -1) * extent.scrollWidth * 2;
                if (nativePointer) await nativePointer(box.x + box.width / 2, box.y + box.height / 2, delta);
                else await page.mouse.wheel(delta, 0);
                await page.waitForTimeout(300); await settle();
                const hovered = await row.evaluate(node => ({hovered:node.matches(':hover'),target:document.querySelector(':hover > :hover > :hover')?.localName}));
                const visible = await rowHeaders.nth(end ? await rowHeaders.count() - 1 : 0).evaluate(node => {
                    const port = node.closest('[part=list], [part=steps]').getBoundingClientRect(), box = node.getBoundingClientRect();
                    return { visible: box.left >= port.left - 1 && box.right <= port.right + 1, box: box.toJSON(), port: port.toJSON(), scrollLeft: node.closest('[part=list], [part=steps]').scrollLeft };
                });
                assert.ok(visible.visible, `native horizontal wheel must reveal boundary header: ${JSON.stringify({end, extent, hovered, ...visible})}`);
            }
            checks.push({ horizontalWheel: extent });
        }
        await page.keyboard.press('Home'); await local(enabled.first());
        assert.equal(await horizontal.getAttribute('selected-index'), currentBefore);

    } else if (name === 'tree') {
        const host = gallery ? demo('Direction and hidden').locator('cem-tree:not([hidden])') : page.locator('main cem-tree');
        const item = name => host.getByRole('treeitem', { name, exact: true });
        const branch = item('Files'), child = item('README'), last = item('Settings');
        const selection = await host.getAttribute('selected-values');
        const selected = await host.locator('[role=treeitem][aria-selected=true]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-tree-value')));
        checks.push({ treeDensity: await host.getAttribute('data-cem-density') });
        await tabTo(host.locator('[role=treeitem][tabindex="0"]'));
        await page.keyboard.press('Home'); await focus(branch);
        await page.keyboard.press('ArrowRight'); await focus(child);
        await page.keyboard.press('ArrowLeft'); await focus(branch);
        await page.keyboard.press('ArrowLeft'); await settle(); assert.equal(await branch.getAttribute('aria-expanded'), 'false');
        assert.equal(await child.count(), 0);
        await page.keyboard.press('Space'); await settle(); assert.equal(await branch.getAttribute('aria-expanded'), 'true');
        if (observeOpen) await observeOpen();
        await page.keyboard.press('ArrowDown'); await focus(child);
        await host.evaluate(node => { window.cemTreeActivations = []; window.cemTreeObserver = event => window.cemTreeActivations.push(event.detail); node.addEventListener('cem-tree-activate', window.cemTreeObserver); });
        try { await page.keyboard.press('Enter'); await settle(); await focus(child); }
        finally { await host.evaluate(node => node.removeEventListener('cem-tree-activate', window.cemTreeObserver)); }
        assert.deepEqual(await page.evaluate(() => window.cemTreeActivations), [{ value: 'readme' }]);
        await page.keyboard.press('ArrowDown'); await focus(item(gallery ? 'Remote' : 'Locked'));
        await page.keyboard.press('ArrowUp'); await focus(child);
        await page.keyboard.press('End'); await focus(last);
        await page.keyboard.press('Home'); await focus(branch);
        await page.keyboard.press('s'); await focus(last);
        await page.keyboard.press('Home'); await focus(branch);
        assert.equal(await host.getAttribute('selected-values'), selection);
        assert.deepEqual(await host.locator('[role=treeitem][aria-selected=true]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-tree-value'))), selected);
        checks.push('tree parent/child arrows, collapse/Space expand, leaf Enter, Home/End/typeahead, application selection unchanged');
    } else if (['datepicker', 'timepicker'].includes(name)) {
        const date = name === 'datepicker';
        const scope = gallery ? demo(date ? 'Native forms and reset' : 'Native form and reset') : page.locator('main form').first();
        const host = scope.locator(`cem-${name}`), control = host.locator('input[slot=input]');
        const original = await control.inputValue();
        const reset = async () => {
            await scope.getByRole('button', { name: gallery ? date ? 'Reset arrival' : 'Reset' : date ? 'Reset date' : 'Reset values', exact: true }).focus();
            await page.keyboard.press('Enter'); await settle(); assert.equal(await control.inputValue(), original);
        };
        await tabTo(control); await page.keyboard.press('Control+a');
        const typed = date ? '2026-08-12' : '10:00';
        await page.keyboard.type(typed); await page.keyboard.press('Tab'); await settle();
        assert.equal(await control.inputValue(), typed); await reset();
        await tabTo(control); await page.keyboard.press('ArrowDown'); await settle();
        const surface = host.locator(date ? 'dialog' : '[part=popup]');
        assert.equal(await surface.evaluate((node, date) => date ? node.open : node.matches(':popover-open'), date), true);
        const bounds = await surface.evaluate(node => ({ bounds: node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        checks.push({ pickerSurface: bounds });
        assert.ok(bounds.bounds.top >= -1 && bounds.bounds.left >= -1 && bounds.bounds.bottom <= bounds.viewport[1] + 1 && bounds.bounds.right <= bounds.viewport[0] + 1, `picker outside viewport: ${JSON.stringify(bounds)}`);
        if (observeOpen) await observeOpen();
        const activeDay = () => host.locator('[part=day][tabindex="0"]');
        if (date) { await focus(activeDay()); await page.keyboard.press('ArrowRight'); await settle(); await focus(activeDay()); }
        else { await focus(control); await page.keyboard.press('ArrowDown'); await settle(); }
        assert.equal(await control.inputValue(), original);
        await page.keyboard.press('Escape'); await settle(); await focus(control);
        assert.equal(await control.inputValue(), original);
        await page.keyboard.press('ArrowDown'); await settle();
        if (date) {
            await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.inputValue(), original);
            await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
            await focus(host.getByRole('button', { name: 'Apply', exact: true }));
            await page.keyboard.press('Enter');
        } else { await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); }
        await settle(); assert.equal(await control.inputValue(), typed); await focus(control);
        assert.equal(await surface.evaluate((node, date) => date ? node.open : node.matches(':popover-open'), date), false);
        const form = gallery ? scope.locator('form') : scope;
        const fieldName = await control.getAttribute('name');
        assert.deepEqual(await form.evaluate((node, name) => new FormData(node).getAll(name), fieldName), [typed]);
        await reset(); checks.push('native picker editing, cancel, keyboard commit, focus return, form value and reset');
    } else if (name === 'slider') {
        const scope = gallery ? demo('Native form and reset') : page.locator('main form').first();
        const controls = scope.locator('cem-slider input[type=range]');
        const original = await controls.evaluateAll(nodes => nodes.map(node => node.value));
        const start = controls.first(); await tabTo(start);
        await page.keyboard.press('ArrowRight'); await settle(); assert.equal(await start.inputValue(), String(Number(original[0]) + 5));
        await page.keyboard.press('End'); await settle();
        if (gallery) {
            const end = controls.nth(1); assert.equal(await start.inputValue(), await end.inputValue());
            await page.keyboard.press('Tab'); await focus(end); await page.keyboard.press('Home'); await settle();
            assert.equal(await end.inputValue(), await start.inputValue());
            const submitted = await scope.locator('form').evaluate(node => [...new FormData(node).entries()]);
            assert.deepEqual(submitted, [['minimum', '75'], ['maximum', '75']]);
        } else {
            assert.equal(await start.inputValue(), '100'); await page.keyboard.press('Home'); await settle();
            assert.equal(await start.inputValue(), '0'); await focus(start);
        }
        await scope.getByRole('button', { name: gallery ? 'Reset' : 'Reset values', exact: true }).focus();
        await page.keyboard.press('Enter'); await settle();
        assert.deepEqual(await controls.evaluateAll(nodes => nodes.map(node => node.value)), original);
        checks.push('range ArrowRight/Home/End, paired non-crossing and form values where available, reset');
    } else if (name === 'fieldset') {
        const scope = gallery ? demo('Native form ownership') : page.locator('main');
        const control = scope.getByRole('textbox', { name: 'Email', exact: true });
        await edit(control);
        const channel = scope.getByRole('combobox', { name: 'Channel', exact: true });
        await tabTo(channel); await page.keyboard.press('ArrowDown'); await settle();
        if (observeOpen) await observeOpen();
        await page.keyboard.press('End'); await page.keyboard.press('Enter'); await settle();
        assert.equal(await channel.evaluate(node => node.value), 'post'); await focus(channel);
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('Home'); await page.keyboard.press('Enter'); await settle();
        assert.equal(await channel.evaluate(node => node.value), 'email');
        if (gallery) {
            await control.focus(); await page.keyboard.press('Control+a'); await page.keyboard.type('changed@example.test');
            await scope.getByRole('button', { name: 'Reset contact', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.inputValue(), 'reader@example.test');
            assert.equal(await demo('Presence and nested groups').getByRole('textbox').isDisabled(), true);
        }
        checks.push('fieldset nested editing, choice commit/restore, native reset and disabled ownership where available');
    } else if (name === 'list') {
        // This unthemed RTL gallery example inherits the runner's theme; fixed-theme samples do not.
        const scope = gallery ? demo('Direction and hidden') : page.locator('main');
        const control = scope.locator('cem-list:not([hidden]) select');
        const original = await control.inputValue();
        const returnToList = async () => {
            // The gallery list is its final control; use in-document backward/forward navigation.
            await control.focus(); await page.keyboard.press('Shift+Tab');
            assert.equal(await control.evaluate(node => document.activeElement === node), false);
            await page.keyboard.press('Tab'); await focus(control);
        };
        await returnToList();
        await page.keyboard.press('Home'); await settle(); assert.equal(await control.inputValue(), 'image');
        await page.keyboard.press('ArrowDown'); await settle(); assert.equal(await control.inputValue(), 'document');
        await page.keyboard.press('End'); await settle(); assert.equal(await control.inputValue(), 'document');
        await focus(control); await returnToList();
        await page.keyboard.press(original === 'image' ? 'Home' : 'End'); await settle();
        assert.equal(await control.inputValue(), original);
        checks.push('native list Home/Down/End, disabled option skipped, reverse Tab, restore');
    } else if (name === 'suggestions') {
        const scopes = gallery ? [demo('cem-field form integration'), demo('cem-text-field form integration')] : [page.locator('main form').first()];
        for (const scope of scopes) {
            const host = scope.locator('cem-suggestions'), control = host.getByRole('combobox');
            const original = await control.inputValue(); await tabTo(control);
            await page.keyboard.press('Control+a'); await page.keyboard.type('Be'); await settle();
            await page.keyboard.press('ArrowDown'); await settle();
            await focus(control);
            const surface = host.locator('[part=surface]');
            assert.equal(await surface.evaluate(node => node.matches(':popover-open')), true);
            const popup = await surface.evaluate(node => ({ bounds: node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
            checks.push({ suggestionsPopup: popup });
            if (observeOpen) await observeOpen();
            assert.ok(popup.bounds.top >= -1 && popup.bounds.left >= -1 && popup.bounds.bottom <= popup.viewport[1] + 1 && popup.bounds.right <= popup.viewport[0] + 1, `suggestions popup outside viewport: ${JSON.stringify(popup)}`);
            assert.ok(await control.evaluate(node => !!node.ownerDocument.getElementById(node.getAttribute('aria-activedescendant'))));
            await page.keyboard.press('Escape'); await settle(); assert.equal(await control.inputValue(), 'Be');
            assert.equal(await surface.evaluate(node => node.matches(':popover-open')), false);
            await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.inputValue(), 'b'); await focus(control);
            const form = gallery ? scope.locator('form') : scope;
            assert.deepEqual(await form.evaluate(node => new FormData(node).getAll('letter')), ['b']);
            await page.keyboard.press('Tab'); await settle(); assert.equal(await control.inputValue(), 'b');
            await scope.getByRole('button', { name: 'Reset', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await control.inputValue(), original);
            checks.push('suggestions editor focus, filtering, active descendant, popup fit, Escape, commit, form value, blur/reset');
        }
    } else if (name === 'tooltip') {
        const scope = gallery ? demo('Native editor and stable description') : page.locator('main');
        const trigger = gallery ? scope.getByRole('textbox', { name: 'Account name', exact: true }) : scope.getByRole('button', { name: 'External tooltip launcher', exact: true });
        const description = await trigger.getAttribute('aria-describedby');
        await tabTo(trigger); await settle(); await focus(trigger);
        const tip = scope.locator('cem-tooltip [role=tooltip]');
        assert.equal(await tip.evaluate(node => node.matches(':popover-open')), true);
        await observeOpen?.();
        assert.equal(await trigger.getAttribute('aria-describedby'), description);
        const tooltip = await tip.evaluate(node => ({ text: node.textContent, bounds: node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        checks.push({ tooltip });
        assert.ok(tooltip.bounds.top >= -1 && tooltip.bounds.bottom <= tooltip.viewport[1] + 1 && tooltip.bounds.left >= -1 && tooltip.bounds.right <= tooltip.viewport[0] + 1, `tooltip outside viewport: ${JSON.stringify(tooltip)}`);
        await page.keyboard.press('Escape'); await settle(); assert.equal(await tip.evaluate(node => node.matches(':popover-open')), false);
        await focus(trigger); assert.equal(await trigger.getAttribute('aria-describedby'), description);
        await page.keyboard.press('Tab'); checks.push('supplemental focus tooltip, unchanged description, Escape retains trigger focus');
    } else throw new Error(`Unsupported family ${name}`);
    return checks;
}
