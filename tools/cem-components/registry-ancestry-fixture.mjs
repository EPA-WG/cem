// Layer the SSR experiment on the frozen loader candidate. Only served JS
// responses change. The package and the original experiment remain replayable.
import { edit, fixtureResponses } from './registry-loader-fixture.mjs';

export function ancestryResponses(loader, styles, mode) {
    const responses = fixtureResponses(loader, styles);
    let source = responses['cem-elements.js'];
    const replace = (before, after) => { source = edit(source, before, after); };

    const capture = 'const ownerDocument = declarationElement.ownerDocument;';
    replace(capture, capture + `
        const pending = this.fixturePending.get(declarationElement);`);

    // Reuse the registration-time chain, including object identity. A new
    // ancestor with the same name cannot authorize the pending request.
    const consumers = 'const consumers = [...document.getElementsByTagName(tag)].filter(host => this.matchesSsrDeclarationRegistry(declarationElement, host)';
    replace(consumers, `const requireCurrentRegistry = consumer => {
                    if (!pending || pending.scope !== declarationScope
                        || this.fixturePending.get(declarationElement) !== pending
                        || !declarationElement.isConnected
                        || declarationElement.getAttribute(SSR_DECLARATION_RECEIPT) !== raw
                        || !fixtureValid(pending, declarationElement, consumer)) {
                        throw new Error('cem.ssr.resume_stale_declaration');
                    }
                };
                requireCurrentRegistry(declarationElement);
                ${consumers}`);

    const verify = 'const source = await this.renderSupport(declarationScope).verifyCanonicalSsrSource(raw, bytes, tag, declarationVersion, scope);';
    replace(verify, `requireCurrentRegistry(authorizedConsumer);
                ${verify}
                requireCurrentRegistry(authorizedConsumer);`);

    // A normal return can also mean refusal. Keep the original late-write
    // experiment reproducible as a separate negative control.
    const write = 'this.verifiedSsrDeclarations.set(declarationElement, { receipt: raw, source, src, base, scope });';
    replace(write, '');
    const registerEnd = `contentType: receipt.contentType,
                });`;
    if (mode === '--ssr-late') {
        replace(registerEnd, `${registerEnd}
                if (fixtureBindings.get(declarationElement) === pending
                    && this.declarationOwners.get(declarationElement)?.scope === declarationScope) {
                    requireCurrentRegistry(authorizedConsumer);
                    ${write}
                }`);
    } else {
        // Pass the proof only to this attempt. Compare publishing immediately
        // after successful definition with a provisional write and rollback.
        const signature = 'async registerResolvedDeclaration(declarationElement, tag, declarationVersion, template, shapeDiagnostics, declarationScope, source, pinnedDeclaration)';
        replace(signature, signature.slice(0, -1) + ', fixtureProof)');
        replace(registerEnd, `contentType: receipt.contentType,
                }, undefined, {
                    record: { receipt: raw, source, src, base, scope },
                    current: () => requireCurrentRegistry(authorizedConsumer),
                });`);
        const validate = "if (decision.action === 'define-browser-tag' && !this.validateGeneratedDeclarationIds(compiled))";
        replace(validate, `fixtureProof?.current();
        ${validate}`);
        if (mode === '--ssr-commit') {
            const accepted = 'this.installDeclarationStylesheets(effectiveDeclaration);';
            replace(accepted, `if (fixtureProof) {
            fixtureProof.current();
            this.verifiedSsrDeclarations.set(declarationElement, fixtureProof.record);
        }
        ${accepted}`);
        } else {
            const bind = 'this.declarationOwners.set(declarationElement, { compiled: effectiveDeclaration, scope: declarationScope });';
            replace(bind, `${bind}
        if (fixtureProof) this.verifiedSsrDeclarations.set(declarationElement, fixtureProof.record);`);
            const rollback = 'fixtureBindings.delete(declarationElement);';
            replace(rollback, `if (fixtureProof && this.verifiedSsrDeclarations.get(declarationElement) === fixtureProof.record)
                this.verifiedSsrDeclarations.delete(declarationElement);
            ${rollback}`);
        }
    }
    responses['cem-elements.js'] = source;
    return responses;
}
