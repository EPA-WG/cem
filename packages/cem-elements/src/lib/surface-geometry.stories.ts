import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, waitFor } from 'storybook/test';
import { checkpointPopupGeometry, positionPopup, preparePopupGeometry, createCemSurfaceGeometryLease, fitNativeSurface, releasePopupGeometry, observePopupGeometry } from './popup-controller.js';
import { connectCemNativeSurface } from './native-surface.js';

export default { title: 'CEM Elements/Surface Geometry Leases', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
function required(root: ParentNode, selector: string): HTMLElement {
    const node = root.querySelector<HTMLElement>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
}
async function frames(): Promise<void> {
    for (let i = 0; i < 3; i++) await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
}
const fixture = () => '<section><input aria-label="First anchor" style="position:fixed;left:30px;top:40px;width:80px"><input aria-label="Second anchor" style="position:fixed;left:300px;top:40px;width:100px"><div popover="manual" style="width:70px;height:30px">First surface</div><div popover="manual" style="width:90px;height:30px">Second surface</div></section>';

export const IndependentSurfacesAndObserverLifetimes: Story = {
    render: fixture,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), a = required(host, 'input'), b = required(host, 'input:nth-of-type(2)'),
            first = required(host, 'div'), second = required(host, 'div:nth-of-type(2)');
        let firstUpdates = 0, secondUpdates = 0;
        const one = createCemSurfaceGeometryLease(host, first, () => { firstUpdates++; one.fit(a, undefined, 'block-end start'); });
        const two = createCemSurfaceGeometryLease(host, second, () => { secondUpdates++; two.fit(b, undefined, 'block-end start'); });
        first.showPopover(); second.showPopover();
        try {
            await expect(one.fit(a, undefined, 'block-end start')).toBe(true);
            await expect(two.fit(b, undefined, 'block-end start')).toBe(true);
            await frames(); const beforeFirst = firstUpdates, beforeSecond = secondUpdates;
            a.style.width = '120px';
            await waitFor(() => expect(firstUpdates).toBeGreaterThan(beforeFirst));
            await frames(); await expect(secondUpdates).toBe(beforeSecond);
            one.release(); const afterRelease = firstUpdates, stillSecond = secondUpdates;
            a.style.width = '140px'; b.style.width = '150px';
            await waitFor(() => expect(secondUpdates).toBeGreaterThan(stillSecond));
            await frames(); await expect(firstUpdates).toBe(afterRelease);
            await expect(first.style.position).toBe('');
            await expect(second.style.position).toBe('fixed');
            await expect(first.matches(':popover-open')).toBe(true);
            await expect(second.matches(':popover-open')).toBe(true);
        } finally { one.release(); two.release(); first.hidePopover(); second.hidePopover(); }
    },
};

