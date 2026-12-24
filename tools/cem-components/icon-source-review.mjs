// Compare the original acquisition fixture with the guarded response override.
// Scripts and declarations in the installation are read-only in both runs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collectRegistryComparison } from './registry-browser.mjs';
import { acquisitionResponses } from './icon-acquisition-fixture.mjs';
import { cases, key, malformed, grants, icon, button, nav, parent, source, bundle } from './icon-source-cases.mjs';

async function resources(installed) {
    const routes = new Map();
    const serve = (path, body) => routes.set(path, { contentType: 'application/xhtml+xml', body });
    for (const tag of [icon, button, nav]) {
        const body = await readFile(join(installed, source(tag)), 'utf8');
        serve(source(tag, '/mirror'), body);
        if (tag === nav) continue;
        const requester = await readFile(join(installed, source(parent(tag))), 'utf8');
        for (const fault of malformed) {
            const directory = '/invalid/' + fault;
            // Keep the navigation and button test inputs separate. A button
            // is both the parent of the icon and a potential invalid target.
            const path = directory + '/' + tag;
            const variants = {
                missing: body.replace('id="' + tag + '"', 'id="unrelated-tag"'),
                ambiguous: body.replace('</cem-element>', '<template id="' + tag + '"></template></cem-element>'),
                'wrong-owner': body.replace('tag="' + tag + '"', 'tag="unrelated-tag"'),
                'wrong-wrapper': body.replace('<cem-element ', '<section ').replace('</cem-element>', '</section>'),
                'wrong-type': body.replace('type="text/cem-ml"', 'type="text/plain"'),
                'wrong-fragment': body,
            };
            const root = fault === 'wrong-fragment'
                ? requester.replace('@tag=' + tag + ' ', '@tag=other-target ').replace('#' + tag + '"}', '#other-target"}') : requester;
            assert.notEqual(fault === 'wrong-fragment' ? root : variants[fault],
                fault === 'wrong-fragment' ? requester : body, fault);
            serve(source(parent(tag), path), root);
            serve(source(tag, path), variants[fault]);
            if (tag === button) serve(source(icon, path), await readFile(join(installed, source(icon)), 'utf8'));
        }
    }
    // Same effective button base, different outgoing edge. This isolates the
    // edge check from the primary source base and template body checks.
    const original = await readFile(join(installed, source(button)), 'utf8');
    serve(source(button).replace('cem-icon-button/cem-icon-button.xhtml', 'other/cem-icon.xhtml'),
        await readFile(join(installed, source(icon)), 'utf8'));
    serve('/edge.xhtml', '<section xml:base="' + source(button) + '">' +
        original.replace('../cem-icon/cem-icon.xhtml', '../other/cem-icon.xhtml') + '</section>');
    return routes;
}

function assets(test) {
    const { group, tag, mirrored, first, scenario } = test;
    const ref = (tag, path = source(tag)) => ({ tag, src: path + '#' + tag });
    if (group === 'authority') {
        const late = scenario.endsWith('late');
        const seed = scenario === 'cached' ? ref(icon) : scenario.endsWith('borrowed') ? ref(button) : late ? ref(nav) : null;
        const attempt = late ? ref(button, bundle) : ref(['direct', 'cached'].includes(scenario) ? button : nav);
        return { seed, attempt, allowed: grants[scenario]?.map(name => name === bundle ? bundle : source(name)) ?? null };
    }
    if (group === 'target') return { attempt: ref(parent(tag), source(parent(tag), '/invalid/' + test.fault + '/' + tag)) };
    const explicit = ref(tag, group === 'edge' ? '/edge.xhtml' : mirrored === 'explicit' ? source(tag, '/mirror') : bundle);
    const automatic = ref(parent(tag), source(parent(tag), mirrored === 'automatic' ? '/mirror' : undefined));
    return first === 'explicit' ? { seed: explicit, attempt: automatic } : { seed: automatic, attempt: explicit };
}

