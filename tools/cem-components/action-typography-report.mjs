// Compare paired observations. Preserve spacing candidates and scroll excess
// independently of containment, activation and CSS rollback checks.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { actionComparison } from './action-typography.mjs';

const [overrides, chromiumPage, firefoxPage, firefoxText] = process.argv.slice(2);
const comparison = actionComparison(process.argv);
const variants = comparison === 'insets' ? ['pageOnly', 'reduced'] : comparison ? [comparison] : [];
const modes = ['chromium-page', 'firefox-page', 'firefox-text'];
const names = ['save', 'sentence', 'unbroken', 'leading', 'rtl', 'trailing', 'minus', 'plus',
    'small', 'medium', 'large', 'x-large', 'xx-large', 'disabled', 'reset'];
const profiles = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].flatMap(theme =>
    (theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']).flatMap(scheme =>
        ['normal', 'compact', 'super-compact'].map(density => ({ theme, scheme, density }))));
const makeSummary = () => ({ pairs: 0, activations: 0, iconPairs: 0, maxCenterDifference: 0,
    wrapping: {}, spacing: {}, scrollExcess: [], conflicts: [] });
const summary = { overrides: makeSummary(), native: makeSummary() };
for (const variant of variants) {
    summary[variant] = { overrides: makeSummary(), native: makeSummary(), changes: {}, byFont: {} };
    if (variant === 'stacked') summary.stacked.glyphFailures = [];
}
const load = async (folder, file) => JSON.parse(await readFile(join(folder, file + '.json'), 'utf8'));
const center = box => [box.x + box.width / 2, box.y + box.height / 2];
const lines = button => new Set(button.lines.map(line => line.top)).size;
const inside = (outer, inner) => inner.x >= outer.x - 1 && inner.y >= outer.y - 1 &&
    inner.x + inner.width <= outer.x + outer.width + 1 && inner.y + inner.height <= outer.y + outer.height + 1;

function spacing(sample) {
    const conflicts = new Map();
    for (const [i, a] of sample.buttons.entries()) {
        if (a.disabled || Math.min(a.box.width, a.box.height) >= 24) continue;
        const [cx, cy] = center(a.box);
        for (const [j, b] of sample.buttons.entries()) {
            if (i === j || b.disabled) continue;
            const { x, y, width, height } = b.box;
            const area = Math.hypot(Math.max(0, x - cx, cx - x - width), Math.max(0, y - cy, cy - y - height)) - 12;
            const circle = Math.min(width, height) >= 24 ? Infinity :
                Math.hypot(cx - x - width / 2, cy - y - height / 2) - 24;
            const key = [names[Math.min(i, j)], names[Math.max(i, j)]].join('/');
            const margin = Math.min(area, circle);
            if (margin < -.01) conflicts.set(key, Math.min(margin, conflicts.get(key) ?? Infinity));
        }
    }
    // The two input envelopes coincide on the original shared price form.
    // Check Reset against the nearest possible thumb, not the thumbs against each other.
    const reset = sample.buttons.at(-1).box;
    const gap = reset.y - sample.end.y - sample.end.height;
    assert.ok(gap >= 0 && gap + (reset.height + sample.end.height) / 2 >= 24);
    return conflicts;
}

function compareSpacing(baseline, candidate, report, id) {
    const before = spacing(baseline), after = spacing(candidate);
    for (const pair of new Set([...before.keys(), ...after.keys()])) {
        const status = !before.has(pair) ? 'added' : !after.has(pair) ? 'cleared' : 'retained';
        const counts = report.spacing[pair] ??= { added: 0, cleared: 0, retained: 0 };
        counts[status]++;
        report.conflicts.push({ id, pair, before: before.get(pair), after: after.get(pair) });
    }
}

function checkInsets(sample, variant, id) {
    const rem = parseFloat(sample.rootFont);
    const outer = rem * (variant ? .5 : 1.5);
    const inner = rem * (variant === 'reduced' ? .5 : 1);
    // A native scrollbar can occupy a fractional CSS width at page zoom.
    const page = sample.widths.page;
    assert.equal(sample.viewport, 320, id);
    assert.ok(page <= sample.viewport && Math.abs(page - sample.documentWidth) <= .5, id);
    const frame = page - 2 * outer;
    const demo = frame - 2;
    const form = demo - 2 * inner;
    assert.deepEqual(sample.widths, {
        page, outer: [outer, outer], frame, border: [1, 1], demo, inner: [inner, inner], form,
    }, id);
    for (const button of sample.buttons.filter(b => b.icon)) {
        assert.equal(button.layout, 'row', id);
        assert.equal(button.box.width, form, id);
    }
}

