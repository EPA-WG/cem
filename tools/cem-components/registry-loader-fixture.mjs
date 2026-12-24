// Playwright response overrides for a single installed module graph. No
// package writes. Refuse to patch a different or ambiguous runtime layout.
import assert from 'node:assert/strict';

export function edit(source, before, after) {
    assert.equal(source.split(before).length, 2, 'expected one fixture anchor: ' + before);
    return source.replace(before, () => after);
}

// Inserted inside the packed runtime module so the probe uses its existing
// scope, registration and stylesheet machinery.
const helpers = `
const fixtureChildren = new WeakMap();
const fixtureRegistries = new WeakMap();
const fixtureBindings = new WeakMap();

function fixtureLineage(node) {
    const chain = [];
    for (let el = declarationRegistryOwner(node); el;
        el = el.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR) ?? null) {
        if (chain.length === 64) return;
        chain.push({ ref: new WeakRef(el), name: el.getAttribute(DECLARATION_REGISTRY_ATTR) });
    }
    return chain;
}
function fixtureMatches(chain, node) {
    const current = fixtureLineage(node);
    return chain && current && chain.length === current.length && chain.every(({ref, name}, i) =>
        ref.deref() === current[i].ref.deref() && name === current[i].name);
}
function fixtureChild(parent, container) {
    let children = fixtureChildren.get(parent);
    if (!children) fixtureChildren.set(parent, children = new WeakMap());
    let child = children.get(container);
    if (!child) {
        child = createCemDeclarationScope({ document: parent.document, parent });
        children.set(container, child);
    }
    return child;
}
function fixtureActive(scope) {
    try { assertCemDeclarationScopeActive(scope); return true; }
    catch { return false; }
}
function fixtureValid(binding, node, consumer) {
    return binding && binding.scope.document === node.ownerDocument && fixtureActive(binding.scope)
        && fixtureMatches(binding.chain, node)
        && binding.receipt === node.getAttribute(SSR_REGISTRY_ATTR)
        && binding.runtime.domDeclarationRegistryPath(declarationRegistryOwner(node)) !== undefined
        && binding.runtime.declarationVisibleAt(node, consumer);
}
function fixtureCompatible(compiled, incoming) {
    const chain = fixtureRegistries.get(compiled);
    if (!fixtureMatches(chain, incoming) || compiled.declarationScope.document !== incoming.ownerDocument) return false;
    // A connected owner moved elsewhere cannot authorize a new registration.
    for (const owner of styleOwnership(compiled).owners) {
        const el = owner.element.deref();
        if (el?.isConnected && fixtureActive(owner.scope)
            && !fixtureValid(fixtureBindings.get(el), el, el)) return false;
    }
    return true;
}
function fixtureVisible(compiled, consumer) {
    const chain = fixtureRegistries.get(compiled);
    if (!chain || !fixtureActive(compiled.declarationScope) || compiled.declarationScope.document !== consumer.ownerDocument)
        return false;
    // Preserve the page gap. Named declarations require a connected owner.
    if (!chain.length) {
        const original = compiled.declarationElement;
        return fixtureMatches(chain, original) && original.ownerDocument === consumer.ownerDocument
            && fixtureBindings.get(original)?.receipt === original.getAttribute(SSR_REGISTRY_ATTR);
    }
    for (const owner of styleOwnership(compiled).owners) {
        const el = owner.element.deref();
        if (el?.isConnected && fixtureValid(fixtureBindings.get(el), el, consumer)) return true;
    }
    return false;
}
`;

function patchLoader(source) {
    const replace = (before, after) => { source = edit(source, before, after); };
    replace('domDeclarationScopes = new WeakMap();', `domDeclarationScopes = new WeakMap();
        fixturePending = new WeakMap();`);
    replace('child = createCemDeclarationScope({ document, parent: scope });', 'child = fixtureChild(scope, ancestor);');
    replace('this.domDeclarationOwners.set(declarationElement, owner);', `
        this.domDeclarationOwners.set(declarationElement, owner);
        this.fixturePending.set(declarationElement, { runtime: this, scope, receipt, chain: fixtureLineage(declarationElement) });`);
    replace('styleOwnership(owner.compiled).add(declarationElement, owner.scope);', `
        if (!fixtureValid(fixtureBindings.get(declarationElement), declarationElement, declarationElement)) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.registry_unavailable',
                'Invalid declaration reconnect', owner.compiled.producedTag)]);
            return false;
        }
        styleOwnership(owner.compiled).add(declarationElement, owner.scope);`);
    replace(`if (this.domDeclarationOwners.get(declarationElement)
            && !this.declarationVisibleAt(declarationElement, declarationElement))`, `
        const incoming = this.fixturePending.get(declarationElement);
        if (incoming?.scope !== declarationScope || !fixtureValid(incoming, declarationElement, declarationElement))`);
    replace(`if (existing && this.domDeclarationOwners.get(existing.declarationElement)
            !== this.domDeclarationOwners.get(declarationElement))`, 'if (existing && !fixtureCompatible(existing, declarationElement))');
    replace('assertCemDeclarationScopeActive(effectiveDeclaration.declarationScope);', `
        assertCemDeclarationScopeActive(effectiveDeclaration.declarationScope);
        if (effectiveDeclaration !== compiled && !fixtureCompatible(effectiveDeclaration, declarationElement)) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.browser_tag_collision',
                'A produced tag cannot be registered by two DOM registry owners', tag)]);
            return;
        }`);
    replace('documentDeclarations.set(tag, effectiveDeclaration);', `
        if (effectiveDeclaration === compiled) fixtureRegistries.set(compiled, incoming.chain);
        fixtureBindings.set(declarationElement, incoming);
        documentDeclarations.set(tag, effectiveDeclaration);`);
    replace('this.declarationOwners.delete(declarationElement);', `
        fixtureBindings.delete(declarationElement);
        fixtureRegistries.delete(compiled);
        this.declarationOwners.delete(declarationElement);`);
    replace('declarationStyleOwners.set(compiled, ownership);', `
        ownership.fixtureValid = node => fixtureValid(fixtureBindings.get(node), node, node);
        declarationStyleOwners.set(compiled, ownership);`);
    replace('this.declarationVisibleAt(declaration.declarationElement, instance)', 'fixtureVisible(declaration, instance)');
    replace('this.declarationVisibleAt(target.declarationElement, instance)', 'fixtureVisible(target, instance)');
    return helpers + source;
}

export function fixtureResponses(loader, styles) {
    return {
        'cem-elements.js': patchLoader(loader),
        'declaration-style-ownership.js': edit(styles, 'if (connected && processingActive && active(owner.scope))',
            'if (connected && processingActive && active(owner.scope) && (!this.fixtureValid || this.fixtureValid(element)))'),
    };
}
