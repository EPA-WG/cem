// Audit one complete diagnostic without substituting a successful repeat.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const load = async file => JSON.parse(await readFile(resolve(process.argv[2], file + '.json'), 'utf8'));
const [{ mode, original, enlarged, restored }] = await load('calibration');
const plain = await load('unstyled');
const textOnly = mode === 'firefox-text';
assert.ok(['firefox-text', 'firefox-page', 'chromium-page'].includes(mode));
assert.equal(plain.length, 8);
assert.equal(original.font, restored.font);
assert.equal(original.dpr, restored.dpr);
assert.equal(enlarged.dpr, original.dpr * (textOnly ? 1 : 2));
assert.equal(enlarged.font, original.font * (textOnly ? 2 : 1));
const summary = { mode, version: plain[0].version, measurements: 0, resets: 0, samples: [] };
if (mode === 'chromium-page') {
    const rules = (await load('button-rules')).filter(rule => rule.properties.length);
    assert.ok(rules.length && rules.every(rule => rule.origin === 'user-agent'));
    summary.typographyRules = rules.map(rule => rule.selector);
}

const kinds = ['baseline', 'root-200', textOnly ? 'text-200' : 'page-200', 'restored'];
const profiles = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].flatMap(theme =>
    (theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']).flatMap(scheme =>
        ['normal', 'compact', 'super-compact'].map(density => ({ theme, scheme, density }))));

function audit(rows, embedded) {
    assert.equal(rows.length, profiles.length * (embedded ? 4 : 8));
    for (const [i, row] of rows.entries()) {
        const stage = Math.floor(i / profiles.length);
        const offset = stage % kinds.length;
        const kind = kinds[offset];
        const baseline = rows[i - offset * profiles.length];
        const { native, button: b, theme, scheme, density } = row;
        const reference = plain[stage];
        const viewport = embedded ? native.frame.width : native.innerWidth;
        const root = embedded ? native.frame.rootFont : native.rootFont;
        assert.deepEqual({ theme, scheme, density }, profiles[i % profiles.length]);
        for (const sample of [reference, row]) {
            assert.equal(sample.kind, kind);
            assert.equal(sample.mode, mode);
            assert.equal(sample.version, summary.version);
            assert.equal(sample.native.visualScale, 1);
            assert.equal(sample.native.dpr, kind === 'page-200' ? 2 : 1);
            assert.equal(sample.native.cssZoom, '1');
        }
        const expectedRoot = ['root-200', 'text-200'].includes(kind) ? 32 : 16;
        assert.equal(reference.native.rootFont, expectedRoot);
        assert.equal(root, expectedRoot);
        // The CSS override is confined to the gallery frame. Native text
        // zoom applies to both documents in the tab.
        assert.equal(native.rootFont, embedded && kind === 'root-200' ? 16 : expectedRoot);
        if (embedded) assert.equal(viewport, 320);
        if (kind === 'page-200') assert.equal(viewport, row.width / 2);
        else assert.equal(viewport, baseline.native.frame?.width ?? baseline.native.innerWidth);
        assert.ok(b.pageWidth <= viewport && b.gap > 0 && b.layout === null);
        assert.deepEqual(b.overflow, [0, 0]);
        assert.equal(b.parentFont, root + 'px');
        assert.equal(b.checkboxFont, root + 'px');
        for (const key of ['family', 'font', 'weight', 'line', 'textWidth', 'textHeight']) {
            assert.equal(b[key], reference.button[key], key);
        }
        const base = baseline.button;
        const expected = kind === 'text-200' ? 2 : 1;
        assert.ok(Math.abs(parseFloat(b.font) / parseFloat(base.font) - expected) < .01);
        assert.ok(Math.abs(b.textWidth / base.textWidth - expected) < .01);
        if (kind === 'restored') {
            for (const key of ['font', 'width', 'height', 'textHeight', 'textWidth']) assert.equal(b[key], base[key]);
        }
        summary.measurements++;
        if (density !== 'super-compact') continue;
        for (const key of ['zone', 'controlHeight', 'minHeight', 'paddingY', 'padding', 'border']) assert.equal(b[key], '0px');
        assert.ok(Math.abs(b.height - b.textHeight) <= 1);
        assert.deepEqual(row.reset, { entries: [['minimum', '25'], ['maximum', '75']], resets: [true], retained: true, focus: true });
        summary.resets++;
        if (theme === 'light') summary.samples.push({ embedded, viewport, kind, root, font: b.font,
            textWidth: b.textWidth, height: b.height, deviceHeight: b.height * native.dpr });
    }
}
audit(await load('observations'), false);
if (textOnly) audit(await load('embedded'), true);
console.log(JSON.stringify(summary, null, 2));