export const AuthoredClaimsAndStaleLeaseFences: Story = {
    render: fixture,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), anchor = required(host, 'input'), panel = required(host, 'div');
        panel.style.setProperty('left', '7px', 'important'); panel.style.overflow = 'hidden'; panel.setAttribute('data-placement', 'authored');
        panel.style.setProperty('margin-left', '13px', 'important'); panel.style.marginTop = '3px';
        panel.style.setProperty('overflow-x', 'hidden', 'important'); panel.style.overflowY = 'scroll';
        const lease = createCemSurfaceGeometryLease(host, panel, () => undefined);
        panel.showPopover();
        try {
            await expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            await expect(() => createCemSurfaceGeometryLease(host, panel, () => undefined)).toThrow('already has a geometry owner');
            await expect(fitNativeSurface(host, panel, anchor, undefined, 'block-end start')).toBe(false);
            releasePopupGeometry(panel); await expect(panel.style.position).toBe('fixed');
            panel.style.setProperty('left', '41px', 'important'); panel.style.color = 'purple';
            panel.setAttribute('data-placement', 'new-authored');
            await expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            lease.release();
            await expect(panel.style.left).toBe('41px'); await expect(panel.style.getPropertyPriority('left')).toBe('important');
            await expect(panel.style.overflowX).toBe('hidden'); await expect(panel.style.getPropertyPriority('overflow-x')).toBe('important');
            await expect(panel.style.overflowY).toBe('scroll');
            await expect(panel.style.marginLeft).toBe('13px'); await expect(panel.style.getPropertyPriority('margin-left')).toBe('important');
            await expect(panel.style.marginTop).toBe('3px'); await expect(panel.style.color).toBe('purple');
            await expect(panel.getAttribute('data-placement')).toBe('new-authored');
            const next = createCemSurfaceGeometryLease(host, panel, () => undefined);
            try {
                const copyUrl = new URL('./surface-geometry.ts', import.meta.url); copyUrl.searchParams.set('fixture-copy', 'independent');
                const copy = await import(/* @vite-ignore */ copyUrl.href) as typeof import('./surface-geometry.js');
                await expect(() => copy.claimSurfaceGeometry(panel)).toThrow('already has a geometry owner');
                await expect(next.fit(anchor, undefined, 'block-start start')).toBe(true);
                const left = panel.style.left; lease.release();
                await expect(lease.valid).toBe(false); await expect(lease.fit(anchor, undefined, 'center')).toBe(false);
                await expect(panel.style.left).toBe(left); await expect(next.valid).toBe(true);
                panel.style.setProperty('top', '53px', 'important'); next.reset();
                await expect(panel.style.top).toBe('53px'); await expect(panel.style.getPropertyPriority('top')).toBe('important');
                await expect(next.valid).toBe(true);
            } finally { next.release(); }
        } finally { lease.release(); panel.hidePopover(); }
    },
};

export const ResetCancelsQueuedWorkAndLegacyObserversStayIndependent: Story = {
    render: fixture,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), anchor = required(host, 'input'), panel = required(host, 'div');
        let updates = 0;
        const lease = createCemSurfaceGeometryLease(host, panel, () => { updates++; lease.fit(anchor, undefined, 'block-end start'); });
        panel.showPopover();
        try {
            lease.fit(anchor, undefined, 'block-end start'); await frames(); const before = updates;
            anchor.classList.add('changed'); await Promise.resolve(); lease.reset();
            await frames(); await expect(updates).toBe(before); await expect(panel.style.position).toBe('');
            await expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            lease.release(); let old = 0, current = 0;
            const stopOld = observePopupGeometry(host, () => old++), stopCurrent = observePopupGeometry(host, () => current++);
            const other = required(host, 'input:nth-of-type(2)'), second = required(host, 'div:nth-of-type(2)');
            try {
                fitNativeSurface(host, panel, anchor, undefined, 'block-end start'); await frames(); stopOld();
                fitNativeSurface(host, panel, other, undefined, 'block-end start'); await frames();
                const beforeOld = old, beforeCurrent = current; other.style.width = '170px';
                await waitFor(() => expect(current).toBeGreaterThan(beforeCurrent));
                await frames(); await expect(old).toBe(beforeOld);
                second.showPopover(); fitNativeSurface(host, second, anchor, undefined, 'block-end start'); await frames();
                releasePopupGeometry(panel); const afterFirst = current; anchor.style.width = '190px';
                await waitFor(() => expect(current).toBeGreaterThan(afterFirst));
            } finally { stopOld(); stopCurrent(); releasePopupGeometry(panel); releasePopupGeometry(second); second.hidePopover(); }
        } finally { lease.release(); panel.hidePopover(); }
    },
};

export const NativeRegistrationRejectsAnotherProfile: Story = {
    render: () => '<section><button>Invoker</button><dialog popover="manual" aria-label="Task" style="width:140px;height:70px">Content</dialog></section>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), dialog = required(host, 'dialog'), source = required(host, 'button');
        const controller = connectCemNativeSurface(dialog);
        try {
            await expect(connectCemNativeSurface(dialog)).toBe(controller);
            await expect(controller.open({ source })).toBe(true);
            dialog.setAttribute('kind', 'tooltip'); dialog.setAttribute('role', 'tooltip');
            await expect(() => connectCemNativeSurface(dialog)).toThrow('semantic profile');
            await expect(controller.open({ source })).toBe(false);
            await waitFor(() => expect(dialog.matches(':popover-open')).toBe(false));
        } finally { controller.disconnect(); }
    },
};