async function inspect({ group, scenario, seed, attempt, allowed, variant }) {
    const { CemElementRuntime, CEM_RESOURCE_BASE_URL, grantCemApplicationNetwork } = await import('@epa-wg/cem-elements');
    const events = [];
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (url, init) => {
        const path = new URL(url.url ?? url, document.baseURI).pathname;
        if (path.endsWith('.xhtml')) events.push(['fetch', path, init?.credentials ?? null]);
        return nativeFetch(url, init);
    };
    const runtime = new CemElementRuntime({
        applicationHttpHop(url, init) {
            events.push(['hop', new URL(url).pathname, init.method, init.credentials]);
            return fetch(url, init);
        },
    });
    const register = runtime.registerResolvedDeclaration.bind(runtime);
    let grant;
    runtime.registerResolvedDeclaration = (...args) => {
        if (scenario === 'revoked' && args[1] === 'cem-icon') {
            grant.revoke();
            events.push(['revoked', args[1]]);
        }
        return register(...args);
    };
    const nodes = new Map();
    const ids = new Map();
    function id(value) {
        if (!value) return null;
        if (!ids.has(value)) ids.set(value, ids.size + 1);
        return ids.get(value);
    }
    const tags = ['cem-icon', 'cem-icon-button', 'cem-nav'];
    const codes = node => runtime.diagnosticsFor(node).map(d => [d.severity, d.code, d.message]);
    async function declare(label, spec, area) {
        const node = document.createElement('cem-element');
        nodes.set(node, label);
        node.setAttribute('tag', spec.tag);
        // Match the automatic request's exact URL, including the loader cache key.
        node.setAttribute('src', new URL(spec.src, document.baseURI).href);
        area.append(node);
        let error = null;
        try {
            runtime.registerDeclaration(node);
            await runtime.whenDeclarationSettled(node);
        } catch (e) { error = [e.name, e.message]; }
        return { error, accepted: runtime.declarationOwners.has(node), diagnostics: codes(node) };
    }
    // An existing provider must retain both its rendered glyph and actual
    // managed style nodes. Read the browser and runtime records separately.
    let glyph;
    function state() {
        const styles = [...document.querySelectorAll('style[data-cem-declaration-style]')];
        return {
            tags: tags.map(tag => {
                const probe = document.createElement(tag);
                const compiled = runtime.declarationsByDocument.get(document)?.get(tag);
                return { tag, ctor: id(customElements.get(tag)), compiled: id(compiled),
                    visible: runtime.hasDeclarationFor(probe), base: probe[CEM_RESOURCE_BASE_URL] ?? null };
            }),
            owners: [...nodes].filter(([node]) => runtime.declarationOwners.has(node)).map(([, name]) => name),
            styles: styles.map(style => [id(style), nodes.get(style.parentElement), style.dataset.cemStyleKey]),
            glyph: glyph ? [id(glyph), glyph.isConnected, glyph.textContent] : null,
        };
    }
    let initial;
    if (seed) {
        initial = await declare('seed', seed, document.body);
        // Render outside the application so no consumer adds a new grant.
        const host = document.createElement(seed.tag === 'cem-icon' ? 'cem-icon' : 'cem-icon-button');
        host.setAttribute('image', '◐');
        host.setAttribute('aria-label', 'Theme');
        document.body.append(host);
        await runtime.whenRenderSettled(host);
        const child = host.querySelector('cem-icon');
        if (child) await runtime.whenRenderSettled(child);
        glyph = host.querySelector('[part~=glyph]');
    }
    let area = document.body;
    if (group === 'authority') {
        area = document.createElement('cem-application');
        area.id = 'icon-consumer';
        document.body.append(area);
        if (allowed) {
            const rules = document.createElement('template');
            rules.innerHTML = '<export api="network" to="icon-consumer">' + allowed.map(path =>
                '<allow transport="http" scheme="http" host="127.0.0.1" path="' + path + '" methods="GET"></allow>'
            ).join('') + '</export>';
            grant = grantCemApplicationNetwork(null, area, rules.content.firstElementChild);
        }
    }
    const before = state();
    const start = window.registryTrace.length;
    events.push(['attempt']);
    const mutations = [];
    const observer = new MutationObserver(records => {
        for (const record of records) for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (node.matches?.('style[data-cem-declaration-style]')) mutations.push([id(node), nodes.get(record.target)]);
        }
    });
    observer.observe(document, { subtree: true, childList: true });
    const result = await declare('attempt', attempt, area);
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    observer.disconnect();
    return { variant, seed, attempt, initial, before, start, events, result, after: state(), mutations };
}

const variant = process.argv[4];
assert.ok(['original', 'guarded', 'lifecycle', 'handoff'].includes(variant));
const candidate = variant === 'original' ? acquisitionResponses :
    variant === 'handoff' ? (await import('./icon-handoff-fixture.mjs')).handoffResponses :
    variant === 'lifecycle' ? (await import('./icon-lifecycle-fixture.mjs')).lifecycleResponses :
    (await import('./icon-source-fixture.mjs')).guardedResponses;
const selected = cases.filter(test => !process.argv[5] || key('', '', test).includes(process.argv[5]));
assert.ok(selected.length);
await collectRegistryComparison({ cases: selected, key, candidate, resources, inspect,
    assets: test => ({ variant, ...assets(test) }) });