function compareLayouts(inline, changed, variant, kind, id, side) {
    assert.equal(inline.viewport, 320);
    const group = kind.endsWith('-narrow') ? kind.replace(/-narrow$/, '') : kind.split('-').at(-1);
    for (const field of ['rootFont', 'viewport', 'zone', 'dpr']) assert.equal(changed[field], inline[field]);
    if (comparison === 'insets') assert.equal(changed.widths.page, inline.widths.page, id);
    for (const [i, button] of changed.buttons.entries()) {
        const before = inline.buttons[i], name = names[i];
        for (const field of ['geometry', 'font', 'family', 'line', 'tracking', 'weight', 'optical', 'text', 'iconSize']) {
            assert.deepEqual(button[field], before[field], id + ' ' + name + ' ' + field);
        }
        if (variant === 'stacked') {
            assert.equal(button.box.width, before.box.width, id);
            if (!button.icon) assert.ok(Math.abs(button.box.height - before.box.height) < .01, id);
        }
        if (!button.icon) continue;
        assert.equal(before.layout, 'row');
        assert.equal(button.layout, variant === 'stacked' ? 'column' : 'row');
        for (const dimension of ['width', 'height']) {
            assert.ok(Math.abs(button.glyph[dimension] - before.glyph[dimension]) < .01, id);
        }
        const counts = summary[variant].changes[[group, side, name].join('/')] ??= {
            fewer: 0, same: 0, more: 0, shorter: 0, unchanged: 0, taller: 0, maxLines: [0, 0],
            maxIconWidthChange: 0,
        };
        counts.maxIconWidthChange = Math.max(counts.maxIconWidthChange, Math.abs(button.icon.width - before.icon.width));
        counts[lines(button) > lines(before) ? 'more' : lines(button) < lines(before) ? 'fewer' : 'same']++;
        const delta = button.box.height - before.box.height;
        counts[delta > .1 ? 'taller' : delta < -.1 ? 'shorter' : 'unchanged']++;
        counts.maxLines = [before, button].map((b, j) => Math.max(counts.maxLines[j], lines(b)));
    }
    const report = summary[variant].byFont[side] ??= { spacing: {}, conflicts: [] };
    compareSpacing(inline, changed, report, id);
}

