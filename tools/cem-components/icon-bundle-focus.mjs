// Observe from document startup. Do not patch browser focus APIs or assign focus.
export function observeBundle() {
    const ids = new WeakMap();
    let nextId = 0;
    const events = [];
    const selectors = {
        link: 'header [part=index] a',
        theme: 'header cem-theme-switch [part=trigger] button',
        task: 'main > cem-dialog [part~=trigger]',
        shell: 'main > cem-dialog-shell [part~=trigger]',
        draft: 'input[aria-label="Draft"]',
    };
    function describe(node) {
        if (!node?.matches) return null;
        if (!ids.has(node)) ids.set(node, ++nextId);
        const name = Object.keys(selectors).find(key => node.matches(selectors[key])) ?? node.localName;
        return { id: ids.get(node), name, parent: node.parentElement?.localName, connected: node.isConnected,
            label: node.getAttribute('aria-label') ?? node.getAttribute('name'),
            autofocus: node.hasAttribute('autofocus'), dialog: node.closest('dialog')?.open ?? null };
    }
    function log(type, data) {
        events.push({ type, time: performance.now(), active: describe(document.activeElement), scroll: scrollY, ...data });
    }
    for (const type of ['focus', 'blur', 'focusin', 'focusout', 'keydown', 'keyup', 'click']) {
        document.addEventListener(type, event => log(type, { target: describe(event.target),
            key: event.key, shift: event.shiftKey, trusted: event.isTrusted }), true);
    }
    let draft, previous;
    const observer = new MutationObserver(() => {
        draft = document.querySelector(selectors.draft) ?? draft;
        if (!draft) return;
        const state = describe(draft);
        const signature = JSON.stringify(state);
        if (signature !== previous) {
            log('draft', { target: state, defined: !!customElements.get('cem-dialog') });
            previous = signature;
        }
    });
    observer.observe(document, { subtree: true, childList: true });
    function describeControl(node) {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { ...describe(node), width, height, tabIndex: node.tabIndex,
            visible: node.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
            hit: node.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
            focusVisible: node.matches(':focus-visible'),
            density: node.closest('[data-cem-density]')?.dataset.cemDensity,
            zone: getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim() };
    }
    window.bundleTrace = {
        events,
        settled() {
            log('settled');
            const nodes = [...document.querySelectorAll('a[href],button,input,textarea,select,[tabindex]')];
            return nodes.filter(n => n.tabIndex >= 0 && !n.matches(':disabled') && !n.closest('[inert]')
                && n.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
                .map(describeControl);
        },
        current: () => describeControl(document.activeElement),
    };
}

export async function walkBundle(page, row) {
    const trace = row.trace;
    const current = () => page.evaluate(() => window.bundleTrace.current());
    const walk = trace.walk = [];
    // Starting at task after the original three keys, check whether the
    // earlier controls can still be reached by native reverse traversal.
    async function reach(target, key) {
        for (let i = 0; i < 24; i++) {
            if ((await current()).name === target) return;
            await page.keyboard.press(key);
            walk.push({ key, ...await current() });
        }
        throw Error('did not reach ' + target);
    }
    await reach('link', 'Shift+Tab');
    await reach('task', 'Tab');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('main > cem-dialog dialog')?.open);
    trace.open = await current();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('main > cem-dialog dialog')?.open);
    trace.closed = await current();
}
