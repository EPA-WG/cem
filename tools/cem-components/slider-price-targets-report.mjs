// Offline review of the checkbox and its neighbors. Never classify the two
// shared-track thumbs against each other from their overlapping input boxes.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve(process.argv[2]);
const delivery = process.argv[3];
assert.ok(['source', 'package'].includes(delivery));
const files = (await readdir(directory)).filter(f => /^(chromium|firefox)-.*\.json$/.test(f)).sort();
assert.equal(files.length, 504);
const summary = { delivery, profiles: files.length, versions: {}, hits: 0, wrapped: 0, points: 0,
    below24: 0, clearances: {}, recipients: {}, sizes: {}, conflicts: [] };
const min = (key, value) => {
    assert.ok(Number.isFinite(value));
    summary.clearances[key] = Math.min(summary.clearances[key] ?? Infinity, value);
};

// The vertical separation is conservative even when centers do not align
// horizontally. Use the full input row as the envelope of a moving thumb.
function compare(file, split, name, top, bottom) {
    const gap = bottom.y - top.y - top.height;
    min(name + 'Gap', gap);
    const a = top.height < 24, b = bottom.height < 24;
    const margins = [gap];
    if (a) margins.push(gap + top.height / 2 - 12);
    if (b) margins.push(gap + bottom.height / 2 - 12);
    if (a && b) margins.push(gap + (top.height + bottom.height) / 2 - 24);
    if (a || b) min(name + 'CircleMargin', Math.min(...margins.slice(1)));
    if (Math.min(...margins) < -.01) summary.conflicts.push({ file, split, name, margins });
}

for (const file of files) {
    const row = JSON.parse(await readFile(resolve(directory, file), 'utf8'));
    const { engine, touch, override, width, theme, scheme, density, observations } = row;
    const pointer = touch ? 'touch' : 'mouse';
    assert.equal(file, [engine, pointer, override, width, theme, scheme, density].join('-') + '.json');
    assert.ok(['chromium', 'firefox'].includes(engine) && typeof touch === 'boolean');
    assert.ok(['default', 'spacing', 'double'].includes(override) && [320, 1280].includes(width));
    assert.ok(['normal', 'compact', 'super-compact'].includes(density));
    assert.ok(['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].includes(theme));
    assert.ok((theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']).includes(scheme));
    assert.equal(row.delivery, delivery);
    summary.versions[engine] ??= row.version;
    assert.equal(row.version, summary.versions[engine]);
    assert.deepEqual(row.errors, []);
    assert.equal(row.failure, undefined);
    assert.deepEqual(observations.map(o => o.split), [false, true]);
    for (const o of observations) {
        const { split, box, samples, after } = o;
        const scale = override === 'double' ? 2 : 1;
        const zone = density === 'super-compact' ? 0 : density === 'compact' && !touch ? 24 : 48;
        assert.equal(o.rootSize, 16 * scale + 'px');
        assert.equal(o.zone, zone * scale + 'px');
        assert.equal(o.coarse, touch);
        assert.equal(o.pageWidth, width);
        assert.ok(box.width >= 24 && box.height >= zone * scale && o.lines.length > 0);
        if (box.height < 24) summary.below24++;
        if (o.lines.length > 1) summary.wrapped++;
        const group = [override, width, density, pointer].join('/');
        const sizes = summary.sizes[group] ??= { heights: [], lines: [], resetHeights: [], minWidth: Infinity };
        if (!sizes.heights.includes(box.height)) sizes.heights.push(box.height);
        if (!sizes.lines.includes(o.lines.length)) sizes.lines.push(o.lines.length);
        sizes.minWidth = Math.min(sizes.minWidth, box.width);
        assert.deepEqual(samples.misses, [], file);
        const count = samples.label + samples.text + samples.checkbox;
        assert.equal(count, (Math.ceil((box.width - 2) / 6) + 1) * (Math.ceil((box.height - 2) / 6) + 1));
        assert.ok(samples.text > 0 && samples.checkbox > 0);
        summary.points += count;
        assert.ok(o.point.x >= box.x && o.point.x < box.x + box.width &&
            o.point.y >= box.y && o.point.y < box.y + box.height);
        assert.equal(o.intended, split ? 'label' : 'text');
        assert.equal(o.checked, split);
        assert.equal(after.checked, !split);
        assert.ok(after.retained);
        assert.deepEqual(after.entries, [['minimum', '25'], ['maximum', '75']]);
        assert.deepEqual(after.events.map(e => e.type), ['pointerdown', 'pointerup', 'input', 'change']);
        assert.ok(after.events.every(e => e.trusted));
        const actual = after.events[0].target;
        assert.ok(actual === o.intended || (touch && split && actual === 'checkbox'));
        assert.deepEqual(after.events.map(e => e.target), [actual, actual, 'checkbox', 'checkbox']);
        assert.ok(after.events.slice(0, 2).every(e => e.pointer === pointer));
        const path = [engine, pointer, o.intended, actual].join('/');
        summary.recipients[path] = (summary.recipients[path] ?? 0) + 1;
        summary.hits++;

        assert.deepEqual(o.nearby.map(n => n.name), ['start', 'end', 'reset']);
        const [start, end, reset] = o.nearby.map(n => n.box);
        if (!sizes.resetHeights.includes(reset.height)) sizes.resetHeights.push(reset.height);
        assert.equal(start.height, (zone || 20) * scale);
        assert.equal(end.height, start.height);
        assert.ok([start, end, reset].every(r => r.width >= 24 && r.height > 0));
        min('aboveGap', o.above.gap);
        assert.ok(o.above.gap >= 24);
        compare(file, split, split ? 'labelSplit' : 'labelShared', box, start);
        compare(file, split, 'labelReset', box, reset);
        if (split) compare(file, split, 'splitRows', start, end);
        else assert.deepEqual(start, end);
        compare(file, split, 'lowerReset', end, reset);
    }
}
console.log(JSON.stringify(summary, null, 2));
if (summary.conflicts.length) process.exitCode = 1;