function audit(rows, kind, report, variant) {
    const stacked = variant === 'stacked';
    assert.equal(rows.length, profiles.length);
    for (const [i, row] of rows.entries()) {
        const { theme, scheme, density } = row;
        const { baseline, candidate } = variant ? row[variant] : row;
        assert.deepEqual({ theme, scheme, density }, profiles[i]);
        assert.equal(row.kind, kind);
        assert.equal(row.touch, kind.includes('touch'));
        assert.ok(row.retained && row.restored);
        const id = [kind, theme, scheme, density].join('/');
        for (const field of ['rootFont', 'viewport', 'zone', 'dpr']) assert.equal(baseline[field], candidate[field]);
        assert.notEqual(baseline.buttons[0].family, candidate.buttons[0].family);
        report.pairs++;
        for (const [side, sample] of Object.entries({ baseline, candidate })) {
            if (comparison === 'insets') checkInsets(sample, variant, id);
            if (variant) compareLayouts(row[side], sample, variant, kind, id, side);
            assert.equal(sample.buttons.length, names.length);
            assert.equal(sample.coarse, row.touch);
            assert.ok(sample.documentWidth <= sample.viewport, id);
            if (density === 'super-compact') assert.equal(sample.zone, '0px');
            if (theme === 'light') {
                if (comparison) assert.deepEqual(sample.clicks, [
                    ['Add to favorites', 'button', true], ['حفظ الإعدادات', 'button', true],
                    ['Download selected documents', 'button', true],
                ], id);
                assert.deepEqual(sample.activation, {
                    submits: [[true, ['action', 'save']]], before: [['minimum', '75'], ['maximum', '75']],
                    after: [['minimum', '25'], ['maximum', '75']], focus: true,
                }, id);
                report.activations++;
            }
            for (const [index, button] of sample.buttons.entries()) {
                const name = names[index], before = baseline.buttons[index];
                assert.equal(button.disabled, name === 'disabled');
                assert.equal(button.text, before.text);
                assert.deepEqual(button.geometry, before.geometry);
                assert.ok(lines(button) && button.lines.every(line => inside(button.box, line)), id + ' ' + name);
                if (side === 'candidate') {
                    assert.equal(button.font, sample.rootFont);
                    const expectedLine = kind.endsWith('-spacing') ? 1.5 : 1.2;
                    assert.ok(Math.abs(parseFloat(button.line) / parseFloat(button.font) - expectedLine) < .001);
                    if (density === 'super-compact' && !button.size) {
                        assert.deepEqual(button.geometry.slice(0, 4), ['0px', '0px', '0px', '0px']);
                    }
                    const counts = report.wrapping[name] ??= { more: 0, fewer: 0, same: 0, maxLines: [0, 0] };
                    counts[lines(button) > lines(before) ? 'more' : lines(button) < lines(before) ? 'fewer' : 'same']++;
                    counts.maxLines = [before, button].map((b, j) => Math.max(counts.maxLines[j], lines(b)));
                }
                if (button.overflow.some(n => n > 0)) report.scrollExcess.push({ id, side, name, delta: button.overflow });
                const paired = ['leading', 'rtl', 'trailing'].includes(name);
                assert.equal(!!button.icon, paired);
                if (!paired) continue;
                const { box, label, icon, glyph } = button;
                assert.ok(inside(box, icon) && inside(box, label), id);
                if (!inside(box, glyph)) {
                    assert.ok(stacked, id + ' ' + name + ' inline glyph outside button');
                    // Finish the matrix and fail after emitting every outlying glyph.
                    summary.stacked.glyphFailures.push({ id, side, name, box, glyph });
                }
                const axis = stacked ? 0 : 1;
                const delta = Math.max(...[box, label].map(rect => Math.abs(center(rect)[axis] - center(icon)[axis])));
                report.maxCenterDifference = Math.max(report.maxCenterDifference, delta);
                assert.ok(delta < .1, id);
                assert.equal(button.direction, name === 'rtl' ? 'rtl' : 'ltr');
                const labelFirst = stacked ? name !== 'leading' : name === 'trailing';
                const [first, last] = labelFirst ? [label, icon] : [icon, label];
                const gap = stacked ? last.y - first.y - first.height : last.x - first.x - first.width;
                assert.ok(gap >= parseFloat(button.gap) - .1, id);
                report.iconPairs++;
            }
        }
        compareSpacing(baseline, candidate, report, id);
    }
}

for (const engine of ['chromium', 'firefox']) for (const pointer of ['mouse', 'touch']) {
    for (const width of comparison ? [320] : [320, 1280]) for (const override of ['default', 'spacing', 'double']) {
        const kind = [engine, pointer, width, override].join('-');
        const rows = await load(overrides, kind);
        assert.ok(rows.every(row => row.candidate.viewport === width && row.candidate.rootFont === (override === 'double' ? '32px' : '16px')));
        audit(rows, kind, summary.overrides);
        for (const variant of variants) audit(rows, kind, summary[variant].overrides, variant);
    }
}
for (const [i, dir] of [chromiumPage, firefoxPage, firefoxText].entries()) {
    const rows = await load(dir, 'observations');
    const textOnly = modes[i] === 'firefox-text';
    const parts = comparison ? ['narrow'] : ['wide', 'narrow'];
    assert.equal(rows.length, profiles.length * parts.length);
    for (const part of parts) {
        const kind = modes[i] + '-' + part;
        const group = rows.filter(row => row.kind === kind);
        for (const { baselineMetrics, metrics, candidate } of group) {
            assert.equal(metrics.dpr, baselineMetrics.dpr * (textOnly ? 1 : 2));
            assert.equal(candidate.rootFont, textOnly ? '32px' : '16px');
            assert.equal(candidate.viewport, part === 'narrow' ? 320 : textOnly ? 1280 : 640);
        }
        audit(group, kind, summary.native);
        for (const variant of variants) audit(group, kind, summary[variant].native, variant);
    }
}
console.log(JSON.stringify(summary, null, 2));
if (summary.stacked?.glyphFailures.length) {
    console.error(summary.stacked.glyphFailures.length, 'stacked glyph rectangles outside the button tolerance');
    process.exitCode = 1;
}
