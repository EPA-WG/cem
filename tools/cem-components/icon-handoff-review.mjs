// Explicit registration calls in fresh documents. No installation callback
// or synthetic dependency elements in the connected tree.
import assert from 'node:assert/strict';
import { collectRegistryComparison } from './registry-browser.mjs';
import { lifecycleResponses } from './icon-lifecycle-fixture.mjs';
import { cases, key } from './icon-handoff-cases.mjs';

const variant = process.argv[4];
assert.ok(['lifecycle', 'handoff'].includes(variant));
const responses = variant === 'lifecycle' ? lifecycleResponses :
    (await import('./icon-handoff-fixture.mjs')).handoffResponses;
function candidate(loader, styles) {
    const modules = responses(loader, styles);
    modules['cem-elements.js'] += `
window.fixtureOwners = tag => {
    const provider = inspectBrowserTagRegistration(customElements.get(tag))?.declaration;
    if (!provider) return;
    const placement = declarationStyleOwners.get(provider);
    return {
        explicit: placement?.currentOwner?.element.deref(),
        parents: [...(placement?.fixtureParents ?? [])].map(p => p.producedTag).sort(),
    };
};`;
    return modules;
}

async function inspect({ group, name, variant }) {
    const { CemElementRuntime, createCemDeclarationScope, grantCemApplicationNetwork } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    const events = [], attempts = [], samples = {};
    const runtime = new CemElementRuntime({ declarationScope: root, applicationHttpHop(url, init) {
        events.push(['hop', new URL(url).pathname, init.credentials]);
        return fetch(url, init);
    } });
    const icon = 'cem-icon', button = 'cem-icon-button', nav = 'cem-nav', theme = 'cem-theme-switch';
    const tags = [icon, button, nav, theme];
    const src = tag => new URL('../src/components/' + tag + '/' + tag + '.xhtml', document.baseURI);
    const nodes = new Map(), ids = new Map(), styles = new Map();
    function id(node) {
        if (!node) return null;
        if (!ids.has(node)) ids.set(node, ids.size + 1);
        return ids.get(node);
    }
    function area(tag = 'div') {
        const container = document.createElement(tag);
        document.body.append(container);
        return container;
    }
    const box = area(), other = area();
    const app = area('cem-application');
    app.id = 'handoff';
    let grant;
    if (name === 'revoked') {
        const rules = document.createElement('template');
        rules.innerHTML = '<export api="network" to="handoff">' + tags.map(tag =>
            '<allow transport="http" scheme="http" host="127.0.0.1" path="' + src(tag).pathname + '" methods="GET"></allow>'
        ).join('') + '</export>';
        grant = grantCemApplicationNetwork(null, app, rules.content.firstElementChild);
    }
    const label = node => [...nodes].find(([, value]) => value === node)?.[0] ?? null;
    function make(key, tag, parent = box) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        node.setAttribute('src', src(tag).href + '#' + tag);
        nodes.set(key, node);
        parent?.append(node);
        return node;
    }
    async function register(key, node = nodes.get(key)) {
        const before = runtime.diagnosticsFor(node).length;
        const attempt = { key };
        attempts.push(attempt);
        try {
            attempt.started = runtime.registerDeclaration(node);
            await runtime.whenDeclarationSettled(node);
        } catch (error) { attempt.error = [error.name, error.message]; }
        attempt.codes = runtime.diagnosticsFor(node).slice(before).map(d => d.code);
        attempt.owned = runtime.declarationOwners.has(node);
    }
    let host;
    async function render() {
        host = document.createElement(button);
        host.setAttribute('image', '◐');
        host.setAttribute('aria-label', 'Theme');
        document.body.append(host);
        await runtime.whenRenderSettled(host);
        const child = host.querySelector(icon);
        if (child) await runtime.whenRenderSettled(child);
    }
    const frame = () => new Promise(done => requestAnimationFrame(done));
    function snapshot() {
        const mounted = [...document.querySelectorAll('style[data-cem-declaration-style]')];
        for (const style of mounted) if (!styles.has(style)) styles.set(style,
            style.textContent.includes('--cem-icon-size-small') ? icon :
                style.textContent.includes('--cem-control-height-xx-large') ? button : 'unknown');
        const explicit = [], edges = [];
        for (const tag of tags) {
            const placement = window.fixtureOwners(tag);
            if (placement?.explicit) explicit.push(label(placement.explicit));
            for (const parent of placement?.parents ?? []) edges.push([parent, tag]);
        }
        return {
            defined: tags.filter(tag => customElements.get(tag)).map(tag => [tag, id(customElements.get(tag))]),
            explicit, edges,
            styles: [...styles].map(([style, tag]) => [tag, id(style), style.dataset.cemStyleKey,
                label(style.parentElement), style.isConnected, style.parentElement === null]),
            order: mounted.map(s => styles.get(s)),
            glyphs: [...document.querySelectorAll('[part~=glyph]')].map(g => [id(g), g.textContent]),
            traceLength: window.registryTrace.length,
        };
    }
    async function sample(key) {
        await frame();
        samples[key] = snapshot();
        await frame();
        if (JSON.stringify(samples[key]) !== JSON.stringify(snapshot())) throw Error('unstable ' + key);
    }
    function change(node) {
        if (name === 'dispose') root.dispose();
        if (name === 'ancestor' || name === 'shared') box.setAttribute('data-cem-registry', 'private');
        if (name === 'receipt') node.setAttribute('data-cem-ssr-registry', 'changed');
        if (name === 'move') {
            other.setAttribute('data-cem-registry', 'private');
            other.append(node);
        }
        if (name === 'application') app.append(node);
        if (name === 'revoked') grant.revoke();
    }
    if (group === 'pending') {
        let held, resume;
        const blocked = new Promise(done => { held = done; });
        const release = new Promise(done => { resume = done; });
        const load = runtime.loadSrcDocument.bind(runtime);
        const parsed = runtime.loadSrcDocumentParsed.bind(runtime);
        let pending;
        runtime.loadSrcDocument = async (url, ...args) => {
            const response = await load(url, ...args);
            if (url === src(icon).href && !events.length) {
                events.push(['hold']);
                held();
                await release;
                events.push(['return']);
            }
            return response;
        };
        runtime.loadSrcDocumentParsed = (node, path) => {
            const task = parsed(node, path);
            if (path === src(icon).href) pending ??= task;
            return task;
        };
        const node = make('button', button);
        const task = register('button');
        await Promise.race([blocked, task.then(() => { throw Error('missed read barrier'); })]);
        change(node);
        let timer;
        events.push(['early', await Promise.race([task.then(() => true),
            new Promise(done => { timer = setTimeout(() => done(false), 1000); })])]);
        clearTimeout(timer);
        await sample('held');
        resume();
        await pending;
        events.push(['parsed']);
        await task;
        await sample('late');
        if (name !== 'dispose') {
            box.removeAttribute('data-cem-registry');
            node.removeAttribute('data-cem-ssr-registry');
            await register('retry', node);
            if (customElements.get(button)) await render();
            await sample('retry');
        }
    } else if (group === 'boundary') {
        const node = make('nav', nav, name === 'revoked' ? app : box);
        await register('nav');
        if (name === 'dispose' || name === 'shared') await register('theme', make('theme', theme, other));
        await render();
        await sample('initial');
        change(node);
        await sample('changed');
        await register('invalid', node);
        await sample('invalid');
        if (name === 'dispose' || name === 'revoked') {
            node.remove();
            await sample('removed');
            (name === 'revoked' ? app : box).append(node);
            await register('rejoin', node);
            await sample('rejoin');
        } else {
            box.removeAttribute('data-cem-registry');
            node.removeAttribute('data-cem-ssr-registry');
            if (node.parentElement !== box) box.append(node);
            await register('restored', node);
            await sample('restored');
        }
    } else {
        const direct = name === 'replacement' || name === 'detached';
        const first = make('first', direct ? button : nav, name === 'detached' ? null : box);
        const explicit = () => register('button', make('button', button, other));
        if (name === 'early') await explicit();
        await register('first');
        if (name === 'detached') {
            await sample('reserved');
            await register('duplicate', make('duplicate', button));
            box.append(first);
            await register('mount', first);
        }
        await render();
        await sample('initial');
        if (direct) {
            first.remove();
            await sample('gap');
            if (name === 'replacement') await explicit();
            else {
                box.append(first);
                await register('mount-again', first);
            }
            await sample('remount');
            if (name === 'replacement') {
                box.append(first);
                await register('rejoin', first);
                await sample('both');
                nodes.get('button').remove();
                await sample('original');
                await register('duplicate', make('duplicate', button));
            }
        } else {
            await register('theme', make('theme', theme, other));
            await sample('shared');
            if (['late', 'borrowed', 'independent'].includes(name)) {
                await explicit();
                await sample('explicit');
            }
            if (name === 'independent') {
                await register('icon', make('icon', icon));
                await sample('independent');
            }
            if (name === 'late' || name === 'borrowed') {
                nodes.get('button').remove();
                await sample('fallback');
            }
            if (name === 'borrowed') {
                const replacement = make('replacement', button, other);
                await register('replacement', replacement);
                await sample('replacement');
                other.append(nodes.get('button'));
                await register('rejoin', nodes.get('button'));
                await register('duplicate', make('duplicate', button));
                await sample('both');
                replacement.remove();
                await sample('original');
                nodes.get('button').remove();
                await sample('fallback-again');
            }
            first.remove();
            await sample('handoff');
            nodes.get('theme').remove();
            await sample('last-root');
            if (name === 'early' || name === 'independent') {
                nodes.get('button').remove();
                await sample('no-button');
            }
            if (name === 'independent') nodes.get('icon').remove();
        }
        first.remove();
        await sample('released');
        box.append(first);
        await register('return', first);
        await register('repeat', first);
        await sample('returned');
    }
    return { variant, samples, events, attempts };
}

await collectRegistryComparison({ cases, key, candidate, inspect, assets: () => ({ variant }) });
