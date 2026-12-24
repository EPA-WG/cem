// Audit each capture independently. A longer follow-up must never replace
// an earlier timeout, unexpected Tab destination or rejected declaration.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [directory, ...only] = process.argv.slice(2);
const read = async name => JSON.parse(await readFile(join(directory, name + '.json'), 'utf8'));
const { pages, extraHtml } = await read('inventory');
const shared = Object.values(pages).filter(page => page.gallery);
const declares = (page, tag) => page.tags.some(d => d.tag === tag);
const inventory = {
    authored: Object.keys(pages).length, shared: shared.length, exportedHeaders: shared.filter(p => p.exported).length,
    explicitIcon: shared.filter(p => declares(p, 'cem-icon')).length,
    explicitButton: shared.filter(p => declares(p, 'cem-icon-button')).length,
    extraHtml,
};
const cases = only.length ? only : ['individual', 'bundle', 'individual-siblings', 'bundle-siblings',
    'index.html', 'cem-slider-gallery.html', 'cem-icon-gallery.html', 'cem-icon-button-gallery.html', 'cem-bundle.html'];
const findings = [];
const results = [];

function ownership(row, tag, key) {
    const nodes = row.declarations.filter(d => d.tag === tag);
    const accepted = nodes.filter(d => !d.diagnostics.length);
    assert.equal(accepted.length, 1, key + ' ' + tag);
    for (const node of nodes) {
        if (node.diagnostics.length) {
            assert.deepEqual(node.diagnostics, [['error', 'cem-element.registry_same_scope_duplicate']], key);
        }
    }
    const [node] = accepted;
    const owner = node.src.startsWith('@epa-wg/') ? 'page' : node.owner;
    const rejected = nodes.length - 1;
    if (rejected) findings.push({ key, tag, rejected });
    return { owner, rejected };
}

function checkFocus(row, key) {
    const expected = row.name.endsWith('.html') || row.name.endsWith('-siblings') ? ['⌂', '◐', '⌂'] : ['◐'];
    assert.equal(row.focus.length, expected.length, key);
    for (const [i, el] of row.focus.entries()) {
        const link = expected[i] === '⌂';
        if (el.target !== (link ? 'link' : 'button') || el.glyph !== expected[i]) {
            findings.push({ key, step: i + 1, expected: expected[i], observed: el.element ?? el.target });
            continue;
        }
        assert.ok(el.hit && el.focusVisible, key);
        assert.equal(el.density, 'super-compact', key);
        assert.equal(el.minHeight, '0px', key);
        assert.equal(el.zone, '0px', key);
        assert.equal(el.height, link ? 19 : 16, key);
        assert.ok(Math.abs(el.width - (link ? 104.12 : 13.97)) < 0.1, key);
    }
}

for (const name of cases) {
    for (const engine of ['chromium', 'firefox']) {
        for (const delivery of ['source', 'packed']) {
            const key = [engine, delivery, name].join('-');
            const row = await read(key);
            assert.deepEqual([row.engine, row.delivery, row.name], [engine, delivery, name]);
            if (row.errors.length) {
                findings.push({ key, errors: row.errors });
                continue;
            }
            const base = delivery === 'packed' ? '/node_modules/@epa-wg/cem-components/' : '/packages/cem-components/';
            const iconUrl = base + 'src/components/cem-icon/cem-icon.xhtml';
            const iconRequests = row.requests.filter(url => url === iconUrl).length;
            const icon = ownership(row, 'cem-icon', key);
            const button = ownership(row, 'cem-icon-button', key);
            if (!name.endsWith('.html')) {
                const entry = name.startsWith('bundle') ? 'dist/components.xhtml' :
                    'src/components/cem-icon-button/cem-icon-button.xhtml';
                assert.deepEqual(row.requests, [base + entry, iconUrl], key);
                assert.equal(icon.owner, 'cem-icon-button', key);
                assert.equal(button.owner, 'page', key);
                assert.equal(icon.rejected, name.endsWith('-siblings') ? 1 : 0, key);
                assert.equal(button.rejected, 0, key);
            }
            checkFocus(row, key);
            if (row.atTimeout) findings.push({ key, lateGlyph: row.observedAfterMs });
            results.push({ key, icon, button, iconRequests });
        }
    }
}
console.log(JSON.stringify({ inventory, completed: results.length, results, findings }, null, 2));
if (findings.length) process.exitCode = 1;
