import { expect, within } from 'storybook/test';
import preview, { createCemStoryRuntime, loadCemDeclaration, loadCemComponent, cemComponentPlaygroundSource, cemComponentDemoStyles, storybookCemRuntime, whenCemRendered } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-workspace.xhtml?raw';

const meta = preview.meta({ component: 'cem-workspace', title: 'CEM Components/cem-workspace', loaders: [async () => { await loadCemDeclaration('cem-workspace', declarationSource); return {}; }] });

export const FlushRegions = meta.story({
    render: () => '<cem-workspace appearance="flush" layout="project"><span slot="navigation-actions">1 project</span><nav slot="navigation">Projects · Structure · Output files</nav><p slot="editor">Selected project or file</p><p slot="preview">Generated output</p></cem-workspace>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector<HTMLElement>('cem-workspace');
        if (!host) throw Error('Missing workspace');
        await whenCemRendered(host);
        const root = host.querySelector<HTMLElement>('[part=root]');
        if (!root) throw Error('Missing workspace root');
        expect(getComputedStyle(root).gap).toBe('0px');
        for (const content of host.querySelectorAll<HTMLElement>('[part=content]')) expect(getComputedStyle(content).padding).toBe('0px');
        const navigation = host.querySelector<HTMLElement>('[part~=navigation] [part=heading]');
        if (!navigation) throw Error('Missing navigation heading');
        expect(getComputedStyle(navigation).display).toBe('flex');
        expect(navigation.textContent).toContain('1 project');
    },
});

export const PreviewHeadingActions = meta.story({
    render: () => '<cem-workspace appearance="flush" layout="project"><span slot="preview-actions"><button type="button" title="Open in separate window">↗</button></span><p slot="editor">Source stays here</p><p slot="preview">Captured output</p></cem-workspace>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector<HTMLElement>('cem-workspace')!;
        await whenCemRendered(host);
        const button = host.querySelector<HTMLButtonElement>('button')!;
        expect(button.closest('[part~=preview]')?.querySelector('[part=title]')?.textContent).toBe('Preview');
        expect(button.closest('[part=heading]')).not.toBeNull();
        button.focus(); host.setAttribute('preview-label', 'Output preview'); await whenCemRendered(host);
        expect(host.querySelector('button')).toBe(button); expect(document.activeElement).toBe(button);
        expect(host.querySelector('[part~=preview] [part=heading]')?.textContent).toContain('Output preview');
        for (const theme of ['light', 'dark', 'projector', 'contrast-light', 'contrast-dark', 'native']) {
            host.className = `cem-theme-${theme}`;
            expect(getComputedStyle(button).visibility).toBe('visible');
        }
    },
});

export const WorkerRetention = meta.story({
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, false);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const host = document.createElement(tag);
        host.innerHTML = '<nav slot="navigation">Project files</nav><label slot="editor">Current file <textarea>Original source</textarea></label><article slot="preview">Rendered output</article><section slot="tools">Diagnostics</section>';
        canvasElement.append(host); await runtime.whenRenderSettled(host);
        const editor = host.querySelector('textarea')!;
        const owner = host.querySelector('[part=root]');
        editor.value = 'Unsaved draft'; editor.focus(); editor.setSelectionRange(2, 7);
        host.setAttribute('label', 'Updated workspace'); host.setAttribute('preview-label', 'Live preview');
        await runtime.whenRenderSettled(host);
        expect(host.querySelector('[part=root]')).toBe(owner);
        expect(host.querySelector('textarea')).toBe(editor);
        expect(editor.value).toBe('Unsaved draft');
        expect([editor.selectionStart, editor.selectionEnd]).toEqual([2, 7]);
        expect(document.activeElement).toBe(editor);
        expect(host.querySelectorAll('[part~=region]')).toHaveLength(4);
        expect(host.querySelector('[part~=preview]')?.getAttribute('aria-label')).toBe('Live preview');
        expect(host.shadowRoot).toBeNull();
        expect(runtime.diagnosticsFor(host).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
        host.hidden = true; await runtime.whenRenderSettled(host); expect(getComputedStyle(host).display).toBe('none');
        host.remove();
    },
});