const cssAnchorPolicy = '--_cem-surface-anchor-policy:area;position:fixed;inset:auto;margin:0;position-area:var(--_cem-surface-area,none);position-try-fallbacks:var(--_cem-surface-tries,none)';
export const CssAnchorsFitAndRestoreSharedNames: Story = {
    render: () => `<section><button style="position:fixed;left:120px;bottom:8px;width:70px;height:26px;anchor-name:--authored">Invoker</button><div popover="manual" style="${cssAnchorPolicy};width:110px;height:60px">First</div><div popover="manual" style="${cssAnchorPolicy};width:90px;height:50px">Second</div></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), anchor = required(host, 'button'), first = required(host, 'div'), second = required(host, 'div:nth-of-type(2)');
        const original = anchor.style.getPropertyValue('anchor-name');
        let updates = 0;
        const one = createCemSurfaceGeometryLease(host, first, () => { updates++; one.fit(anchor, undefined, 'block-end start'); });
        const two = createCemSurfaceGeometryLease(host, second, () => two.fit(anchor, undefined, 'block-end start'));
        first.showPopover(); second.showPopover();
        try {
            expect(one.fit(anchor, undefined, 'block-end start')).toBe(true);
            expect(two.fit(anchor, undefined, 'block-end start')).toBe(true); await frames();
            expect(first.style.getPropertyValue('position-anchor')).toMatch(/^--cem-surface-/);
            expect(second.style.getPropertyValue('position-anchor')).not.toBe(first.style.getPropertyValue('position-anchor'));
            expect(first.style.left).toBe('auto'); expect(first.getAttribute('data-placement')).toBe('block-start start');
            expect(first.getBoundingClientRect().bottom).toBeLessThanOrEqual(anchor.getBoundingClientRect().top - 3);
            expect(anchor.style.getPropertyValue('anchor-name')).toContain('--authored');
            const idle = updates; await frames(); expect(updates).toBe(idle);
            const secondName = second.style.getPropertyValue('position-anchor');
            one.release(); expect(anchor.style.getPropertyValue('anchor-name')).toContain(secondName);
            expect(first.style.getPropertyValue('position-anchor')).toBe('');
            two.release(); expect(anchor.style.getPropertyValue('anchor-name')).toBe(original);
        } finally { one.release(); two.release(); first.hidePopover(); second.hidePopover(); }
    },
};

export const CssAnchorsFollowAndRespectCompatibilityPolicies: Story = {
    render: () => `<section><button style="position:fixed;left:80px;top:60px;width:60px;height:28px">Invoker</button><div popover="manual" style="${cssAnchorPolicy};width:100px;height:50px">Panel</div><aside style="position:fixed;inset:20px;width:300px;height:220px;pointer-events:none">Boundary</aside></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), anchor = required(host, 'button'), panel = required(host, 'div'), boundary = required(host, 'aside');
        boundary.id = `anchor-boundary-${crypto.randomUUID()}`;
        const lease = createCemSurfaceGeometryLease(host, panel, () => lease.fit(anchor, undefined, 'block-end start'));
        panel.showPopover();
        try {
            expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true); await frames();
            anchor.style.left = '140px'; await frames();
            expect(Math.abs(panel.getBoundingClientRect().left - anchor.getBoundingClientRect().left)).toBeLessThan(1);
            expect(panel.style.left).toBe('auto');
            host.setAttribute('boundary', `#${boundary.id}`); expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            expect(panel.style.getPropertyValue('position-anchor')).toBe(''); expect(panel.style.left).not.toBe('auto');
            host.removeAttribute('boundary'); expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            expect(panel.style.getPropertyValue('position-anchor')).toMatch(/^--cem-surface-/);
            anchor.style.setProperty('anchor-name', '--replacement', 'important'); lease.reset();
            expect(anchor.style.getPropertyValue('anchor-name')).toBe('--replacement'); expect(anchor.style.getPropertyPriority('anchor-name')).toBe('important');
            expect(panel.style.getPropertyValue('position-anchor')).toBe('');
        } finally { lease.release(); panel.hidePopover(); }
    },
};

