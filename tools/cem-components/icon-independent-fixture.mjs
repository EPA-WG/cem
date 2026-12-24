// Standalone page-root experiment. Only the Playwright responses change.
// Reuse the existing authority, deduplication and placement checks.
import { handoffResponses } from './icon-handoff-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';

// Only default-row, visible-text samples participate. Keep one text slot
// under the native control. The icon never takes ownership of that text.
// Reuse the canonical row gap while the icon renders independently.
function fallback(source) {
    return source.replace(/<template id="cem-icon-button" type="text\/cem-ml" requires="[^"]+">[\s\S]*?<\/template>/g, template => {
        let changed = 0;
        const text = template
            .replace('{cem:variable @name=imageValue', '{attribute @name=label}{cem:variable @name=imageValue')
            .replace('gap: var(--cem-dim-x-small);', 'gap: calc(var(--cem-icon-size) / 4);')
            .replace(/\{cem-icon @size=[\s\S]*?\{slot\}\}/g, expression => {
                changed++;
                const glyph = expression.replace(' @label={datadom.attributes.label}', '').replace('{slot}', '');
                return '{cem:if @test="datadom.slices.fixtureIconReady" |' + glyph + '}{slot | {$label}}';
            });
        if (changed !== 2) throw Error('unexpected button template');
        return text;
    });
}

export function independentResponses(loader, styles, transform) {
    const modules = handoffResponses(loader, styles);
    let js = modules['cem-elements.js'];
    function replace(before, after) { js = edit(js, before, after); }
    const source = `(${fallback.toString()})(acquisition.migrate(sourceText))`;
    replace('acquisition.migrate(sourceText)', transform ? `(${transform.toString()})(${source})` : source);
    replace("if (decision.action === 'define-browser-tag' && compiled.fixtureEdge) {",
        `const independent = !automatic && tag === 'cem-icon-button' && compiled.fixtureEdge
            && decision.action === 'define-browser-tag';
        if (decision.action === 'define-browser-tag' && compiled.fixtureEdge && !independent) {`);
    replace('claim.provider = effectiveDeclaration;', `claim.provider = effectiveDeclaration;
        if (independent) claim.optional = effectiveDeclaration;`);
    // Keep registration settlement inclusive. Native definition and the
    // first host render can proceed without awaiting the optional child.
    const end = '        });\n    }\n    /** Resolve a same-document `src="#id"`';
    replace(end, `        });
        const request = acquisition.requests.get(declarationElement);
        if (request.optional) {
            const compiled = request.optional;
            await acquisition.acquire(this, compiled, request.lease);
            acquisition.life.current(declarationElement);
            request.lease?.current();
            if (!registryCurrent(compiled.registry, declarationElement)
                || !acquisition.handoff.eligible(declarationElement)) throw Error('stale requester');
            acquisition.handoff.connect(compiled);
            window.registryTrace.push({ phase: 'enhance', tag });
            for (const instance of ownerDocument.getElementsByTagName(tag)) {
                if (this.declarationForInstance(instance) === compiled) this.renderInstance(instance, compiled);
            }
        }
    }
    /** Resolve a same-document \`src="#id"\``);
    // Derive eligibility for each render. No authored attribute can grant
    // access to a previously defined icon, even after a failed read.
    const snapshot = 'const snapshot = this.createSnapshot(instance, compiled, island);';
    replace(snapshot, snapshot + `
        if (compiled.producedTag === 'cem-icon-button') {
            snapshot.slices.fixtureIconReady = false;
            const node = compiled.declarationElement;
            if (acquisition.life.children.has(compiled)
                && acquisition.handoff.eligible(node) && node.isConnected
                && registryCurrent(compiled.registry, node, instance)
                && applicationResources(node) === applicationResources(instance))
                snapshot.slices.fixtureIconReady = true;
        }`);
    modules['cem-elements.js'] = js;
    return modules;
}
