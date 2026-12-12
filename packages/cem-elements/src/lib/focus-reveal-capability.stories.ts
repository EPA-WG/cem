import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { createCemStoryRuntime } from '../../.storybook/preview.js';
import { revealFocusedControl } from './focus-reveal.js';

export default { title: 'CEM Elements/Focus Reveal Capability', tags: ['test'] } satisfies Meta;
type Story = StoryObj;

export const AncestorScrollports: Story = {
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const view = canvasElement.ownerDocument.defaultView!;
        const frame = () => new Promise<void>(done => view.requestAnimationFrame(() => view.requestAnimationFrame(() => done())));
        for (const fallback of [false, true]) {
            const root = document.createElement('section');
            root.style.cssText = 'position:fixed;left:20px;top:20px;z-index:10000;background:white';
            canvasElement.append(root);
            const { runtime, scope, declare } = createCemStoryRuntime(root, fallback);
            const tag = `scrollport-focus-${crypto.randomUUID()}`;
            const declaration = await declare(`<cem-element tag="${tag}" capability="focus-reveal"><template type="text/cem-ml">{slot}</template></cem-element>`, tag);
            const host = document.createElement(tag), other = document.createElement('button');
            other.textContent = 'Other'; root.append(other, host);
            const outer = document.createElement('div');
            outer.style.cssText = 'position:relative;width:240px;height:180px;overflow:auto;border:4px solid;scroll-behavior:smooth;scroll-padding:100px';
            outer.innerHTML = '<div style="position:relative;width:500px;height:400px"><div class="inner" style="position:absolute;left:120px;top:100px;width:160px;height:100px;overflow:auto;border:4px solid;scroll-padding:80px"><div style="position:relative;width:400px;height:250px"><textarea aria-label="Nested draft" style="position:absolute;left:210px;top:140px;width:70px;height:40px;box-sizing:border-box;margin:0"></textarea></div></div></div>';
            const inner = outer.querySelector<HTMLElement>('.inner')!, control = outer.querySelector('textarea')!;
            control.value = Array.from({ length: 20 }, (_, index) => `Line ${index}`).join('\n');
            root.append(outer);
            const offsets = () => [outer.scrollLeft, outer.scrollTop, inner.scrollLeft, inner.scrollTop];
            const contained = () => {
                const box = control.getBoundingClientRect();
                expect(document.activeElement).toBe(control);
                for (const port of [inner, outer]) {
                    const bounds = port.getBoundingClientRect();
                    expect(box.left).toBeGreaterThanOrEqual(bounds.left + port.clientLeft - 1);
                    expect(box.right).toBeLessThanOrEqual(bounds.left + port.clientLeft + port.clientWidth + 1);
                    expect(box.top).toBeGreaterThanOrEqual(bounds.top + port.clientTop - 1);
                    expect(box.bottom).toBeLessThanOrEqual(bounds.top + port.clientTop + port.clientHeight + 1);
                }
            };
            try {
                await runtime.whenRenderSettled(host);
                control.focus({ preventScroll: true });
                const initial = offsets(), rect = control.getBoundingClientRect();
                expect(rect.right).toBeLessThan(view.innerWidth);
                expect(rect.bottom).toBeLessThan(view.innerHeight);
                // The plaintext editor's default helper call remains viewport-only.
                revealFocusedControl(control); await frame(); expect(offsets()).toEqual(initial);
                other.focus({ preventScroll: true }); host.append(outer);
                await runtime.whenRenderSettled(host);
                control.setSelectionRange(2, 5); control.scrollTop = 30;
                control.focus({ preventScroll: true }); await frame(); contained();
                expect([control.selectionStart, control.selectionEnd, control.scrollTop]).toEqual([2, 5, 30]);
                const settled = offsets(); other.focus({ preventScroll: true }); control.focus({ preventScroll: true });
                await frame(); expect(offsets()).toEqual(settled);

                for (const direction of ['ltr', 'rtl']) {
                    other.focus({ preventScroll: true }); outer.dir = direction;
                    outer.scrollTo({ left: 0, top: 0, behavior: 'instant' }); inner.scrollTo({ left: 0, top: 0, behavior: 'instant' });
                    control.focus({ preventScroll: true }); await frame(); contained();
                }
                other.focus({ preventScroll: true }); outer.dir = 'ltr';
                outer.scrollTo({ left: 0, top: 0, behavior: 'instant' }); inner.scrollTo({ left: 0, top: 0, behavior: 'instant' });
                const reset = offsets();
                control.focus({ preventScroll: true }); other.focus({ preventScroll: true });
                await frame(); expect(offsets()).toEqual(reset);
                control.focus({ preventScroll: true }); host.remove(); await frame(); expect(offsets()).toEqual(reset);
                root.append(host); await runtime.whenRenderSettled(host);

                // Top-layer controls escape clipping by their DOM ancestors.
                const panel = document.createElement('div'); panel.popover = 'manual';
                panel.style.cssText = 'position:fixed;inset:auto;left:400px;top:20px;margin:0';
                panel.innerHTML = '<button>Popover command</button>'; inner.append(panel);
                panel.showPopover(); const command = panel.querySelector('button')!;
                command.focus({ preventScroll: true }); await frame(); expect(offsets()).toEqual(reset);
                panel.hidePopover(); panel.remove();

                // A fully visible oversized control keeps native inner/caret scrolling.
                other.focus({ preventScroll: true }); outer.style.overflow = 'visible';
                outer.style.border = '0'; inner.style.left = '0'; inner.style.top = '0';
                control.style.left = '10px'; control.style.top = '10px'; control.style.width = '180px'; control.style.height = '120px';
                inner.scrollTo({ left: 0, top: 0, behavior: 'instant' });
                control.focus({ preventScroll: true }); await frame();
                expect([inner.scrollLeft, inner.scrollTop]).toEqual([0, 0]);
            } finally { root.remove(); declaration.remove(); scope.dispose(); }
        }
    },
};

