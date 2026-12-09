import assert from 'node:assert/strict';

export async function inspectPreview(hosts, name, checks) {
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
}
