// Response-only experiment for the five static source edges in icon-dependency-design.md.
// The two packed modules stay on disk unchanged. Every edit has one exact anchor.
import { edit } from './registry-loader-fixture.mjs';

// Runs in the loader module. The fixture has one live page root, a fixed acyclic
// graph and a common read policy. No real declaration can mark itself automatic.
function acquisitionFixture() {
    const jobs = new WeakMap();
    const requests = new WeakMap();
    const targets = new WeakMap();
    const trace = window.registryTrace = [];
    function migrate(text) {
        // Transform only the known leading instructions, before source selection.
        return text.replace(/(<template id="(cem-icon-button|cem-theme-switch|cem-nav|cem-gallery-page|cem-gallery-nav)" type="text\/cem-ml")>(\s*)\{cem-element @tag=([\w-]+) @src="([^"]+)"\}/g,
            (_, header, tag, space, dep, src) => {
                if (!src.endsWith('#' + dep)) throw Error('unexpected dependency in ' + tag);
                return header + ' requires="' + src + '">' + space;
            });
    }
    async function reserve(scope, node, tag, run) {
        if (scope.parent || node.closest('[data-cem-registry]')) throw Error('fixture requires a page root');
        let queue = jobs.get(scope);
        if (!queue) jobs.set(scope, queue = new Map());
        const previous = queue.get(tag);
        let release;
        const pending = new Promise(done => { release = done; });
        queue.set(tag, pending);
        const claim = requests.get(node) ?? { kind: 'explicit' };
        requests.set(node, claim);
        claim.previous = previous;
        trace.push({ phase: 'reserve', tag, kind: claim.kind, queued: !!previous });
        try {
            await run();
        } finally {
            if (queue.get(tag) === pending) queue.delete(tag);
            release();
        }
    }
    function selected(node, tag, document, base) {
        const claim = requests.get(node);
        const target = document.getElementById(tag);
        if (!isValidCustomElementName(tag) || target?.localName !== 'template'
            || document.querySelectorAll('[id="' + CSS.escape(tag) + '"]').length !== 1
            || target.parentElement.getAttribute('tag') !== tag) throw Error('invalid source for ' + tag);
        const ref = target.getAttribute('requires');
        if (ref !== null && !/^(?:\.\.?\/)+[\w/-]+\.xhtml#[a-z][\w-]*-[\w-]+$/.test(ref)) throw Error('invalid edge');
        claim.edge = ref === null ? null : new URL(ref, base).href;
        trace.push({ phase: 'source', tag, kind: claim.kind, base, edge: claim.edge });
    }
    function attach(parent, provider) {
        const owners = styleOwnership(provider);
        const parents = owners.fixtureParents ??= new Set();
        if (parents.has(parent)) throw Error('duplicate handle');
        parents.add(parent);
        // Keep the automatic placement separate from the authored owner set.
        owners.fixtureAnchor = () => {
            for (const consumer of parents) {
                const placement = styleOwnership(consumer);
                const node = placement.currentOwner?.element.deref() ?? placement.fixtureAnchor?.();
                if (node?.isConnected && registryCurrent(consumer.registry, node)) return node;
            }
        };
        targets.set(parent, provider);
        trace.push({ phase: 'handle', tag: provider.producedTag, from: parent.producedTag, count: parents.size });
    }
    async function acquire(runtime, compiled) {
        const src = compiled.fixtureEdge;
        const tag = new URL(src).hash.slice(1);
        const scope = compiled.declarationScope;
        // Use a detached source descriptor to exercise the actual src loader,
        // resource bases, compilation and registration. It is never mounted.
        const descriptor = scope.document.createElement(runtime.declarationTag);
        descriptor.setAttribute('tag', tag);
        descriptor.setAttribute('src', src);
        const request = { kind: 'automatic' };
        requests.set(descriptor, request);
        if (!runtime.registerDeclaration(descriptor)) throw Error('rejected request ' + tag);
        await runtime.whenDeclarationSettled(descriptor);
        const diagnostics = runtime.diagnosticsFor(descriptor).map(d => d.code);
        trace.push({ phase: 'settled', tag, diagnostics });
        if (!request.provider || diagnostics.length) throw Error('unavailable ' + tag + ' ' + diagnostics);
        attach(compiled, request.provider);
    }
    function refresh(compiled) {
        for (let next = targets.get(compiled); next; next = targets.get(next)) styleOwnership(next).reconcile();
    }
    return { migrate, reserve, selected, requests, acquire, refresh };
}

