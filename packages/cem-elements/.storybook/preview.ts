/// <reference types="vite/client" />

import { installCemElementRuntime, createCemDeclarationScope, CemElementRuntime } from '../src/index.js';
export { getCemActionInvocation, mountCemView } from '../src/index.js';
export { nativeTap, nativeInputPoint, nativeTouchGesture, nativePenDrag, nativeWheel } from './native-input.js';
export { captureJourneyFailure } from './journey-diagnostics.js';
import '@epa-wg/cem-demo-element';
import '@epa-wg/cem-theme/styles.css';
import { themeMode } from './theme.js';
import { definePreview } from '@storybook/web-components-vite';
import { treeProcessingTimingOptions } from './tree-processing-timing.js';
import { startReadinessTiming } from './readiness-timing.js';
import { setDomAssertionRuntime } from './dom-assertions.js';
import { assertSourceLoadedCoverage } from './demo-coverage.js';
export type { CemElementRuntime, DataIslandSnapshot } from '../src/index.js';
export { captureFormSnapshot, expectComponentEvent, assertAccessibleName, assertAriaReferenceIntegrity, assertFocusVisible, assertLightDomRendered, captureVisualSnapshot, nextRenderFrame, type VisualSnapshot } from './dom-assertions.js';

export const retainedCssEnabled = import.meta.env.STORYBOOK_CEM_RETAINED_CSS !== '0';
let runtime: CemElementRuntime | undefined;
const declarationLoads = new Map<string, Promise<void>>();
const moduleUrlDemoUrl = new URL('../demo/module-url.html', import.meta.url);
// Resolve demo assets from the external declaration URL at runtime. Keeping the
// second argument dynamic prevents Vite from inlining small SVGs as data URLs,
// which would change the import-map address semantics being demonstrated.
const moduleUrlDemoSmileyUrl = new URL('./lib-dir/Smiley.svg', moduleUrlDemoUrl);
const moduleUrlDemoConfusedUrl = new URL('./confused.svg', moduleUrlDemoUrl);
const moduleUrlDemoSquareUrl = new URL('./wc-square.svg', moduleUrlDemoUrl);
const moduleUrlDemoRelativeReferrerUrl = new URL('./relative-referrer/', moduleUrlDemoUrl);
const moduleUrlDemoMappedReferrerUrl = new URL('./module-referrer/', moduleUrlDemoUrl);

function installStorybookRuntime(): CemElementRuntime {
    return installCemElementRuntime(window, {
        ...treeProcessingTimingOptions,
        retainedStylesheets: retainedCssEnabled ? {} : false,
        moduleUrlRoot: {
            importMap: {
                imports: {
                    '@epa-wg/cem-elements/': new URL('../', moduleUrlDemoUrl).href,
                    '@epa-wg/cem-elements/demo/lib-dir/Smiley.svg': moduleUrlDemoSmileyUrl.href,
                    '@epa-wg/material': 'https://storybook.example.test/material/',
                    'demo-src-image': withSearch(moduleUrlDemoSmileyUrl, 'src', 'module'),
                    'demo-referrer-image': withSearch(moduleUrlDemoSmileyUrl, 'referrer', 'default'),
                    'demo-module-referrer': new URL('./module-referrer/component.js', moduleUrlDemoUrl).href,
                    'embed-lib': new URL('./lib-dir/embed-lib.html', moduleUrlDemoUrl).href,
                    'lib-root/': new URL('./lib-dir/', moduleUrlDemoUrl).href,
                },
                scopes: {
                    [moduleUrlDemoRelativeReferrerUrl.href]: {
                        'demo-referrer-image': withSearch(moduleUrlDemoSmileyUrl, 'referrer', 'relative'),
                    },
                    [moduleUrlDemoMappedReferrerUrl.href]: {
                        'demo-referrer-image': withSearch(moduleUrlDemoConfusedUrl, 'referrer', 'module'),
                    },
                    'https://referrer.example.test/absolute/': {
                        'demo-referrer-image': withSearch(moduleUrlDemoSquareUrl, 'referrer', 'absolute'),
                    },
                },
            },
        },
    });
}

function withSearch(input: URL, name: string, value: string): string {
    const url = new URL(input);
    url.searchParams.set(name, value);
    return url.href;
}

const preview = definePreview({
    globalTypes: { cemTheme: { description: 'CEM theme mode' } },
    initialGlobals: { cemTheme: 'native' },
    decorators: [(story, context) => {
        // Public theme selectors are nested below :root, so the preview body
        // owns the mode rather than the document element itself.
        document.body.setAttribute('data-theme', `cem-theme-${themeMode(context.globals.cemTheme)}`);
        return story();
    }],
    parameters: {
        controls: {
            disable: true,
        },
    },
    beforeAll: async () => {
        runtime = installStorybookRuntime();
        setDomAssertionRuntime(cemStoryRuntime);
    },
    afterEach: ({ id, canvasElement }) => {
        assertSourceLoadedCoverage(id, canvasElement);
    },
});

/** The runtime that owns the preview's declaration custom element. */
export function storybookCemRuntime(): CemElementRuntime {
    return runtime ??= installStorybookRuntime();
}

export function loadCemDeclaration(path: string, source: string): Promise<void> {
    const existing = declarationLoads.get(path);
    if (existing) return existing;

    const load = registerCemDeclaration(path, source);
    declarationLoads.set(path, load);
    return load;
}

