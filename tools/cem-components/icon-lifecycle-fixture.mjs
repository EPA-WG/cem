// Browser response override only. Keep the authority fixture executable as a control.
import { guardedResponses } from './icon-source-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';

// Embedded inside the acquisition closure of the earlier fixture.
function lifecycle() {
    const readers = new WeakMap();
    const children = new WeakMap();
    function watch(node) {
        const controller = new AbortController();
        const connected = node.isConnected;
        function check(records) {
            if ((connected && !node.isConnected) || records.some(record => record.type === 'attributes'
                || [...record.removedNodes].some(removed => removed.contains(node)))) {
                controller.abort(Error('cancelled declaration'));
            }
        }
        const observer = new MutationObserver(check);
        if (connected) observer.observe(node.ownerDocument, { subtree: true, childList: true });
        observer.observe(node, { attributeFilter: ['tag', 'src', 'scope', 'version'] });
        return {
            signal: controller.signal,
            current() {
                check(observer.takeRecords());
                controller.signal.throwIfAborted();
            },
            stop() { observer.disconnect(); },
        };
    }
    function current(node) { requests.get(node).generation.current(); }
    async function wait(claim, pending) {
        const { signal } = claim.generation;
        let cancel;
        const abort = new Promise((_, reject) => {
            cancel = () => reject(signal.reason);
            signal.addEventListener('abort', cancel);
            if (signal.aborted) cancel();
        });
        try {
            const value = await Promise.race([pending, abort]);
            claim.generation.current();
            return value;
        } finally { signal.removeEventListener('abort', cancel); }
    }
    async function read(runtime, node, path) {
        const claim = requests.get(node);
        claim.generation.current();
        const pending = runtime.loadSrcDocumentParsed(node, path);
        readers.set(pending, (readers.get(pending) ?? 0) + 1);
        try {
            return await wait(claim, pending);
        } finally {
            const count = readers.get(pending) - 1;
            readers.set(pending, count);
            // Detach the last cancelled reader. A replacement can start now,
            // even if the transport ignores cancellation and returns later.
            if (!count && claim.generation.signal.aborted) {
                for (const [key, value] of runtime.srcDocuments) {
                    if (value === pending) runtime.srcDocuments.delete(key);
                }
            }
        }
    }
    function turn(node) {
        const claim = requests.get(node);
        return wait(claim, claim.previous);
    }
    // Each request waits for its child or its predecessor for the same tag.
    // Following both sorts of edge detects concurrent roots as well as recursion.
    function cyclic(claim) {
        const seen = new Set();
        while (claim) {
            if (seen.has(claim)) return true;
            seen.add(claim);
            claim = claim.child ?? claim.queue[claim.queue.indexOf(claim) - 1];
        }
        return false;
    }
    async function reserve(runtime, scope, node, tag, run) {
        if (scope.parent || node.closest('[data-cem-registry]')) throw Error('fixture requires a page root');
        let queues = jobs.get(scope);
        if (!queues) jobs.set(scope, queues = new Map());
        let queue = queues.get(tag);
        if (!queue) queues.set(tag, queue = []);
        const descriptor = requests.get(node);
        const claim = descriptor?.kind === 'automatic' ? descriptor : { kind: 'explicit' };
        requests.set(node, claim);
        const parent = claim.parent;
        claim.generation = parent?.generation ?? watch(node);
        claim.depth = parent ? parent.depth + 1 : 0;
        if (parent) parent.child = claim;
        claim.queue = queue;
        claim.previous = new Promise(done => { claim.release = done; });
        queue.push(claim);
        if (queue.length === 1) claim.release();
        trace.push({ phase: 'reserve', tag, kind: claim.kind, queued: queue.length > 1 });
        try {
            if (cyclic(claim)) throw Error('fixture.dependency_cycle');
            if (claim.depth > 2) throw Error('fixture.dependency_depth');
            if (!parent) claim.lease = applicationNetworkLease(node);
            claim.lease?.current();
            await run();
        } catch (error) {
            const reason = claim.generation.signal.aborted ? 'cancelled'
                : error.name === 'NotAllowedError' || claim.lease?.signal.aborted ? 'authority'
                : error.message.startsWith('invalid source') ? 'target'
                : error.message.startsWith('incompatible') ? 'source'
                : error.message.match(/fixture\.dependency_(cycle|depth)\b/)?.[1];
            if (!reason && !error.message.startsWith('unavailable ')) throw error;
            const code = 'fixture.dependency_' + (reason ?? 'unavailable');
            trace.push({ phase: 'refuse', tag, code, reason: error.message });
            runtime.recordDiagnostics(node, [declarationDiagnostic(code, error.message, tag)]);
        } finally {
            if (parent) delete parent.child;
            else {
                claim.generation.stop();
                if (!claim.provider) runtime.registeredDeclarationElements.delete(node);
            }
            queue.splice(queue.indexOf(claim), 1);
            if (queue.length) queue[0].release();
            else queues.delete(tag);
        }
    }
    // Retain the verified relationship on a successfully defined child.
    // Publish placement interests only when an explicit root succeeds.
    function commit(compiled) {
        const child = children.get(compiled);
        if (!child || targets.has(compiled)) return;
        commit(child);
        attach(compiled, child);
    }
    return { reserve, read, turn, current, children, commit };
}

export function lifecycleResponses(loader, styles) {
    const responses = guardedResponses(loader, styles);
    let js = responses['cem-elements.js'];
    function replace(before, after) { js = edit(js, before, after); }
    const start = js.indexOf('    async function reserve(runtime, scope, node, tag, run) {');
    const end = js.indexOf('    function selected(', start);
    if (start < 0 || end < start) throw Error('missing authority fixture');
    replace(js.slice(start, end), `    const life = (${lifecycle.toString()})();\n    const reserve = life.reserve;\n`);
    replace('return { migrate, reserve, selected,', 'return { life, migrate, reserve, selected,');
    replace("const request = { kind: 'automatic', lease, verify };",
        "const request = { kind: 'automatic', lease, verify, parent: requests.get(compiled.declarationElement) };");
    replace('loaded = await this.loadSrcDocumentParsed(declarationElement, reference.path);',
        'loaded = await acquisition.life.read(this, declarationElement, reference.path);');
    replace('// A failed acquisition is settled,', 'acquisition.life.current(declarationElement);\n            // A failed acquisition is settled,');
    replace('await acquisition.requests.get(declarationElement).previous;', 'await acquisition.life.turn(declarationElement);');
    replace('await runtime.whenDeclarationSettled(descriptor);',
        'await runtime.whenDeclarationSettled(descriptor);\n        life.current(compiled.declarationElement);');
    replace('        claim.lease?.current();\n        proof?.current();',
        '        acquisition.life.current(declarationElement);\n        claim.lease?.current();\n        proof?.current();');
    replace('} else attach(compiled, request.provider);', '} else life.children.set(compiled, request.provider);');
    replace('targets.get(verify) !== request.provider', 'life.children.get(verify) !== request.provider');
    replace('acquisition.refresh(effectiveDeclaration);',
        'if (!automatic) acquisition.life.commit(effectiveDeclaration);\n        acquisition.refresh(effectiveDeclaration);');
    responses['cem-elements.js'] = js;
    return responses;
}