export function acquisitionResponses(loader, styles) {
    const runtime = loader + '\nconst acquisition = (' + acquisitionFixture.toString() + ')();\n';
    const entry = 'async registerExternalDeclaration(declarationElement, tag, declarationVersion, src, reference, declarationScope) {';
    let js = edit(runtime, entry, entry + `
        return acquisition.reserve(declarationScope, declarationElement, tag, () =>
            this.fixtureLoad(declarationElement, tag, declarationVersion, src, reference, declarationScope));
    }
    async fixtureLoad(declarationElement, tag, declarationVersion, src, reference, declarationScope) {`);
    js = edit(js, 'new DOMParser().parseFromString(sourceText, format.kind',
        'new DOMParser().parseFromString(acquisition.migrate(sourceText), format.kind');
    const resolve = 'await this.registerResolvedDeclaration(declarationElement, tag, declarationVersion, sourceTemplate, [], declarationScope, {';
    js = edit(js, resolve, `if (reference.id !== tag) throw Error('unexpected selection');
        acquisition.selected(declarationElement, tag, document, resourceBaseUrl);
        ` + resolve);
    const admission = 'async registerResolvedDeclaration(declarationElement, tag, declarationVersion, template, shapeDiagnostics, declarationScope, source, pinnedDeclaration, proof) {';
    js = edit(js, admission, admission + `
        await acquisition.requests.get(declarationElement).previous;
        assertCemDeclarationScopeActive(declarationScope);`);
    const lookup = 'const browserLookup = inspectBrowserTagRegistration(registry?.get(tag));';
    js = edit(js, lookup, lookup + `
        const claim = acquisition.requests.get(declarationElement);
        const automatic = claim.kind === 'automatic';
        compiled.fixtureEdge = claim.edge;
        const provider = browserLookup?.declaration;
        if (provider && (provider.declarationScope !== declarationScope
            || provider.resourceBaseUrl !== compiled.resourceBaseUrl || provider.fixtureEdge !== compiled.fixtureEdge))
            throw Error('incompatible provider source ' + tag);
        if (automatic && provider) {
            if (!canReuseDeclaration(provider, incoming) || provider.registrationIdentity !== compiled.registrationIdentity
                || (logicalLookup.sameScope && logicalLookup.sameScope.declaration !== provider))
                throw Error('incompatible automatic claim ' + tag);
            claim.provider = provider;
            return;
        }`);
    js = edit(js, 'proof?.current();', `if (decision.action === 'define-browser-tag' && compiled.fixtureEdge) {
            await acquisition.acquire(this, compiled);
            if (!registryCurrent(incoming, declarationElement) || registry.get(tag)) throw Error('stale requester');
        }
        proof?.current();`);
    js = edit(js, "if (decision.action !== 'reuse-same-scope') {", "if (!automatic && decision.action !== 'reuse-same-scope') {");
    const add = 'styleOwnership(effectiveDeclaration).add(declarationElement, declarationScope, this.connectedDeclarations.has(declarationElement), incoming);';
    js = edit(js, add, `if (automatic) styleOwnership(effectiveDeclaration);
        else ` + add);
    const install = 'this.installDeclarationStylesheets(effectiveDeclaration);';
    js = edit(js, install, `claim.provider = effectiveDeclaration;
        acquisition.refresh(effectiveDeclaration);
        window.registryTrace.push({ phase: 'publish', tag, kind: claim.kind, action: decision.action });
        ` + install);
    return {
        'cem-elements.js': js,
        'declaration-style-ownership.js': edit(styles,
            'const element = this.currentOwner?.element.deref();',
            'const element = this.currentOwner?.element.deref() ?? (processingActive && this.fixtureAnchor?.());'),
    };
}