export const CssAnchorsLogicalAxesAndUnavailableSupport: Story = {
    render: () => `<section><button style="position:fixed;left:300px;top:180px;width:80px;height:40px">Invoker</button><div popover="manual" style="${cssAnchorPolicy};width:120px;height:60px">Panel</div></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), anchor = required(host, 'button'), panel = required(host, 'div');
        const lease = createCemSurfaceGeometryLease(host, panel, () => undefined);
        panel.showPopover();
        try {
            for (const writingMode of ['horizontal-tb', 'vertical-rl', 'vertical-lr', 'sideways-rl', 'sideways-lr']) for (const direction of ['ltr', 'rtl']) {
                anchor.style.writingMode = writingMode; anchor.style.direction = direction;
                expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
                expect(panel.style.getPropertyValue('position-anchor'), `${writingMode}/${direction}`).toMatch(/^--cem-surface-/);
                const { surfacePosition } = await import('./surface-position.js');
                const box = panel.getBoundingClientRect(), expected = surfacePosition(anchor.getBoundingClientRect(), box.width, box.height,
                    { left: 0, top: 0, right: innerWidth, bottom: innerHeight }, 'block-end start', direction === 'rtl', writingMode);
                expect(Math.abs(box.left - expected.left)).toBeLessThan(1); expect(Math.abs(box.top - expected.top)).toBeLessThan(1);
            }
            const supports = CSS.supports;
            try {
                CSS.supports = () => false;
                expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
                expect(panel.style.getPropertyValue('position-anchor')).toBe(''); expect(panel.style.left).not.toBe('auto');
            } finally { CSS.supports = supports; }
            expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true);
            host.setAttribute('anchor-lost', 'freeze');
            const frozen = panel.getBoundingClientRect();
            anchor.remove(); expect(lease.fit(anchor, undefined, 'block-end start')).toBe(false);
            expect(panel.getBoundingClientRect().left).toBeCloseTo(frozen.left, 1);
            expect(panel.getBoundingClientRect().top).toBeCloseTo(frozen.top, 1);
            lease.reset(); expect(panel.style.getPropertyValue('position-anchor')).toBe('');
        } finally { lease.release(); panel.hidePopover(); }
    },
};

export const CssAnchorsFollowNestedScrollWithoutPixelUpdates: Story = {
    render: () => `<section><div style="position:fixed;left:40px;top:40px;width:320px;height:200px;overflow:auto"><div style="width:700px;height:800px;padding:90px 80px;box-sizing:border-box"><button>Invoker</button></div></div><div popover="manual" style="${cssAnchorPolicy};width:100px;height:40px">Panel</div></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), scroller = required(host, 'div'), anchor = required(host, 'button'), panel = required(host, '[popover]');
        const lease = createCemSurfaceGeometryLease(host, panel, () => undefined);
        panel.showPopover();
        try {
            expect(lease.fit(anchor, undefined, 'block-end start')).toBe(true); await frames();
            const before = panel.getBoundingClientRect();
            scroller.scrollTop = 30; scroller.scrollLeft = 20; await frames();
            const after = panel.getBoundingClientRect();
            expect(before.top - after.top).toBeCloseTo(30, 1); expect(before.left - after.left).toBeCloseTo(20, 1);
            expect(panel.style.left).toBe('auto'); expect(panel.style.top).toBe('auto');
            anchor.style.width = '120px'; await frames();
            expect(Math.abs(panel.getBoundingClientRect().left - anchor.getBoundingClientRect().left)).toBeLessThan(1);
        } finally { lease.release(); panel.hidePopover(); }
    },
};