export const FallbackRetention = meta.story({
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, true);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const host = document.createElement(tag);
        host.innerHTML = '<nav slot="navigation">Files</nav><label slot="editor">Current file <input value="Draft"></label><article slot="preview">Output</article><section slot="tools">Commands</section>';
        canvasElement.append(host); await runtime.whenRenderSettled(host);
        const input = host.querySelector('input');
        for (const mode of ['cem-theme-light', 'cem-theme-dark', 'cem-theme-contrast-light', 'cem-theme-contrast-dark', 'cem-theme-native']) {
            host.className = mode; host.setAttribute('editor-label', `Editor ${mode}`); await runtime.whenRenderSettled(host);
            expect(host.querySelector('input')).toBe(input);
            for (const region of host.querySelectorAll<HTMLElement>('[part~=region]')) {
                const style = getComputedStyle(region);
                expect(style.color).not.toBe(style.backgroundColor);
            }
        }
        expect(runtime.diagnosticsFor(host).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
        host.remove();
    },
});

export const ResponsiveRegions = meta.story({
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, false);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const host = document.createElement(tag);
        host.innerHTML = '<nav slot="navigation">Files</nav><label slot="editor">Source <textarea>Retained draft</textarea></label><article slot="preview">Preview</article><section slot="tools">Tools</section>';
        host.style.setProperty('--cem-inset-container', '23px');
        canvasElement.append(host); await runtime.whenRenderSettled(host);
        const input = host.querySelector('textarea');
        const root = host.querySelector<HTMLElement>('[part=root]')!;
        const area = (name: string) => host.querySelector<HTMLElement>(`[part~="${name}"]`)!;
        for (const [width, columns] of [[1280, 3], [900, 2], [390, 1], [320, 1]] as const) {
            host.style.inlineSize = `${width}px`;
            expect(getComputedStyle(root).gridTemplateColumns.split(' ')).toHaveLength(columns);
            expect(root.scrollWidth).toBeLessThanOrEqual(width);
            expect(host.querySelector('textarea')).toBe(input);
            if (columns === 3) {
                expect(area('navigation').getBoundingClientRect().right).toBeLessThan(area('editor').getBoundingClientRect().left);
                expect(area('editor').getBoundingClientRect().right).toBeLessThan(area('preview').getBoundingClientRect().left);
                expect(area('tools').getBoundingClientRect().top).toBeGreaterThanOrEqual(area('editor').getBoundingClientRect().bottom);
            }
        }
        expect(getComputedStyle(host.querySelector<HTMLElement>('[part=content]')!).paddingInlineStart).toBe('23px');
        host.remove();
    },
});

export const PublicRegions = meta.story({
    render: () => '<cem-workspace label="Authoring" aria-label="Supplier workspace"><span slot="navigation-actions"><button type="button">Create</button></span><nav slot="navigation">Files</nav><span slot="editor-heading">Source <strong>view.cemt</strong></span><p slot="editor">Current file</p><p slot="preview">Output</p><p slot="tools">Diagnostics</p></cem-workspace>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector<HTMLElement>('cem-workspace')!;
        await whenCemRendered(host);
        expect(host.querySelector('[part=root]')?.getAttribute('aria-label')).toBe('Supplier workspace');
        expect(host.querySelector('[part~=editor] [part=heading] strong')?.textContent).toBe('view.cemt');
        expect(host.querySelectorAll('[part~=region]')).toHaveLength(4);
        const heading = host.querySelector<HTMLElement>('[part~=navigation] [part=heading]')!;
        host.style.setProperty('--cem-gap-related', '17px');
        expect(getComputedStyle(heading).display).toBe('flex');
        expect(getComputedStyle(heading).columnGap).toBe('17px');
        expect(heading.querySelector('h2')?.textContent).toBe('Project explorer');
        expect(heading.querySelector('button')?.closest('h2')).toBeNull();
    },
});

export const FilledRegions = meta.story({
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, false);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const container = document.createElement('div');
        container.style.cssText = 'inline-size:1280px;block-size:800px';
        const host = document.createElement(tag); host.setAttribute('fit', 'fill');
        host.innerHTML = '<nav slot="navigation">Files</nav><textarea slot="editor">Draft</textarea><article slot="preview">Output</article><section slot="tools">' + '<p>Diagnostic</p>'.repeat(80) + '</section>';
        container.append(host); canvasElement.append(container); await runtime.whenRenderSettled(host);
        const root = host.querySelector<HTMLElement>('[part=root]')!;
        expect(root.getBoundingClientRect().height).toBe(800);
        const content = host.querySelector<HTMLElement>('[part~=tools] [part=content]')!;
        expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
        expect(getComputedStyle(content).overflowY).toBe('auto');
        expect(host.getBoundingClientRect().bottom).toBe(root.getBoundingClientRect().bottom);
        container.remove();
    },
});

