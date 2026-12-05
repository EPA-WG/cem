import { expect, within, waitFor } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered, storybookCemRuntime } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-icon.xhtml?raw';

const meta = preview.meta({
    component: 'cem-icon',
    title: 'CEM Components/cem-icon',
    loaders: [async () => { await loadCemDeclaration('cem-icon', declarationSource); return {}; }],
});

export const SourcesAndLiveAttributes = meta.story({
    render: () => '<cem-icon></cem-icon>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector('cem-icon') as HTMLElement;
        await whenCemRendered(host);
        expect(host.querySelector('.material-icons')?.textContent).toBe('circle');
        expect(host.querySelector('[part="icon"]')?.getAttribute('aria-hidden')).toBe('true');
        host.setAttribute('image', 'check');
        await whenCemRendered(host);
        expect(host.querySelector('.material-icons')?.textContent).toBe('check');
        for (const [value, selector] of [['★', '.unicode'], ['😀', '.unicode'], ['fas fa-home', 'i.fa-home'], ['settings', '.material-icons']]) {
            host.setAttribute('image', value);
            await whenCemRendered(host);
            expect(host.querySelector(selector)).not.toBeNull();
        }
        host.setAttribute('image', 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2224%22%20height=%2224%22/%3E');
        await whenCemRendered(host);
        const image = host.querySelector('img') as HTMLImageElement;
        expect(image.alt).toBe('');
        expect(image.getAttribute('aria-hidden')).toBe('true');
        await waitFor(() => expect(image.naturalWidth).toBe(24));
        host.setAttribute('aria-label', 'Status');
        await whenCemRendered(host);
        expect(within(host).getByRole('img', { name: 'Status' })).toBe(host.querySelector('[part="icon"]'));
        expect(within(host).getAllByRole('img')).toHaveLength(1);
        host.removeAttribute('aria-label');
        await whenCemRendered(host);
        expect(within(host).queryByRole('img')).toBeNull();
        host.setAttribute('image', '');
        await whenCemRendered(host);
        expect(host.querySelector('[part="icon"]')).toBeNull();
        host.removeAttribute('image');
        await whenCemRendered(host);
        expect(host.querySelector('.material-icons')?.textContent).toBe('circle');
        expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
    },
});

export const Alignment = meta.story({
    render: () => '<cem-icon image="★" style="inline-size:20rem"><span>Projected label</span></cem-icon>'
        + '<cem-icon image="★" label="Fallback label" style="inline-size:20rem"></cem-icon>'
        + '<cem-icon image="" label="Text only" style="inline-size:20rem"></cem-icon>'
        + '<cem-icon image="★" aria-label="Icon only" style="inline-size:20rem"></cem-icon>',
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-icon')) {
            await whenCemRendered(host);
            const projected = host.querySelector('span:not([part])');
            for (const dir of ['ltr', 'rtl']) for (const direction of ['row', 'column']) {
                host.dir = dir;
                host.setAttribute('direction', direction);
                for (const align of [null, 'start', 'center', 'end', '', 'invalid', null]) {
                    if (align === null) host.removeAttribute('align');
                    else host.setAttribute('align', align);
                    await whenCemRendered(host);
                    const content = host.querySelector<HTMLElement>('[part=content]');
                    if (!content) throw new Error('Missing icon content');
                    const effective = align === 'start' || align === 'end' ? align : 'center';
                    expectInlineAlignment(content.getBoundingClientRect(), host.getBoundingClientRect(), effective, dir === 'rtl');
                    if (direction === 'column') for (const child of content.children) {
                        expectInlineAlignment(child.getBoundingClientRect(), content.getBoundingClientRect(), effective, dir === 'rtl');
                    }
                    if (projected) expect(content.contains(projected)).toBe(true);
                }
            }
            expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
        }
    },
});

function expectInlineAlignment(rect: DOMRect, bounds: Pick<DOMRect, 'left' | 'right'>, align: string, rtl: boolean): void {
    const edge = align === 'center' ? null : (align === 'start') !== rtl ? 'left' : 'right';
    expect(edge ? rect[edge] : (rect.left + rect.right) / 2)
        .toBeCloseTo(edge ? bounds[edge] : (bounds.left + bounds.right) / 2, 0);
}

export const ContentAndVisibility = meta.story({
    render: () => '<cem-icon image="★" aria-label="Favorite"><a href="#details">Details</a></cem-icon>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector('cem-icon') as HTMLElement;
        await whenCemRendered(host);
        expect(within(host).getByRole('link', { name: 'Details' }).closest('[role="img"], [aria-hidden="true"]')).toBeNull();
        for (const direction of ['column', 'row']) {
            host.setAttribute('direction', direction);
            await whenCemRendered(host);
            expect(getComputedStyle(host.querySelector('[part="content"]') as HTMLElement).flexDirection).toBe(direction);
            expect(within(host).getByRole('link', { name: 'Details' })).not.toBeNull();
        }
        host.setAttribute('class', 'consumer-icon');
        for (const value of ['', 'false', 'true']) {
            host.setAttribute('hidden', value);
            await whenCemRendered(host);
            expect(getComputedStyle(host).display).toBe('none');
        }
        host.removeAttribute('hidden');
        await whenCemRendered(host);
        expect(getComputedStyle(host).display).toBe('inline-flex');
        expect(host.classList.contains('consumer-icon')).toBe(true);
        expect(host.querySelector('button, input')).toBeNull();
        expect(host.querySelector('style')).toBeNull();
        expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
    },
});

