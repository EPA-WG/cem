// A/B comparison using the installed declaration element's own connectedCallback.
// Keep registration, stylesheet placement and new instance visibility distinct.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectRegistryComparison } from './registry-browser.mjs';

export const cases = ['inline', 'icon'].flatMap(kind => ['page', 'a', 'inner'].flatMap(location =>
    ['original', 'replacement'].map(route => ({ kind, location, route }))));
export const key = (engine, mode, test) => [engine, mode, test.kind, test.location, test.route].join('-');

function observe(source) {
    // Read both candidates only during an explicit hasDeclarationFor probe.
    // The original selection expression still decides every lookup.
    const lookup = 'return declaration && this.declarationVisibleAt(declaration.declarationElement, instance) ? declaration : undefined;';
    assert.equal(source.split(lookup).length, 2);
    return source.replace(lookup, `
        if (window.lookupProbe?.instance === instance) {
            const { phase, location, original, replacement } = window.lookupProbe;
            const describe = node => {
                if (!node) return null;
                const binding = this.declarationOwners.get(node);
                return { connected: node.isConnected, bound: !!binding && binding.compiled === declaration,
                    recorded: this.domDeclarationOwners.get(node)?.dataset.cemRegistry ?? 'page',
                    current: declarationRegistryOwner(node)?.dataset.cemRegistry ?? (node.isConnected ? 'page' : 'detached'),
                    visible: this.declarationVisibleAt(node, instance) };
            };
            window.registryTrace.push({ phase, location, usesOriginal: declaration?.declarationElement === original,
                original: describe(original), replacement: describe(replacement) });
        }
        ${lookup}`);
}

export async function inspect({ kind, location, route }) {
    window.registryTrace = [];
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const runtime = new CemElementRuntime({ declarationScope: createCemDeclarationScope({ document }) });
    runtime.install(window);
    document.body.className = 'cem-theme-light';
    await Promise.all(['../../cem-theme/dist/lib/css/cem-combined.css', '../dist/styles.css'].map(href =>
        new Promise((done, fail) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.onload = () => done();
            link.onerror = () => fail(new Error(href));
            document.head.append(link);
        })));
    const areas = { page: document.body };
    for (const name of ['a', 'b', 'inner']) {
        const section = document.createElement('section');
        section.dataset.cemRegistry = name;
        areas[name === 'inner' ? 'a' : 'page'].append(section);
        areas[name] = section;
    }
    const icon = kind === 'icon';
    const tag = icon ? 'cem-icon' : 'sample-card';
    const diagnostics = node => runtime.diagnosticsFor(node).map(d => [d.severity, d.code, d.message]);
    function declaration() {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (icon) node.setAttribute('src', './components.xhtml#cem-icon');
        else {
            const template = document.createElement('template');
            template.innerHTML = '<style>span { color: rgb(1, 2, 3); }</style><span>Ready</span>';
            node.append(template);
        }
        return node;
    }
    const registrations = {};
    async function connect(step, node, where = location) {
        areas[where].append(node);
        await runtime.whenDeclarationSettled(node);
        registrations[step] = diagnostics(node);
    }
    const original = declaration();
    let replacement;
    await connect('initial', original);
    const constructor = customElements.get(tag);
    const snapshots = {};
    let style;
    function hosts() {
        return Object.fromEntries(Object.entries(areas).map(([name, area]) => {
            const host = document.createElement(tag);
            if (icon) host.setAttribute('image', '◐');
            area.append(host);
            return [name, host];
        }));
    }
    function read(nodes, phase) {
        return Object.fromEntries(Object.entries(nodes).map(([name, node]) => {
            if (phase) window.lookupProbe = { instance: node, original, replacement, phase, location: name };
            const visible = runtime.hasDeclarationFor(node);
            window.lookupProbe = undefined;
            const content = node.querySelector(icon ? '[part~=glyph]' : 'span');
            const css = getComputedStyle(node);
            const rect = node.getBoundingClientRect();
            return [name, { visible, text: content?.textContent ?? null, diagnostics: diagnostics(node),
                color: content && getComputedStyle(content).color, display: css.display,
                size: [rect.width, rect.height], zone: css.getPropertyValue('--cem-coupling-zone-min').trim() }];
        }));
    }
    const initial = hosts();
    let remountHosts;
    async function snapshot(phase) {
        const fresh = hosts();
        await Promise.all([...Object.values(initial), ...Object.values(fresh), ...Object.values(remountHosts ?? {})]
            .map(node => runtime.whenRenderSettled(node)));
        await new Promise(done => requestAnimationFrame(() => done()));
        const styles = [...document.querySelectorAll('style[data-cem-declaration-style]')].filter(node =>
            node.parentElement === original || node.parentElement === replacement);
        style ??= styles[0];
        snapshots[phase] = {
            stable: !!constructor && constructor === customElements.get(tag),
            count: styles.length, connected: style?.isConnected,
            owner: original.contains(style) ? 'original' : replacement?.contains(style) ? 'replacement' : null,
            initial: read(initial), fresh: read(fresh, phase), retained: remountHosts && read(remountHosts),
        };
        if (phase === 'remount') remountHosts = fresh;
    }
    await snapshot('initial');
    original.remove();
    await snapshot('gap');
    if (route === 'replacement') replacement = declaration();
    await connect('remount', replacement ?? original);
    await snapshot('remount');
    const duplicate = declaration(), sibling = declaration();
    await connect('duplicate', duplicate);
    await connect('sibling', sibling, 'b');
    duplicate.remove();
    sibling.remove();
    if (replacement) await connect('rejoin', original);
    await snapshot('both');
    if (replacement) {
        original.remove();
        await snapshot('replacementOnly');
        await connect('return', original);
        replacement.remove();
    }
    await snapshot('originalOnly');
    // Reattach the same hosts to distinguish passive recovery from a new connection.
    for (const [name, node] of Object.entries(remountHosts)) {
        node.remove();
        areas[name].append(node);
    }
    await snapshot('hostReconnect');
    original.remove();
    await snapshot('end');
    return { registrations, snapshots, density: document.body.dataset.cemDensity };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    await collectRegistryComparison({ cases, key, observe, inspect });
}
