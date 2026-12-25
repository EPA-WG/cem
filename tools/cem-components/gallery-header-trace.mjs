// Browser-side observations only. The driver waits on attachment, never a
// layout or accessibility query, before issuing the early keyboard input.
export function observeHeader({ fallback, activation, dropdownFirst, earlier }) {
    performance.setResourceTimingBufferSize(4096);
    const events = [];
    const ids = new WeakMap();
    let next = 0;
    function id(node) {
        if (!node) return null;
        if (!ids.has(node)) ids.set(node, ++next);
        return ids.get(node);
    }
    const targets = {
        link: 'header [part=index] a',
        theme: 'header cem-theme-switch [part=trigger] button',
    };
    const find = name => document.querySelector(targets[name]);
    const popupSelector = 'header cem-theme-switch [part=popup]';
    function label(node) {
        if (activation && node?.closest?.(popupSelector)) {
            if (node.matches(popupSelector)) return 'popup';
            return node.matches('button') ? node.getAttribute('aria-label') : node.localName;
        }
        return Object.keys(targets).find(k => node?.matches?.(targets[k])) ?? node?.localName;
    }
    const attached = {};
    for (const key of Object.keys(targets)) {
        let resolve;
        const promise = new Promise(done => { resolve = done; });
        attached[key] = { promise, resolve };
    }
    function record(type, detail) {
        events.push({ type, at: performance.now(), ...detail });
    }
    for (const tag of ['cem-icon-button', 'cem-theme-switch', 'cem-icon']) {
        customElements.whenDefined(tag).then(() => record('defined', { tag }));
    }
    function bound(button, popup) {
        return !!button && !!popup && popup.popover === 'auto' && button.popoverTargetElement === popup
            && button.popoverTargetAction === 'toggle' && button.getAttribute('aria-controls') === popup.id;
    }
    if (earlier) customElements.whenDefined('cem-dropdown').then(() => record('defined', { tag: 'cem-dropdown' }));
    const previous = {};
    const observer = new MutationObserver(() => {
        if (dropdownFirst || earlier) {
            const dropdown = document.querySelector('header cem-theme-switch > cem-dropdown[part=menu]');
            const host = document.querySelector('header cem-theme-switch > [part=trigger]');
            const button = find('theme');
            const popup = document.querySelector(popupSelector);
            const order = {
                dropdown: id(dropdown), host: id(host), button: id(button), popup: id(popup),
                first: !!dropdown && dropdown.nextElementSibling === host && !!host,
                bound: bound(button, popup),
            };
            const signature = JSON.stringify(order);
            if (signature !== previous.order && (dropdown || host || previous.order)) {
                record('order', order);
                previous.order = signature;
            }
        }
        for (const key of Object.keys(targets)) {
            const node = find(key);
            const glyph = node?.querySelector('[part~=glyph]');
            const state = [id(node), id(node?.querySelector('cem-icon')), id(glyph), node?.textContent.trim()];
            const signature = JSON.stringify(state);
            if (previous[key] !== signature && (node || previous[key])) {
                record('dom', { key, node: state[0], icon: state[1], glyph: state[2], text: state[3],
                    ...(fallback ? { sample: sample(key) } : {}) });
                previous[key] = signature;
                if (node) attached[key].resolve();
            }
        }
    });
    observer.observe(document, {
        childList: true, subtree: true, characterData: true,
        ...((dropdownFirst || earlier) && { attributeFilter: ['popover', 'popovertarget', 'popovertargetaction', 'aria-controls'] }),
    });

    const visible = node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    function textVisible(node, text) {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const run = walker.currentNode;
            if (run.data.trim() !== text || !visible(run.parentElement)) continue;
            const range = document.createRange();
            range.selectNodeContents(run);
            const box = range.getBoundingClientRect();
            if (box.width > 0 && box.height > 0) return true;
        }
        return false;
    }
    function sample(key) {
        const node = find(key);
        if (!node) return null;
        const { x, y, width, height } = node.getBoundingClientRect();
        const glyph = node.querySelector('[part~=glyph]');
        const literal = node.querySelector('[part~=literal]');
        const popup = document.querySelector(popupSelector);
        const css = getComputedStyle(node);
        return {
            id: id(node), width, height, visible: visible(node) && width > 0 && height > 0,
            hit: width > 0 && height > 0 && node.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
            focused: node === document.activeElement, ring: node.matches(':focus-visible'),
            name: node.getAttribute('aria-label'), inert: !!node.closest('[inert]'),
            enabled: node.tabIndex >= 0 && !node.matches(':disabled,[aria-disabled=true]'),
            density: node.closest('[data-cem-density]')?.dataset.cemDensity,
            minHeight: css.minHeight, zone: css.getPropertyValue('--cem-coupling-zone-min').trim(),
            text: key === 'link' && textVisible(node, 'Playground'),
            glyph: glyph && textVisible(glyph, key === 'link' ? '⌂' : '◐') ? glyph.textContent.trim() : null,
            ...(fallback ? {
                literal: literal && textVisible(literal, '◐') ? '◐' : null,
                literalHidden: literal?.getAttribute('aria-hidden'),
                glyphs: [...node.querySelectorAll('[part~=literal],[part~=glyph]')].filter(visible).length,
                independent: key === 'link' && [...node.childNodes].some(child =>
                    child.nodeType === Node.TEXT_NODE && child.data.trim() === 'Playground'),
            } : {}),
            bound: key === 'theme' && bound(node, popup),
        };
    }
    function menu() {
        const popup = document.querySelector(popupSelector);
        const active = document.activeElement;
        return {
            id: id(popup), open: !!popup?.matches(':popover-open'),
            targeted: !!popup && find('theme')?.popoverTargetElement === popup,
            inside: !!popup?.contains(active), activeId: id(active),
            items: popup?.querySelectorAll('cem-menu button').length ?? 0,
        };
    }
    const view = () => ({
        active: label(document.activeElement), link: sample('link'), theme: sample('theme'),
        ...(activation && { menu: menu() }),
    });
    const eventsToWatch = ['keydown', 'keyup', 'focusin', 'focusout', 'click'];
    if (activation) eventsToWatch.push('beforetoggle', 'toggle');
    for (const type of eventsToWatch) {
        document.addEventListener(type, event => {
            const at = performance.now();
            if (type.endsWith('toggle') && !event.target.matches?.(popupSelector)) return;
            record(type, { at, target: label(event.target), trusted: event.isTrusted, key: event.key, shift: event.shiftKey,
                ...(activation && { targetId: id(event.target), state: event.newState, code: event.code }),
                ...view() });
        }, true);
    }
    let last, frame;
    const frames = { link: 0, theme: 0 };
    function observeFrame() {
        const at = performance.now();
        const snapshot = view();
        for (const key of Object.keys(targets)) if (snapshot[key]) frames[key]++;
        const signature = JSON.stringify(snapshot);
        if (signature !== last) record('frame', { at, ...snapshot });
        last = signature;
        frame = requestAnimationFrame(observeFrame);
    }
    frame = requestAnimationFrame(observeFrame);
    window.headerTrace = {
        async wait(key) {
            let timer;
            try {
                const ready = key === 'upgrade'
                    ? Promise.all([attached.link.promise, customElements.whenDefined('cem-icon')])
                    : attached[key].promise;
                await Promise.race([ready, new Promise((_, fail) => {
                    timer = setTimeout(() => fail(Error('missing ' + key)), 45000);
                })]);
                record('dispatch', { key });
            } finally { clearTimeout(timer); }
        },
        async observe(phase) {
            await new Promise(done => setTimeout(done, 250));
            record(phase, view());
        },
        async settle() {
            const runtime = window.cemPlaygroundRuntime;
            const all = selector => [...document.querySelectorAll(selector)];
            const declarations = all('cem-element[tag="cem-icon"],cem-element[tag="cem-icon-button"]');
            await Promise.all(declarations.map(node => runtime.whenDeclarationSettled(node)));
            await Promise.all(all('header cem-icon-button,header cem-icon,header cem-theme-switch')
                .map(node => runtime.whenRenderSettled(node)));
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            record('settled', view());
            return declarations.map(node => ({
                tag: node.getAttribute('tag'), owner: node.parentElement.localName,
                src: node.getAttribute('src'), header: !!node.closest('header'),
                diagnostics: runtime.diagnosticsFor(node).map(d => d.code),
            }));
        },
        finish() {
            observer.disconnect();
            cancelAnimationFrame(frame);
            record('end', view());
            const resources = performance.getEntriesByType('resource')
                .filter(e => e.name.endsWith('.xhtml'))
                .map(e => [new URL(e.name).pathname, e.startTime, e.responseEnd]);
            return { events, resources, frames };
        },
    };
}