export const ThemeSizes = meta.story({
    render: () => ['light', 'dark', 'contrast-light', 'contrast-dark', 'native'].map(theme =>
        `<section class="cem-theme-${theme}"><cem-icon image="★" aria-label="Favorite"></cem-icon></section>`).join(''),
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-icon')) {
            await whenCemRendered(host);
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
            for (const [size, scale] of [['small', 1], ['normal', 2], ['large', 3]] as const) {
                host.setAttribute('size', size);
                await whenCemRendered(host);
                await waitFor(() => {
                    const style = getComputedStyle(host.querySelector('[part="icon"]') as HTMLElement);
                    expect(parseFloat(style.fontSize)).toBeCloseTo(rem * scale);
                    expect(parseFloat(style.height)).toBeCloseTo(rem * scale);
                    expect(style.color).toBe(getComputedStyle(host).color);
                });
            }
            host.style.setProperty('--cem-icon-size-large', '4rem');
            await waitFor(() => expect(parseFloat(getComputedStyle(host.querySelector('[part="icon"]') as HTMLElement).fontSize)).toBeCloseTo(rem * 4));
            host.style.removeProperty('--cem-icon-size-large');
            host.removeAttribute('size');
            await whenCemRendered(host);
            expect(parseFloat(getComputedStyle(host.querySelector('[part="icon"]') as HTMLElement).fontSize)).toBeCloseTo(rem * 2);
            expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
        }
    },
});

export const LegacyCollections = meta.story({
    render: () => {
        const unicode = ['»', '🚀', '👁', '🎄', '😭', '🔥', '💀', '🛒', '✨', '😊', '😂', '⭐', '🫶', '🎁', '✅'];
        const material = ['recycling', 'shopping_cart', 'search', 'home', 'menu', 'close', 'check_circle', 'favorite', 'add', 'star', 'chevron_right', 'logout', 'add_circle', 'cancel'];
        const fontawesome = ['fab fa-github', 'fas fa-bookmark', 'fab fa-discord', 'fab fa-android', 'fab fa-apple', 'far fa-user', 'far fa-envelope', 'fas fa-thumbs-up', 'far fa-thumbs-down', 'far fa-star', 'fas fa-star', 'fas fa-location-arrow', 'fas fa-map-marker', 'fas fa-map-marked-alt', 'fas fa-globe', 'fas fa-bone', 'fas fa-heart'];
        return [...unicode.map(image => [image, 'unicode']), ...material.map(image => [image, 'material']), ...fontawesome.map(image => [image, 'fontawesome'])]
            .map(([image, source]) => `<cem-icon image="${image}" data-source="${source}"><span>${image}</span></cem-icon>`).join('');
    },
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-icon')];
        await Promise.all(hosts.map(whenCemRendered));
        for (const host of hosts) {
            const image = host.getAttribute('image') as string;
            const glyph = host.querySelector('[part="glyph"]') as HTMLElement;
            if (host.dataset.source === 'fontawesome') {
                expect(glyph.tagName).toBe('I');
                for (const className of image.split(' ')) {
                    expect(glyph.classList.contains(className)).toBe(true);
                    expect(host.querySelector('[part="icon"]')?.classList.contains(className)).toBe(false);
                    expect(host.querySelectorAll(`.${className}`)).toHaveLength(1);
                }
            } else {
                expect(glyph.classList.contains(host.dataset.source === 'unicode' ? 'unicode' : 'material-icons')).toBe(true);
                expect(glyph.textContent).toBe(image);
            }
            expect(host.querySelector('[part="icon"]')?.getAttribute('aria-hidden')).toBe('true');
            expect(host.querySelector('[part="content"] > span:last-child')?.textContent).toBe(image);
            expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
        }
    },
});

export const LegacyColorInheritance = meta.story({
    render: () => ['light', 'dark', 'contrast-light', 'contrast-dark', 'native'].map(theme =>
        `<section class="cem-theme-${theme}">${['danger', 'calm', 'trust'].map(tone =>
            `<cem-icon image="fas fa-heart" style="color:var(--cem-palette-${tone})"><span>${tone}</span></cem-icon>`).join('')}</section>`).join(''),
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-icon')];
        await Promise.all(hosts.map(whenCemRendered));
        for (const host of hosts) {
            const glyph = host.querySelector('[part="glyph"]') as HTMLElement;
            const text = host.querySelector('[part="content"] > span:last-child') as HTMLElement;
            expect(getComputedStyle(glyph).color).toBe(getComputedStyle(host).color);
            expect(getComputedStyle(text).color).toBe(getComputedStyle(host).color);
            host.style.color = 'var(--cem-palette-trust)';
            expect(getComputedStyle(glyph).color).toBe(getComputedStyle(host).color);
        }
    },
});

