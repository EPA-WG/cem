import assert from 'node:assert/strict';

export async function inspectProgress(host, spinner, checks) {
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
}
