import assert from 'node:assert/strict';

export async function inspectIdentity(hosts, name, checks) {
    const states = await hosts.evaluateAll(nodes => nodes.map(host => {
        const root = host.querySelector('[part=content], [part=root]'), bounds = root.getBoundingClientRect();
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), boxes = [];
        while (walker.nextNode()) {
            if (!walker.currentNode.textContent.trim() || walker.currentNode.parentElement.closest('[part~=glyph]')) continue;
            const range = document.createRange(); range.selectNodeContents(walker.currentNode); boxes.push(...range.getClientRects());
        }
        const glyph = host.querySelector('[part=icon]');
        const scroll = host.closest('.demo-scroll-region'), scrollBounds = scroll?.getBoundingClientRect();
        const scrollContained = !!scroll && ['auto', 'scroll'].includes(getComputedStyle(scroll).overflowX)
            && scrollBounds.left >= -1 && scrollBounds.right <= innerWidth + 1
            && bounds.left + scroll.scrollLeft >= scrollBounds.left - 1
            && bounds.right + scroll.scrollLeft <= scrollBounds.left + scroll.scrollWidth + 1;
        return { text: root.textContent.trim(), role: root.getAttribute('role'), label: root.getAttribute('aria-label'),
            expectedLabel: host.getAttribute('label') ?? 'Avatar', glyphName: glyph?.getAttribute('aria-label'), glyphRole: glyph?.getAttribute('role'),
            glyphHidden: glyph?.getAttribute('aria-hidden'), expectedGlyphName: host.getAttribute('aria-label') || null,
            passive: !root.querySelector('button,input,select,textarea,[tabindex]') && !root.hasAttribute('tabindex') && !host.hasAttribute('tabindex'),
            links: root.querySelectorAll('a[href]').length,
            contained: boxes.every(b => b.left >= bounds.left - 1 && b.right <= bounds.right + 1),
            scrollContained, viewportContained: bounds.left >= -1 && bounds.right <= innerWidth + 1,
            width: bounds.width, height: bounds.height, glyph: !!glyph, variant: host.getAttribute('variant'),
            direction: root.getAttribute('data-direction'), expectedDirection: host.getAttribute('direction') || 'row' };
    }));
    assert.ok(states.length);
    for (const state of states) {
        assert.ok(state.passive && state.contained && (state.viewportContained || state.scrollContained), `identity content: ${JSON.stringify(state)}`);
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
}