/** Source-backed dependency setup for compound declaration stories. */
const componentDeclarations = import.meta.glob<string>('../../cem-components/src/components/*/*.xhtml', { query: '?raw', import: 'default' });
export async function cemComponentDeclarationSource(name: string): Promise<string> {
    const source = componentDeclarations[`../../cem-components/src/components/${name}/${name}.xhtml`];
    if (!source) throw new Error(`Unknown component declaration ${name}`);
    return source();
}

/** Read shared demo layout CSS for real-playground geometry fixtures. */
export async function cemComponentDemoStyles(): Promise<string> {
    return (await import('../../cem-components/demo.css?raw')).default;
}

/** Read the canonical property page through the shared test/setup boundary. */
const componentPlaygrounds = import.meta.glob<string>('../../cem-components/playgrounds/*.html', { query: '?raw', import: 'default' });
export async function cemComponentPlaygroundSource(name: string): Promise<string> {
    const source = componentPlaygrounds[`../../cem-components/playgrounds/${name}.html`];
    if (!source) throw new Error(`Unknown component playground ${name}`);
    return source();
}
/** Read a shipped workflow declaration through the shared test/setup boundary. */
const workflowDeclarations = import.meta.glob<string>('../../cem-components/playgrounds/*.xhtml', { query: '?raw', import: 'default' });
export async function cemWorkflowDeclarationSource(name: string): Promise<string> {
    const source = workflowDeclarations[`../../cem-components/playgrounds/${name}.xhtml`];
    if (!source) throw new Error(`Unknown workflow declaration ${name}`);
    return source();
}
/** Isolated host setup for worker/fallback declaration lifecycle plays. */
export function createCemStoryRuntime(root: HTMLElement, fallback: boolean) {
    const declarationTag = `declaration-${crypto.randomUUID()}`;
    const scope = createCemDeclarationScope({ document: root.ownerDocument });
    const runtime = new CemElementRuntime({ declarationTag, declarationScope: scope,
        ...(fallback ? { processingWorkerFactory: () => { throw new Error('fallback fixture'); } } : {}) });
    runtime.install(window);
    const declare = async (source: string, tag: string) => {
        const parsed = document.createElement('template'); parsed.innerHTML = source;
        const original = parsed.content.querySelector('cem-element');
        if (!original) throw new Error('Missing source declaration');
        const declaration = document.createElement(declarationTag);
        for (const attribute of original.attributes) if (attribute.name !== 'tag') declaration.setAttribute(attribute.name, attribute.value);
        declaration.setAttribute('tag', tag); declaration.append(...original.childNodes); root.append(declaration);
        await runtime.whenDeclarationSettled(declaration); return declaration;
    };
    return { runtime, scope, declarationTag, declare };
}
export async function loadCemComponent(name: string): Promise<void> {
    await loadCemDeclaration(name, await cemComponentDeclarationSource(name));
}

/** Canonical dependencies for cross-component workflow fixtures. */
export async function loadCemWorkflowDependencies(): Promise<void> {
    for (const path of Object.keys(componentDeclarations)) {
        const name = path.split('/').at(-2);
        if (!name) throw new Error(`Invalid component declaration path ${path}`);
        await loadCemComponent(name);
    }
}

async function registerCemDeclaration(path: string, source: string): Promise<void> {
    runtime ??= installStorybookRuntime();
    const parsed = document.createElement('template');
    parsed.innerHTML = source.trim();
    const declaration = parsed.content.firstElementChild;
    if (!(declaration instanceof HTMLElement) || declaration.localName !== 'cem-element') {
        throw new Error(`${path} must contain one root <cem-element> declaration`);
    }

    declaration.hidden = true;
    declaration.dataset.cemStorybookDeclaration = path;
    document.body.prepend(declaration);
    await runtime.whenDeclarationSettled(declaration);

    const errors = runtime
        .diagnosticsFor(declaration)
        .filter(({ severity }) => severity === 'error' || severity === 'fatal');
    if (errors.length > 0) {
        throw new Error(errors.map(({ code, message }) => `${code}: ${message}`).join('\n'));
    }
}

export function traceCemReadiness(root: HTMLElement, story: string): void {
    startReadinessTiming(root, story, runtime);
}

/** Read diagnostic history without creating a runtime snapshot or revision. */
export function cemDiagnosticCodes(target: HTMLElement): readonly string[] {
    if (!runtime) throw new Error('Storybook CEM runtime is not installed');
    return runtime.diagnosticsFor(target).map(({ code }) => code);
}

export async function whenCemRendered(instance: HTMLElement): Promise<void> {
    await customElements.whenDefined(instance.localName);
    await runtime?.whenRenderSettled(instance);
}

/** Shared story runtime for retained declaration state and workflow dependency setup. */
export function cemStoryRuntime(): CemElementRuntime {
    if (!runtime) throw new Error('Storybook CEM runtime is not installed');
    return runtime;
}

/** Settle a source page and the declarations/instances in its initial output. */
export async function whenCemSourceRendered(host: HTMLElement): Promise<void> {
    await whenCemRendered(host);
    const declarations = Array.from(host.querySelectorAll<HTMLElement>('cem-element'));
    // Anonymous instances are created after their declarations settle.
    await Promise.all(declarations.map(declaration => runtime?.whenDeclarationSettled(declaration)));
    await Promise.all(declarations.flatMap(declaration => {
        const tag = declaration.getAttribute('tag');
        return tag ? Array.from(host.querySelectorAll<HTMLElement>(tag), whenCemRendered) : [];
    }));
}

export default preview;

export type { CemSortDetail, CemPageDetail } from '../src/index.js';