export const PropertyControls = meta.story({
    loaders: [async () => {
        const source = await cemComponentPlaygroundSource('cem-workspace');
        await Promise.all(['cem-field', 'cem-select', 'cem-checkbox'].map(loadCemComponent));
        const document = new DOMParser().parseFromString(source, 'text/html');
        const template = document.querySelector('cem-gallery-page > template')!.content.querySelector('cem-element.properties > template') as HTMLTemplateElement;
        return { propertyMarkup: `<cem-element>${template.outerHTML}</cem-element>` };
    }],
    render: (_args, { loaded }) => String(loaded.propertyMarkup),
    play: async ({ canvasElement }) => {
        const declaration = canvasElement.querySelector<HTMLElement>('cem-element')!;
        const settle = async () => {
            await storybookCemRuntime().whenDeclarationSettled(declaration);
            await whenCemRendered(declaration.querySelector<HTMLElement>('[data-cem-anonymous-instance]')!);
            await Promise.all([...canvasElement.querySelectorAll<HTMLElement>('cem-field, cem-select, cem-checkbox, cem-workspace')].map(whenCemRendered));
        };
        await settle();
        const field = within(canvasElement).getByRole('textbox', { name: 'editor-label', exact: true }) as HTMLInputElement;
        field.value = 'Selected source'; field.dispatchEvent(new Event('input', { bubbles: true })); await settle();
        const host = canvasElement.querySelector('cem-workspace')!;
        expect(host.querySelector('[part~=editor]')?.getAttribute('aria-label')).toBe('Selected source');
        const select = canvasElement.querySelector<HTMLElement & { value: string }>('cem-select[name=fit]')!;
        select.value = 'fill'; select.dispatchEvent(new Event('change', { bubbles: true })); await settle();
        expect(host.getAttribute('fit')).toBe('fill');
        expect(storybookCemRuntime().diagnosticsFor(declaration).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
    },
});

export const BrowserLayout = meta.story({
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, false);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const host = document.createElement(tag);
        host.setAttribute('layout', 'browser');
        host.innerHTML = '<nav slot="navigation">Samples and files</nav><article slot="editor">Folder contents</article>';
        canvasElement.append(host);
        for (const width of [1280, 900, 390, 320]) {
            host.style.width = `${width}px`;
            await runtime.whenRenderSettled(host);
            const navigation = host.querySelector<HTMLElement>('[part~=navigation]')!;
            const content = host.querySelector<HTMLElement>('[part~=editor]')!;
            const a = navigation.getBoundingClientRect(), b = content.getBoundingClientRect();
            expect(a.width).toBeGreaterThan(0); expect(b.width).toBeGreaterThan(0);
            expect(getComputedStyle(host.querySelector('[part~=preview]')!).display).toBe('none');
            expect(getComputedStyle(host.querySelector('[part~=tools]')!).display).toBe('none');
            if (width >= 840) expect(b.left).toBeGreaterThan(a.right); else expect(b.top).toBeGreaterThan(a.bottom);
        }
        expect(runtime.diagnosticsFor(host).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
        host.remove();
    },
});

