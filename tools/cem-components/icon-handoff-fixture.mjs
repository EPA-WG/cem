// Extend the pending-read experiment only in Playwright's module responses.
import { lifecycleResponses } from './icon-lifecycle-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';

// Embedded in the acquisition closure. Keep accepted relationships separate
// from active interests. An independent explicit owner can outlive all borrowers.
function handoffFixture() {
    const proofs = new WeakMap();
    function eligible(node) {
        const proof = proofs.get(node);
        if (!proof || node.getAttribute('src') !== proof.src || node.getAttribute('tag') !== proof.tag) return false;
        try {
            if (!proof.lease) return applicationResources(node) === null;
            proof.lease.current();
            return true;
        } catch { return false; }
    }
    function remember(compiled, node, lease) {
        const owner = styleOwnership(compiled);
        proofs.set(node, { lease, src: node.getAttribute('src'), tag: node.getAttribute('tag') });
        owner.fixtureEligible = eligible;
        if (lease) {
            const ref = new WeakRef(owner);
            lease.signal.addEventListener('abort', () => ref.deref()?.reconcile(), { once: true });
        }
    }
    function managed(owner, anchor) {
        return [...(owner.styles ?? []), ...[...owner.derived.values()].map(set => set.style)]
            .filter(style => style.parentElement === anchor);
    }
    function reconcile(parent, child, anchor) {
        const provider = styleOwnership(child);
        if (anchor) {
            life.commit(parent);
        } else if (targets.has(parent)) {
            if (!provider.fixtureParents.delete(parent)) throw Error('missing interest');
            targets.delete(parent);
            trace.push({ phase: 'release', tag: child.producedTag, from: parent.producedTag,
                count: provider.fixtureParents.size });
        }
        provider.reconcile();
        // The observer may have visited the icon before the button. When the
        // two share a declaration, retain their first-use order on remount.
        if (anchor && parent.producedTag === 'cem-icon-button') {
            const last = managed(styleOwnership(parent), anchor).at(-1);
            const children = managed(provider, anchor);
            if (last && children.some(style => style.compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING)) {
                last.after(...children);
            }
        }
    }
    function connect(compiled) {
        const owner = styleOwnership(compiled);
        const child = life.children.get(compiled);
        if (child && !owner.fixtureAfter) {
            connect(child);
            owner.fixtureAfter = element => reconcile(compiled, child, element);
        }
        owner.reconcile();
    }
    return { remember, eligible, connect };
}

export function handoffResponses(loader, styles) {
    const modules = lifecycleResponses(loader, styles);
    let js = modules['cem-elements.js'];
    function replace(before, after) { js = edit(js, before, after); }
    replace('const reserve = life.reserve;', `const reserve = life.reserve;
    const handoff = (${handoffFixture.toString()})();`);
    replace('return { life, migrate, reserve,', 'return { life, handoff, migrate, reserve,');
    const add = 'else styleOwnership(effectiveDeclaration).add(declarationElement, declarationScope, this.connectedDeclarations.has(declarationElement), incoming);';
    replace(add, `else {
            acquisition.handoff.remember(effectiveDeclaration, declarationElement, claim.lease);
            ${add.slice(5)}
        }`);
    const reconnect = 'styleOwnership(owner.compiled).add(declarationElement, owner.scope, declarationElement.isConnected, registry);';
    replace(reconnect, `if (!acquisition.handoff.eligible(declarationElement)) {
                        this.recordDiagnostics(declarationElement, [declarationDiagnostic('fixture.dependency_authority', 'Invalid retained request', owner.compiled.producedTag)]);
                        return false;
                    }
                    ${reconnect}`);
    replace('if (!automatic) acquisition.life.commit(effectiveDeclaration);',
        'if (!automatic) acquisition.handoff.connect(effectiveDeclaration);');

    // The initiating page registration owns the generation, including reads
    // made by detached descriptors. Reuse the loader's captured registry.
    replace('parent?.generation ?? watch(node)', 'parent?.generation ?? watch(node, runtime.declarationRegistries.get(node))');
    replace('function watch(node) {', 'function watch(node, binding) {');
    replace('if ((connected && !node.isConnected)', 'if (!registryCurrent(binding, node) || (connected && !node.isConnected)');
    replace("records.some(record => record.type === 'attributes'", "records.some(record => (record.type === 'attributes' && record.target === node)");
    replace('if (connected) observer.observe(node.ownerDocument, { subtree: true, childList: true });',
        `const stop = onCemDeclarationScopeDispose(binding.scope, () => controller.abort(Error('disposed scope')));
        if (connected) observer.observe(node.ownerDocument, { subtree: true, childList: true, attributeFilter: ['data-cem-registry'] });`);
    replace("['tag', 'src', 'scope', 'version']", "['tag', 'src', 'scope', 'version', 'data-cem-ssr-registry']");
    replace('stop() { observer.disconnect(); }', 'stop() { observer.disconnect(); stop(); }');
    modules['cem-elements.js'] = js;
    let ownership = modules['declaration-style-ownership.js'];
    ownership = edit(ownership, 'if (connected && processingActive',
        'if (connected && processingActive && (!this.fixtureEligible || this.fixtureEligible(element))');
    ownership = edit(ownership, '            placeManagedStylesheets(element, ordered, false);\n        }',
        '            placeManagedStylesheets(element, ordered, false);\n        }\n        this.fixtureAfter?.(element);');
    modules['declaration-style-ownership.js'] = ownership;
    return modules;
}
