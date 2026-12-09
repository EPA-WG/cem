import assert from 'node:assert/strict';

export async function inspectPayload(hosts, checks) {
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
}