export const LabelFallbackAndPayload = meta.story({
    render: () => '<cem-icon id="fallback" image="★" label="Favorite"></cem-icon><cem-icon id="payload" image="★"><a href="#details"><strong>Details</strong></a></cem-icon><cem-icon id="override" image="★" label="Unused"><a href="#details"><strong>Details</strong></a></cem-icon><cem-icon id="empty" image="★" label=""></cem-icon><cem-icon id="absent" image="★"></cem-icon>',
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-icon')) {
            await whenCemRendered(host);
            const content = () => host.querySelector('[part="content"]') as HTMLElement;
            const rich = host.id === 'payload' || host.id === 'override';
            const expected = rich ? '★Details' : host.id === 'fallback' ? '★Favorite' : '★';
            expect(content().textContent?.replace(/\s/g, "")).toBe(expected);
            expect(within(host).queryByRole('img')).toBeNull();
            for (const label of ['Changed', '', 'Restored']) {
                host.setAttribute('label', label);
                await whenCemRendered(host);
                expect(content().textContent?.replace(/\s/g, "")).toBe(rich ? '★Details' : `★${label}`);
                if (rich) {
                    const link = within(host).getByRole('link', { name: 'Details' });
                    expect(link.querySelector('strong')?.textContent).toBe('Details');
                    expect(link.getAttribute('href')).toBe('#details');
                    expect(link.closest('[role="img"], [aria-hidden="true"]')).toBeNull();
                }
            }
            for (const name of ['Glyph', 'New glyph', '']) {
                host.setAttribute('aria-label', name);
                await whenCemRendered(host);
                expect(content().textContent?.replace(/\s/g, "")).toBe(rich ? '★Details' : '★Restored');
                if (name) expect(within(host).getByRole('img', { name })).toBe(host.querySelector('[part="icon"]'));
                else expect(host.querySelector('[part="icon"]')?.getAttribute('aria-hidden')).toBe('true');
            }
            host.setAttribute('aria-label', 'Glyph');
            host.setAttribute('image', '');
            await whenCemRendered(host);
            expect(host.querySelector('[part="icon"]')).toBeNull();
            expect(content().textContent?.replace(/\s/g, "")).toBe(rich ? 'Details' : 'Restored');
            host.removeAttribute('label');
            await whenCemRendered(host);
            expect(content().textContent?.replace(/\s/g, "")).toBe(rich ? 'Details' : '');
            expect(storybookCemRuntime().diagnosticsFor(host)).toEqual([]);
        }
    },
});

export const EnlargedContentWraps = meta.story({
    render: () => '<cem-icon image="recycling" style="inline-size:240px; font:16px monospace; overflow-wrap:anywhere; --cem-icon-size:1em">Recycle</cem-icon>'
        + '<cem-icon image="recycling" label="Recycle" style="inline-size:240px; font:16px monospace; overflow-wrap:anywhere; --cem-icon-size:1em"></cem-icon>'
        + '<cem-icon image="recycling" style="inline-size:240px; font:16px monospace; overflow-wrap:anywhere; --cem-icon-size:1em"><a href="#recycle">Recycle</a></cem-icon>',
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-icon')) {
            await whenCemRendered(host);
            // Force deterministic unavailable-font text, independent of remote fonts.
            const glyph = host.querySelector<HTMLElement>('[part=glyph]')!;
            glyph.style.fontFamily = 'monospace';
            const entries = [host, ...host.querySelectorAll<HTMLElement>('*')]
                .map(node => ({ node, style: node.getAttribute('style'), font: parseFloat(getComputedStyle(node).fontSize) }));
            try {
                for (const { node, font } of entries) node.style.setProperty('font-size', `${font * 2}px`, 'important');
                for (const dir of ['ltr', 'rtl']) {
                    host.dir = dir;
                    const content = host.querySelector<HTMLElement>('[part=content]')!;
                    const bounds = host.getBoundingClientRect();
                    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
                    while (walker.nextNode()) {
                        if (!walker.currentNode.textContent?.trim()) continue;
                        const range = document.createRange();
                        range.selectNodeContents(walker.currentNode);
                        for (const rect of range.getClientRects()) {
                            expect(rect.left).toBeGreaterThanOrEqual(bounds.left - 1);
                            expect(rect.right).toBeLessThanOrEqual(bounds.right + 1);
                        }
                    }
                    // Both glyph and label remain visible on separate rows.
                    expect(content.getBoundingClientRect().height).toBeGreaterThan(glyph.getBoundingClientRect().height);
                }
            } finally {
                for (const { node, style } of entries) {
                    if (style === null) node.removeAttribute('style');
                    else node.setAttribute('style', style);
                }
            }
        }
    },
});
