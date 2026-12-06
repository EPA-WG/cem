import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { createCemStoryRuntime } from '../../.storybook/preview.js';

export default { title: 'CEM Elements/Focus Reveal Capability', tags: ['test'] } satisfies Meta;
type Story = StoryObj;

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
