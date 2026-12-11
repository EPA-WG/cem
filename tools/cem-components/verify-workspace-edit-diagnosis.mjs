import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(process.argv[2] ?? 'dist/reports');
const read = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const report = { gallery: {}, native: {}, retainedFiles: 0 };
for (const [suffix, mode, engine, expectedPass] of [['live', 'live', 'chromium', false], ['snapshot-chromium', 'snapshot', 'chromium', false], ['before-delay-chromium', 'before-delay', 'chromium', true], ['after-delay-chromium', 'after-delay', 'chromium', true], ['mouse-chromium', 'mouse', 'chromium', true], ['live-firefox', 'live', 'firefox', true]]) {
    const rows = await read(`workspace-edit-diagnostic-${suffix}/observations.json`), seen = new Set(), intervals = [];
    assert.equal(rows.length, 6);
    for (const r of rows) {
        assert.equal(r.mode, mode); assert.equal(r.engine, engine); assert.equal(r.passed, expectedPass);
        assert.ok([1280, 320].includes(r.width) && [0, 1, 2].includes(r.trial));
        const key = `${r.width}/${r.trial}`; assert.ok(!seen.has(key)); seen.add(key);
        const taps = r.trace.filter(e => e.type === 'pointerdown'); assert.ok(taps.length >= 2);
        intervals.push(taps[1].at - taps[0].at);
        if (!r.passed) {
            assert.equal(r.active.legend, 'dark workspace');
            assert.equal(r.active.value, 'Workspace pointer draft\nSecond line{section | Supplier availability}');
            const inputs = r.trace.filter(e => e.type === 'beforeinput' && e.active?.legend === 'dark workspace');
            assert.ok(inputs.length > 0 && inputs.every(e => e.defaultPreventedAfter === false && e.active.selection[0] === e.active.selection[1]), 'failed gallery beforeinput is uncancelled with collapsed selection');
            assert.ok(r.trace.some(e => e.type === 'keyup' && e.key === 'a' && e.active?.legend === 'dark workspace' && e.active.selection[0] === e.active.selection[1]));
        }
    }
    report.gallery[suffix] = { cases: rows.length, passed: rows.filter(r => r.passed).length, firstTwoPointerIntervalMs: { min: Math.min(...intervals), max: Math.max(...intervals) } };
}
const native = await read('workspace-edit-diagnostic-native-postdispatch/observations.json'), seen = new Set();
assert.equal(native.length, 180);
const nativeKey = r => JSON.stringify([r.engine, r.width, r.scenario, r.variant, r.trial]);
const initialNative = new Map((await read('workspace-edit-diagnostic-native-both/observations.json')).map(r => [nativeKey(r), r]));
assert.equal(initialNative.size, 180); report.repeatedNativeOutcomes = 0;
for (const r of native) {
    assert.ok(['chromium', 'firefox'].includes(r.engine) && [1280, 320].includes(r.width) && [0, 1, 2].includes(r.trial));
    assert.ok(['textarea-scrolled', 'textarea-unscrolled', 'input-return'].includes(r.scenario));
    assert.ok(['center', 'text', 'mouse', 'after-delay', 'before-delay'].includes(r.variant));
    const id = nativeKey(r); assert.ok(!seen.has(id)); seen.add(id);
    assert.equal(r.replaced, initialNative.get(id)?.replaced); assert.equal(r.edited.value, initialNative.get(id)?.edited.value); report.repeatedNativeOutcomes++;
    const failure = r.engine === 'chromium' && r.scenario !== 'textarea-unscrolled' && ['center', 'after-delay'].includes(r.variant);
    assert.equal(r.replaced, !failure); assert.equal(r.replaced, r.edited.value === r.expected);
    assert.ok(r.focused.active && r.selected.active);
    if (failure) {
        assert.equal(r.selected.selection[0], r.selected.selection[1], 'failed native selection stays collapsed');
        assert.equal(r.edited.value, r.scenario === 'input-return' ? 'Changed labelPrevious source' : 'Changed sourceOriginal target');
        const before = r.trace.filter(e => e.type === 'beforeinput').at(-1);
        assert.ok(before && before.defaultPreventedAfter === false);
    } else assert.deepEqual(r.selected.selection.slice(0, 2), [0, r.selected.value.length]);
    const group = `${r.engine}/${r.scenario}/${r.variant}`;
    report.native[group] ??= { cases: 0, passed: 0 }; report.native[group].cases++; report.native[group].passed += Number(r.replaced);
}
assert.ok(Object.values(report.native).every(group => group.cases === 6));
for (const [path, expectedHash] of Object.entries(await read('workspace-edit-diagnostic-logs/retained-sha256.json'))) {
    const hash = createHash('sha256'); for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(hash.digest('hex'), expectedHash, `retained evidence unchanged: ${path}`); report.retainedFiles++;
}
await writeFile(resolve(root, 'workspace-edit-diagnosis-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
