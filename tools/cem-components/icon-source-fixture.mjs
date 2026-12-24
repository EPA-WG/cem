// Extend only the Playwright response. Retain the previous acquisition fixture
// as an executable control, including its original detached-request behavior.
import { acquisitionResponses } from './icon-acquisition-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';

export function guardedResponses(loader, styles) {
    const responses = acquisitionResponses(loader, styles);
    let js = responses['cem-elements.js'];
    function replace(before, after) { js = edit(js, before, after); }

    // Capture once on the initiating connected declaration. A detached
    // descriptor cannot identify its initiating application on its own.
    replace('acquisition.reserve(declarationScope, declarationElement, tag,',
        'acquisition.reserve(this, declarationScope, declarationElement, tag,');
    replace('async function reserve(scope, node, tag, run)', 'async function reserve(runtime, scope, node, tag, run)');
    replace(`            await run();
        } finally {
            if (queue.get(tag) === pending)`, `            if (claim.kind === 'explicit') claim.lease = applicationNetworkLease(node);
            claim.lease?.current();
            await run();
        } catch (error) {
            const reason = error.name === 'NotAllowedError' || claim.lease?.signal.aborted
                ? 'authority' : error.message.startsWith('invalid source') ? 'target'
                : error.message.startsWith('incompatible') ? 'source' : null;
            if (!reason && !error.message.startsWith('unavailable ')) throw error;
            const code = 'fixture.dependency_' + (reason ?? 'unavailable');
            trace.push({ phase: 'refuse', tag, code, reason: error.message });
            runtime.recordDiagnostics(node, [declarationDiagnostic(code, error.message, tag)]);
        } finally {
            if (queue.get(tag) === pending)`);

    // The ordinary application transport checks each actual URL and does
    // not consult the page source cache. Do not substitute a new grant.
    replace('const lease = applicationNetworkLease(declarationElement);',
        'const lease = acquisition.requests.get(declarationElement).lease;');
    replace('async function acquire(runtime, compiled)', 'async function acquire(runtime, compiled, lease, verify)');
    replace("const request = { kind: 'automatic' };", "const request = { kind: 'automatic', lease, verify };");
    replace('        attach(compiled, request.provider);', `        lease?.current();
        if (verify) {
            if (targets.get(verify) !== request.provider) throw Error('incompatible retained edge ' + tag);
            trace.push({ phase: 'verified', from: compiled.producedTag, tag });
        } else attach(compiled, request.provider);`);

    // Reject a tag-shaped wrapper and a non-CEM-ML template before registration.
    replace("|| target.parentElement.getAttribute('tag') !== tag)", `|| target.getAttribute('type') !== 'text/cem-ml'
            || target.parentElement.localName !== 'cem-element'
            || target.parentElement.getAttribute('tag') !== tag)`);
    replace('claim.edge = ref === null', 'claim.lease?.current();\n        claim.edge = ref === null');
    replace('const automatic = claim.kind', 'claim.lease?.current();\n        const automatic = claim.kind');
    replace('if (automatic && provider) {', `if (claim.verify && !provider) throw Error('incompatible missing provider ' + tag);
        if (automatic && provider) {`);
    // A preexisting provider can have a dependency of its own. Verify the
    // requesting application's entire path without adding a second handle.
    replace('            claim.provider = provider;', `            if (claim.lease && compiled.fixtureEdge)
                await acquisition.acquire(this, compiled, claim.lease, provider);
            claim.lease?.current();
            claim.provider = provider;`);
    replace("if (decision.action === 'define-browser-tag' && compiled.fixtureEdge) {", `if (decision.action !== 'define-browser-tag' && claim.lease && compiled.fixtureEdge)
            await acquisition.acquire(this, compiled, claim.lease, effectiveDeclaration);
        if (decision.action === 'define-browser-tag' && compiled.fixtureEdge) {`);
    replace('await acquisition.acquire(this, compiled);', 'await acquisition.acquire(this, compiled, claim.lease);');
    replace('proof?.current();', 'claim.lease?.current();\n        proof?.current();');
    responses['cem-elements.js'] = js;
    return responses;
}