export const ProjectLayout = meta.story({
    parameters: { docs: { description: { story: 'Responsive regions and retained content run in Storybook. Forced-color emulation is browser-runner-only.' } } },
    render: () => '<div></div>',
    play: async ({ canvasElement }) => {
        const { runtime, declare } = createCemStoryRuntime(canvasElement, false);
        const tag = `cem-workspace-${crypto.randomUUID()}`;
        await declare(declarationSource, tag);
        const host = document.createElement(tag);
        host.setAttribute('layout', 'project'); host.setAttribute('fit', 'fill');
        host.style.cssText = '--cem-inset-container: 19px; --cem-gap-related: 11px; block-size: 650px';
        host.innerHTML = '<nav slot="navigation">Files</nav><label slot="editor">Source <textarea>Unsaved source</textarea></label><article slot="preview"><iframe title="Retained preview"></iframe></article><p slot="tools">Hidden supporting region</p>';
        canvasElement.append(host); await runtime.whenRenderSettled(host);
        expect(runtime.diagnosticsFor(host).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
        expect(host.querySelector('[part=root]')?.getAttribute('data-layout')).toBe('project');
        const editor = host.querySelector('textarea')!, frame = host.querySelector('iframe');
        const area = (name: string) => host.querySelector<HTMLElement>(`[part~="${name}"]`)!;
        editor.focus(); editor.setSelectionRange(2, 6);
        for (const width of [1280, 900, 390, 320]) {
            host.style.width = `${width}px`; await runtime.whenRenderSettled(host);
            const nav = area('navigation').getBoundingClientRect(), source = area('editor').getBoundingClientRect(), preview = area('preview').getBoundingClientRect();
            expect(getComputedStyle(area('tools')).display).toBe('none');
            expect(preview.width).toBeGreaterThan(0);
            if (width >= 1200) { expect(source.left).toBeGreaterThan(nav.right); expect(preview.left).toBeGreaterThan(source.right); }
            else if (width >= 840) { expect(source.left).toBeGreaterThan(nav.right); expect(preview.top).toBeGreaterThan(source.bottom); }
            else { expect(source.top).toBeGreaterThan(nav.bottom); expect(preview.top).toBeGreaterThan(source.bottom); }
            expect(host.querySelector('textarea')).toBe(editor); expect(host.querySelector('iframe')).toBe(frame);
            expect([editor.selectionStart, editor.selectionEnd]).toEqual([2, 6]);
            expect(document.activeElement).toBe(editor);
            expect(getComputedStyle(area('editor').querySelector('[part~=heading]')!).paddingInlineStart).toBe('19px');
        }
        for (const mode of ['cem-theme-light', 'cem-theme-dark', 'cem-theme-contrast-light', 'cem-theme-contrast-dark', 'cem-theme-native']) {
            host.className = mode; await runtime.whenRenderSettled(host);
            expect(getComputedStyle(area('preview')).color).not.toBe(getComputedStyle(area('preview')).backgroundColor);
            expect(host.querySelector('iframe')).toBe(frame);
        }
        async function forcedColors() {
            if (import.meta.env.MODE !== 'test') return;
            const { cdp } = await import('vitest/browser');
            await cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
            try { expect(getComputedStyle(area('preview')).forcedColorAdjust).toBe('auto'); expect(getComputedStyle(area('preview')).borderTopStyle).toBe('solid'); }
            finally { await cdp().send('Emulation.setEmulatedMedia', { features: [] }); }
        }
        await forcedColors();
        expect(runtime.diagnosticsFor(host).filter(d => d.severity === 'error' || d.severity === 'fatal')).toEqual([]);
        host.remove();
    },
});

export const ResponsiveGalleryWrappers = meta.story({
    loaders: [async () => {
        const source = await cemComponentPlaygroundSource('cem-workspace-gallery');
        const document = new DOMParser().parseFromString(source, 'text/html');
        const gallery = document.querySelector<HTMLTemplateElement>('cem-gallery-page > template')!.content;
        return { demoStyles: await cemComponentDemoStyles(), examples: [...gallery.querySelectorAll<HTMLTemplateElement>('cem-demo-element > template[slot=source]')].map(node => node.innerHTML) };
    }],
    render: () => '<section class="cem-theme-light" style="display:flex;justify-content:center"></section>',
    play: async ({ canvasElement, loaded }) => {
        const row = canvasElement.querySelector<HTMLElement>('section')!;
        const style = document.createElement('style'); style.textContent = String(loaded.demoStyles); document.head.append(style);
        try {
            for (const markup of loaded.examples as string[]) {
                row.innerHTML = markup;
                const host = row.querySelector<HTMLElement>('cem-workspace')!;
                await whenCemRendered(host);
                for (const width of [320, 640, 900, 1280]) {
                    row.style.inlineSize = `${width}px`;
                    const box = row.getBoundingClientRect(), owner = host.getBoundingClientRect();
                    expect(owner.width).toBeGreaterThanOrEqual(width - 1);
                    const wrapper = row.querySelector<HTMLElement>('.workspace-demo')!.getBoundingClientRect();
                    for (const region of host.querySelectorAll<HTMLElement>('[part~=region]')) {
                        if (!region.checkVisibility()) continue;
                        const r = region.getBoundingClientRect();
                        expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
                        expect(r.right).toBeLessThanOrEqual(box.right + 1);
                        expect(r.top).toBeGreaterThanOrEqual(wrapper.top - 1);
                        expect(r.bottom).toBeLessThanOrEqual(wrapper.bottom + 1);
                    }
                    const bounded = row.querySelector<HTMLElement>('.workspace-demo-bounded');
                    if (bounded && width >= 1200) expect(Math.abs(bounded.getBoundingClientRect().height - innerHeight * .7)).toBeLessThan(1);
                }
            }
        } finally { row.replaceChildren(); style.remove(); }
    },
});