export const NativeEdgeFallbackSettlesAndKeepsAuthorMutations: Story = {
    render: () => `<section><button type="button" popovertarget="edge-popup" style="position:fixed;left:0;top:0;width:80px;height:40px">Open edge</button><div id="edge-popup" popover="auto" style="${cssAnchorPolicy};width:100px;height:50px">Panel</div></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), trigger = required(host, 'button'), panel = required(host, '[popover]');
        const fit = () => positionPopup(trigger, panel, false, host);
        const release = observePopupGeometry(host, fit);
        try {
            expect(preparePopupGeometry(trigger, panel, host)).toBe(true);
            trigger.click(); expect(panel.matches(':popover-open')).toBe(true);
            expect(fit()).toBe(true);
            await waitFor(() => expect(checkpointPopupGeometry(trigger, panel, false, host)).toBe(true));
            expect(panel.getBoundingClientRect().left).toBeGreaterThanOrEqual(3);
            trigger.style.transform = 'translateX(20px)';
            await Promise.resolve();
            expect(checkpointPopupGeometry(trigger, panel, false, host)).toBe(false);
            // Fitting must retain the author mutation queued before its owned writes.
            expect(fit()).toBe(true);
            expect(checkpointPopupGeometry(trigger, panel, false, host)).toBe(false);
            await waitFor(() => expect(checkpointPopupGeometry(trigger, panel, false, host)).toBe(true));
        } finally { releasePopupGeometry(panel); release(); if (panel.matches(':popover-open')) panel.hidePopover(); }
    },
};


export const PopupFallbackRestoresPixelGeometryAfterAnchorRelease: Story = {
    // No authored inset/margin reset: the native popover defaults must be owned
    // by the geometry controller, including after a CSS-anchor attempt fails.
    render: () => `<section style="--_cem-surface-area:bottom span-right;--_cem-surface-tries:top span-right"><button style="position:fixed;left:0;top:0;width:80px;height:40px">Invoker</button><div popover="manual" style="${cssAnchorPolicy.replace(';inset:auto;margin:0', '')};width:100px;height:50px">Panel</div></section>`,
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'section'), trigger = required(host, 'button'), panel = required(host, '[popover]');
        const original = panel.style.cssText;
        expect(preparePopupGeometry(trigger, panel, host)).toBe(true);
        panel.showPopover();
        try {
            for (const left of ['0px', '120px', '0px']) {
                trigger.style.left = left;
                for (let pass = 0; pass < 3; pass++) {
                    expect(positionPopup(trigger, panel, false, host)).toBe(true); await frames();
                    const box = panel.getBoundingClientRect();
                    expect(box.left).toBeGreaterThanOrEqual(3);
                    expect(box.right).toBeLessThanOrEqual(innerWidth - 3);
                    expect(box.bottom).toBeLessThanOrEqual(innerHeight - 3);
                    if (left === '0px') {
                        expect(panel.style.getPropertyValue('position-anchor')).toBe('');
                        expect(Math.abs(box.left - parseFloat(panel.style.left))).toBeLessThan(1);
                        expect(Math.abs(box.top - parseFloat(panel.style.top))).toBeLessThan(1);
                    } else expect(panel.style.getPropertyValue('position-anchor')).toMatch(/^--cem-surface-/);
                }
            }
            releasePopupGeometry(panel);
            expect(panel.style.cssText).toBe(original);
            expect(preparePopupGeometry(trigger, panel, host)).toBe(true);
            expect(positionPopup(trigger, panel, false, host)).toBe(true);
            panel.style.setProperty('margin-left', '13px', 'important');
            releasePopupGeometry(panel);
            expect(panel.style.marginLeft).toBe('13px');
            expect(panel.style.getPropertyPriority('margin-left')).toBe('important');
            expect(panel.style.top).toBe(''); expect(panel.style.right).toBe('');
        } finally { releasePopupGeometry(panel); panel.hidePopover(); }
    },
};
