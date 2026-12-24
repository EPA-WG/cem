// Observation points only in the response supplied to this Playwright page.
// Keep the runtime's fetch, compiler, scheduling, DOM and focus paths intact.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export function declareOuterIcon(html) {
    const anchor = '{cem-element @tag=cem-icon-button ';
    assert.equal(html.split(anchor).length, 2);
    assert.ok(!html.includes('{cem-element @tag=cem-icon '));
    return html.replace(anchor,
        '{cem-element @tag=cem-icon @src="@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml#cem-icon"}\n' + anchor);
}

// Vary only the five sets of four example sliders. Preserve the gallery
// wrappers, declarations, forms, links and even the response byte count.
export function reduceSliderMatrix(html) {
    const marker = '<section aria-label="Theme variation matrix">';
    const [prefix, rest, extra] = html.split(marker);
    assert.ok(rest && extra === undefined);
    const end = rest.indexOf('</section>');
    assert.ok(end > 0);
    const matrix = rest.slice(0, end);
    const themes = matrix.split('data-gallery-theme=').slice(1);
    assert.equal(themes.length, 5);
    for (const theme of themes) assert.equal(theme.match(/<cem-slider\b/g)?.length, 4);
    const reduced = matrix.replace(/<cem-slider\b[^>]*>(?:<input\b[^>]*>)+<\/cem-slider>/g,
        slider => ' '.repeat(Buffer.byteLength(slider)));
    assert.ok(!reduced.includes('<cem-slider'));
    return prefix + marker + reduced + rest.slice(end);
}

export function observeStartup() {
    const events = [];
    const ids = new WeakMap();
    let next = 0;
    window.startupTiming = { origin: performance.timeOrigin, events };
    window.observeStartup = (phase, node, details) => {
        if (!ids.has(node)) ids.set(node, ++next);
        events.push({ at: performance.now(), phase, id: ids.get(node),
            tag: node.getAttribute('tag') || node.localName, part: node.getAttribute('part'),
            parent: node.parentElement?.localName, ...details });
    };
    window.observeSchedule = ({ kind, jobId, workerSlot, operation, sequence }) =>
        events.push({ at: performance.now(), phase: 'schedule', kind, jobId, workerSlot, operation, sequence });
}

export async function startupProbes(responses, compareIcon = false) {
    let path = '/packages/cem-elements/dist/lib/cem-elements.js';
    assert.ok(!responses.has(path));
    let body = await readFile(new URL('../..' + path, import.meta.url), 'utf8');
    function replace(anchor, replacement) {
        assert.equal(body.split(anchor).length, 2, anchor);
        body = body.replace(anchor, () => replacement);
    }
    function after(anchor, phase, node = 'instance', details = '{}') {
        replace(anchor, anchor + `\nwindow.observeStartup('${phase}', ${node}, ${details});`);
    }
    replace('onTrace: this.onProcessingTrace,', 'onTrace: this.onProcessingTrace ?? window.observeSchedule,');
    after('const cached = !lease && this.srcDocuments.get(key);', 'lookup', 'declarationElement',
        '{ key, cached: !!cached, leased: !!lease }');
    after('for (const candidate of requestPaths) {', 'load', 'declarationElement', '{ candidate }');
    after('loaded = await this.loadSrcDocumentParsed(declarationElement, reference.path);', 'parsed', 'declarationElement');
    after('let effectiveDeclaration = compiled;', 'registration', 'declarationElement', '{ action: decision.action }');
    if (compareIcon) {
        after('registry.define(compiled.producedTag, ProducedCemElement);', 'defined', 'declarationElement');
        const anchor = 'recordDiagnostics(target, diagnostics) {';
        replace(anchor, anchor + `
            if (diagnostics.length && target?.getAttribute && [target.localName, target.getAttribute('tag')].includes('cem-icon'))
                window.observeStartup('icon-diagnostics', target, { diagnostics: diagnostics.map(d => [d.severity, d.code]) });`);
    }
    after('const connectProducedInstance = (host) => {', 'connect', 'host');
    after('renderInstance(instance, compiled, formRefreshPass = 0, captureOnly = false) {', 'render');
    after('async ensureRetainedStylesheets(instance, compiled) {', 'styles');
    after('const result = await connection.whenReady();', 'styles-ready', 'instance',
        '{ installed: result.installed, status: result.status }');
    after('async renderViaProcessingHost(instance, compiled, snapshot, token) {', 'processing');
    after('let pending = entries.get(key);', 'artifact', 'instance', '{ cached: !!pending }');
    after('const compile = await this.ensureProcessingArtifact(instance, compiled, Object.keys(data), authority);', 'compiled');
    after('async submitProcessingRender(instance, host, token, input, current) {', 'submit');
    after('const job = host.renderDiff({ ...input, ...(references ? { elementReferenceInputs: references } : {}) }, current);',
        'render-job', 'instance', '{ jobId: job.jobId }');
    after('async commitProcessingFrames(instance, compiled, island, frames, resourceControls, revision, token, uses = [], hostPublication, current) {', 'commit');
    after('const result = hostPublication ? hostPublication.publish(() => patch.commit(revision), result => result.status === \'applied\') : patch.commit(revision);', 'patched');
    responses.set(path, { contentType: 'text/javascript', body });

    path = '/packages/cem-elements/dist/lib/internal/runtime-support/processing-host-runtime.js';
    assert.ok(!responses.has(path));
    body = await readFile(new URL('../..' + path, import.meta.url), 'utf8');
    after("const job = this.submit('stylesheet', input, false, preflight, current);",
        'preflight', 'document.documentElement', '{ jobId: job.jobId, compileId: preflight?.jobId }');
    responses.set(path, { contentType: 'text/javascript', body });

    path = '/packages/cem-elements/dist/lib/internal/runtime-support/stylesheet-installation.js';
    assert.ok(!responses.has(path));
    body = await readFile(new URL('../..' + path, import.meta.url), 'utf8');
    replace('jobs.add(job.jobId);', `jobs.add(job.jobId);
        if (options.applicationConsumer) window.observeStartup('style-job', options.applicationConsumer,
            { jobId: job.jobId, action: input.action });`);
    replace('const result = job.result.then(result => {', `const result = job.result.then(result => {
            if (options.applicationConsumer) window.observeStartup('style-result', options.applicationConsumer,
                { jobId: job.jobId, status: result.status });`);
    responses.set(path, { contentType: 'text/javascript', body });
}
