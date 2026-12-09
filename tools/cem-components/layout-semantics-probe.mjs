import assert from 'node:assert/strict';

async function inspectPassiveLayout(roots, checks) {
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
}

export async function inspectLayout(hosts, name, checks) {
    await inspectPassiveLayout(hosts.locator('[part=root]'), checks);
    await inspectPassiveLayout(hosts.locator('[part=root] > p'), checks);
    const states = await hosts.evaluateAll(nodes => nodes.map(node => {
        const root = node.querySelector('[part=root]'), css = getComputedStyle(root), r = root.getBoundingClientRect();
        const children = [...root.children].filter(n => n.localName === 'p').map(n => n.getBoundingClientRect());
        return { gap: node.getAttribute('gap') || 'md', columns: node.getAttribute('columns') || 'auto',
            display: css.display, direction: css.flexDirection, tracks: css.gridTemplateColumns, gapSize: css.gap,
            count: children.length, contained: children.every(c => c.left >= r.left - 1 && c.right <= r.right + 1 && c.top >= r.top - 1 && c.bottom <= r.bottom + 1),
            ordered: children.every((c,i) => !i || c.top >= children[i-1].top - 1),
            overlap: children.some((c,i) => children.slice(i+1).some(d => c.right > d.left + 1 && c.left < d.right - 1 && c.bottom > d.top + 1 && c.top < d.bottom - 1)) };
    }));
    assert.ok(states.length);
    for (const state of states) {
        assert.equal(state.display, name === 'stack' ? 'flex' : 'grid');
        assert.equal(state.count, name === 'stack' ? 3 : 4);
        assert.ok(state.contained && state.ordered && !state.overlap, `layout: ${JSON.stringify(state)}`);
        if (name === 'stack') assert.equal(state.direction, 'column');
        else if (/^[1-4]$/.test(state.columns)) assert.equal(state.tracks.split(' ').length, Number(state.columns));
    }
    checks.push({ layout: states }); return states;
}

export async function inspectDivider(hosts, name, checks) {
    const states = await hosts.evaluateAll(nodes => nodes.map(node => {
        const root = node.querySelector('[part=root]'), r = root.getBoundingClientRect(), parent = node.parentElement.getBoundingClientRect();
        return { decorative: node.hasAttribute('decorative'), expected: node.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal',
            role: root.getAttribute('role'), hidden: root.getAttribute('aria-hidden'), orientation: root.getAttribute('aria-orientation'),
            passive: !root.hasAttribute('tabindex'), width: r.width, height: r.height,
            contained: r.left >= parent.left - 1 && r.right <= parent.right + 1 && r.top >= parent.top - 1 && r.bottom <= parent.bottom + 1 };
    }));
    assert.ok(states.length);
    for (const state of states) {
        assert.equal(state.role, state.decorative ? null : 'separator');
        assert.equal(state.hidden, state.decorative ? 'true' : null);
        assert.equal(state.orientation, state.decorative ? null : state.expected);
        assert.ok(state.passive && state.contained && state.width > 0 && state.height > 0, `divider: ${JSON.stringify(state)}`);
    }
    checks.push({ dividers: states }); return states;
}
