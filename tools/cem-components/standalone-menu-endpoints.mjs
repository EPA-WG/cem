// Mixed menus start activation checks at a valid middle target and move
// by arrow. All-ARIA-disabled menus invoke directly after directional entry.
export function endpointOpening(policy, input) {
    const [, side, state] = policy.split('-');
    if (state === 'all') return side === 'last' ? 'ArrowUp' : 'ArrowDown';
    return state ? 'Enter' : input;
}

export function endpointProfiles(engine, arm, projected = false) {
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
    if (['aria', 'shared'].includes(arm)) {
        for (const timing of ['ready', 'empty', 'missing']) {
            add('entry-excluded', ['ArrowDown', 'ArrowUp'], timing);
            for (const side of ['first', 'last']) for (const kind of ['button', 'link']) {
                add([kind, side, 'all'].join('-'), activation, timing);
            }
        }
    }
    // Model the button branch of cem-menu-item. Its link branch uses a
    // different disabled contract (no href), unlike our direct native links.
    return projected ? profiles.filter(row => !row.policy.startsWith('link-')) : profiles;
}

export async function prepareEndpoints({ policy, projected }) {
    const { host, first, last, chosen, box, menuHost, record, settle } = window.review;
    const { connectKeynav } = await import('/packages/cem-elements/dist/lib/composite-navigation.js');
    const { handleMenuKeydown } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    connectKeynav(menuHost, null, handleMenuKeydown);
    const [test, side, state] = policy.split('-');
    const endpoint = side === 'first' ? first : last;
    const block = node => node.setAttribute('aria-disabled', 'true');
    if (side === 'native') first.disabled = last.disabled = true;
    else if (side === 'excluded') {
        block(first);
        first.hidden = true;
        block(last);
        last.inert = true;
    } else if (side === 'all' || side === 'aria' || state === 'all') {
        block(first);
        block(last);
        if (side === 'all' || state === 'all') block(chosen);
    } else if (!state || state === 'blocked') block(endpoint);

    if (test === 'auto') host.setAttribute('focus-target', 'auto');
    if (test === 'reference') {
        endpoint.setAttribute('interaction-name', 'unavailable');
        host.setAttribute('focus-target', '@unavailable');
    }
    if (test === 'navigate' || (state && state !== 'all')) host.setAttribute('focus-target', '@chosen');
    if (state) {
        let item = endpoint;
        if (test === 'link') {
            item = document.createElement('a');
            item.href = '#destination';
            item.textContent = endpoint.textContent;
            if (state !== 'enabled') block(item);
            if (endpoint.isConnected) endpoint.replaceWith(item);
            window.review[side] = item;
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
    if (projected) {
        const ready = first.isConnected;
        const wrappers = [first, chosen, last].map(item => {
            const wrapper = document.createElement('cem-menu-item');
            if (item.getAttribute('aria-disabled') === 'true') block(wrapper);
            item.setAttribute('part', 'control');
            wrapper.append(item);
            return wrapper;
        });
        window.review.wrappers = wrappers;
        if (ready) box.append(...wrappers);
    }
    menuHost.addEventListener('cem-popup-dismiss', () => record('dismiss'));
    window.review.snapshot = type => record(type, {
        items: Array.from(box.querySelectorAll('button,a'), node => ({
            projected: node.matches('cem-menu-item > [part=control]'),
            parentAria: node.parentElement.getAttribute('aria-disabled'),
            label: node.textContent, role: node.getAttribute('role'), tabindex: node.getAttribute('tabindex'),
            aria: node.getAttribute('aria-disabled'), disabled: node.matches(':disabled'),
            hidden: node.hidden, inert: node.inert,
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
            box.append(...(window.review.wrappers ?? [first, chosen, last]));
            await settle();
        }
        snapshot('complete');
    }, timing);
    if (test === 'navigate' || (state && state !== 'all')) {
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