export const FocusRevealAndLifecycle: Story = {
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const view = canvasElement.ownerDocument.defaultView!;
        const previousScroll = [view.scrollX, view.scrollY];
        const html = canvasElement.ownerDocument.documentElement;
        const previousBehavior = html.style.scrollBehavior, previousPadding = html.style.scrollPadding;
        const frame = () => new Promise<void>(done => view.requestAnimationFrame(() => view.requestAnimationFrame(() => done())));
        const position = (top: number) => view.scrollTo({ top, left: 0, behavior: 'instant' });
        html.style.scrollBehavior = 'smooth';
        try {
            for (const fallback of [false, true]) {
                const root = document.createElement('section');
                root.style.cssText = 'position:relative;min-height:400vh'; canvasElement.append(root);
                const { runtime, scope, declare } = createCemStoryRuntime(root, fallback);
                const tag = `projected-focus-${crypto.randomUUID()}`;
                const declaration = await declare(`<cem-element tag="${tag}" capability="focus-reveal"><template type="text/cem-ml">
                    {div @part=root | {slot}}
                </template></cem-element>`, tag);
                const host = document.createElement(tag), other = document.createElement('button');
                other.textContent = 'Outside'; root.append(other, host);
                host.innerHTML = '<textarea aria-label=Draft style="position:absolute;top:150vh;left:0;width:200px;height:100px;overflow:auto;margin:0"></textarea>';
                host.querySelector('textarea')!.textContent = Array.from({ length: 20 }, (_, i) => `Source ${i}`).join('\n');
                try {
                    await runtime.whenRenderSettled(host);
                    const control = host.querySelector('textarea')!;
                    const visible = () => {
                        const r = control.getBoundingClientRect();
                        expect(document.activeElement).toBe(control);
                        expect(r.top).toBeGreaterThanOrEqual(-1);
                        expect(r.bottom).toBeLessThanOrEqual(view.innerHeight + 1);
                    };
                    const unowned = document.createElement('textarea');
                    unowned.style.cssText = 'position:absolute;top:150vh;width:200px;height:100px'; root.append(unowned);
                    position(0); unowned.focus({ preventScroll: true }); await frame();
                    expect(view.scrollY).toBe(0); unowned.remove();
                    position(0); control.focus({ preventScroll: true });
                    expect(control.getBoundingClientRect().top).toBeGreaterThan(view.innerHeight);
                    await frame(); visible();
                    control.setSelectionRange(2, 5);
                    control.scrollTop = 30;
                    other.focus({ preventScroll: true });
                    const targetTop = control.getBoundingClientRect().top + view.scrollY;
                    position(targetTop + 10); control.focus({ preventScroll: true });
                    await frame(); visible();
                    expect([control.selectionStart, control.selectionEnd]).toEqual([2, 5]);
                    expect(control.scrollTop).toBe(30);
                    other.focus({ preventScroll: true });
                    position(targetTop - view.innerHeight + 10); control.focus({ preventScroll: true });
                    await frame(); visible();
                    const settled = view.scrollY;
                    other.focus({ preventScroll: true }); control.focus({ preventScroll: true });
                    await frame(); expect(view.scrollY).toBe(settled);

                    other.focus({ preventScroll: true }); position(0);
                    control.focus({ preventScroll: true }); other.focus({ preventScroll: true });
                    await frame(); expect(document.activeElement).toBe(other); expect(view.scrollY).toBe(0);
                    control.focus({ preventScroll: true }); host.remove();
                    await frame(); expect(view.scrollY).toBe(0);
                    root.append(host); await runtime.whenRenderSettled(host);
                    expect(host.querySelector('textarea')).toBe(control);
                    control.focus({ preventScroll: true }); await frame(); visible();
                    other.focus({ preventScroll: true });
                    html.style.scrollPadding = '64px';
                    control.style.height = `${view.innerHeight - 20}px`;
                    position(targetTop - 50); control.focus({ preventScroll: true });
                    await frame(); visible();
                    html.style.scrollPadding = previousPadding;
                    other.focus({ preventScroll: true }); position(0);
                    control.style.height = '150vh'; control.focus({ preventScroll: true });
                    await frame(); expect(view.scrollY).toBe(0);
                } finally { root.remove(); declaration.remove(); scope.dispose(); }
            }
        } finally {
            html.style.scrollBehavior = previousBehavior; html.style.scrollPadding = previousPadding;
            view.scrollTo({ left: previousScroll[0], top: previousScroll[1], behavior: 'instant' });
        }
    },
};
