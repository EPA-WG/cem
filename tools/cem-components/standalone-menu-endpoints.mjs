// Test entry separately from movement and invocation. Starting the latter
// at a valid middle target avoids "passing" a guard by missing focus.
export function endpointProfiles(engine) {
    const pointer = engine === 'chromium' ? ['mouse', 'touch'] : ['mouse'];
    const activation = ['Enter', 'Space', ...pointer];
    const profiles = [];
    function add(policy, inputs, timing = 'ready') {
        profiles.push({ timing, policy, inputs });
    }
    for (const kind of ['first', 'last', 'all', 'native']) {
        add('entry-' + kind, [...activation, 'ArrowDown', 'ArrowUp']);
        for (const timing of ['empty', 'missing']) {
            add('entry-' + kind, ['ArrowDown', 'ArrowUp'], timing);
        }
    }
    for (const side of ['first', 'last']) {
        add('auto-' + side, [side === 'first' ? 'ArrowDown' : 'ArrowUp']);
        add('reference-' + side, [side === 'first' ? 'ArrowUp' : 'ArrowDown']);
        for (const kind of ['button', 'link']) for (const state of ['blocked', 'enabled']) {
            add([kind, side, state].join('-'), activation);
        }
    }
    for (const kind of ['aria', 'native']) add('navigate-' + kind, ['Enter']);
    return profiles;
}

export async function prepareEndpoints(policy) {
    const { host, first, last, chosen, box, menuHost, record, settle } = window.review;
    const { connectKeynav } = await import('/packages/cem-elements/dist/lib/composite-navigation.js');
    const { handleMenuKeydown } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    connectKeynav(menuHost, null, handleMenuKeydown);
    const [test, side, state] = policy.split('-');
    const endpoint = side === 'first' ? first : last;
    const block = node => node.setAttribute('aria-disabled', 'true');
    if (side === 'native') first.disabled = last.disabled = true;
    else if (side === 'all' || side === 'aria') {
        block(first);
        block(last);
        if (side === 'all') block(chosen);
    } else if (!state || state === 'blocked') block(endpoint);

    if (test === 'auto') host.setAttribute('focus-target', 'auto');
    if (test === 'reference') {
        endpoint.setAttribute('interaction-name', 'unavailable');
        host.setAttribute('focus-target', '@unavailable');
    }
    if (test === 'navigate' || state) host.setAttribute('focus-target', '@chosen');
    if (state) {
        let item = endpoint;
        if (test === 'link') {
            item = document.createElement('a');
            item.href = '#destination';
            item.textContent = endpoint.textContent;
            if (state === 'blocked') block(item);
            endpoint.replaceWith(item);
        } else {
            const sink = document.createElement('div');
            sink.id = 'destination';
            document.body.append(sink);
            item.setAttribute('commandfor', sink.id);
            item.setAttribute('command', '--choose');
            sink.addEventListener('command', e => record('command', {
                trusted: e.isTrusted, source: e.source?.textContent, command: e.command,
            }));
        }
        const clicks = [];
        window.addEventListener('click', e => {
            if (e.target === item) clicks.push(e);
        }, true);
        item.addEventListener('click', e => record('item-click', { trusted: e.isTrusted }));
        window.review.clicks = clicks;
        window.review.item = item;
    }
    menuHost.addEventListener('cem-popup-dismiss', () => record('dismiss'));
    window.review.snapshot = type => record(type, {
        items: Array.from(box.children, node => ({
            label: node.textContent, role: node.getAttribute('role'), tabindex: node.getAttribute('tabindex'),
            aria: node.getAttribute('aria-disabled'), disabled: node.matches(':disabled'),
        })),
    });
    await settle();
}

export async function exerciseEndpoints(page, { policy, timing, input }) {
    const [test, side, state] = policy.split('-');
    await page.evaluate(async timing => {
        const { menuHost, box, first, chosen, last, settle, snapshot } = window.review;
        await settle();
        snapshot('opened');
        if (timing === 'missing') {
            menuHost.append(box);
            await settle();
        }
        if (timing !== 'ready') {
            // Present the entire group in one synchronization for both directions.
            box.append(first, chosen, last);
            await settle();
        }
        snapshot('complete');
    }, timing);
    if (test === 'navigate' || state) {
        const keys = state ? [side === 'first' ? 'ArrowUp' : 'ArrowDown'] :
            ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'End', 'Home'];
        for (const key of keys) {
            await page.keyboard.press(key);
            await page.evaluate(key => window.review.record('move', { key }), key);
        }
    }
    if (!state) return;
    if (input === 'mouse' || input === 'touch') {
        // Playwright locator.click waits for aria-disabled to clear. Exercise
        // the actual hit target and observe prevention after native dispatch.
        const { x, y } = await page.evaluate(() => {
            const { item, record } = window.review;
            const rect = item.getBoundingClientRect();
            const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
            record('hit', { direct: document.elementFromPoint(x, y) === item });
            return { x, y };
        });
        if (input === 'touch') await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
    } else await page.keyboard.press(input);
    await page.evaluate(async () => {
        const { clicks, settle, record, item } = window.review;
        await settle();
        record('invocation', {
            clicks: clicks.map(e => ({ trusted: e.isTrusted, prevented: e.defaultPrevented })),
            hash: location.hash, supportsCommand: 'commandForElement' in item,
        });
    });
}
