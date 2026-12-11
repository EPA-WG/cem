import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const base = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const key = r => JSON.stringify([r.engine ?? r.browser, r.width, r.hasTouch, r.theme, r.colorScheme, r.density]);
const baseline = new Map();
for (const name of ['index-pointer-ready-chromium-1280', 'index-pointer-server-repaired-chromium-1280', 'index-pointer-network-retry-chromium-320', 'index-pointer-server-repaired-firefox-1280', 'index-pointer-server-repaired-firefox-320']) {
    for (const row of await read(`${name}/observations.json`)) {
        if (name === 'index-pointer-ready-chromium-1280' && row.hasTouch) continue;
        assert.ok(!baseline.has(key(row))); baseline.set(key(row), row);
    }
}
assert.equal(baseline.size, 168);
// A solid axis-aligned square may span touching fragments. This is geometric
// analysis, not a replacement for hit-testing or a conformance declaration.
function squareInUnion(areas) {
    for (const x of new Set(areas.flatMap(r => [r.x, r.x + r.width - 24])))
        for (const y of new Set(areas.flatMap(r => [r.y, r.y + r.height - 24]))) {
            const xs = [...new Set([x, x + 24, ...areas.flatMap(r => [r.x, r.x + r.width]).filter(v => v > x && v < x + 24)])].sort((a,b) => a-b);
            const ys = [...new Set([y, y + 24, ...areas.flatMap(r => [r.y, r.y + r.height]).filter(v => v > y && v < y + 24)])].sort((a,b) => a-b);
            let covered = true;
            for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
                const cx = (xs[i-1] + xs[i])/2, cy = (ys[j-1] + ys[j])/2;
                if (!areas.some(r => cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height)) covered = false;
            }
            if (covered) return { x, y, size: 24 };
        }
    return null;
}
assert.ok(squareInUnion([{ x:0,y:0,width:30,height:12 }, { x:0,y:12,width:30,height:12 }]));
assert.equal(squareInUnion([{ x:0,y:0,width:30,height:12 }, { x:0,y:13,width:30,height:12 }]), null);
const summary = { conditions: 0, states: 0, hitSamples: 0, fragments: 0, actualOverlaps: 0, circleWitnesses: 0, spacingCandidates: 0, unionSquares: 0, superCompact: 0, matchedTargets: 0 };
const seen = new Set();
for (const engine of ['chromium', 'firefox']) {
    const rows = await read(`index-review-fragments-matched-${engine}/observations.json`); assert.equal(rows.length, 84);
    for (const row of rows) {
        const id = key(row); assert.ok(!seen.has(id), `duplicate condition ${id}`); seen.add(id);
        const original = baseline.get(id); assert.ok(original, id);
        summary.conditions++; summary.superCompact += Number(row.density === 'super-compact');
        assert.deepEqual(row.states.map(s => s.spacing), [false, true]);
        const current = row.states[0].measured;
        assert.equal(current.targets.length, original.targets.length);
        for (let i = 0; i < current.targets.length; i++) {
            const a = current.targets[i], b = original.targets[i];
            assert.equal(a.name, b.name); assert.equal(a.zone, b.zone);
            assert.deepEqual(a.spacingConflicts, b.spacingConflicts);
            for (const field of ['x','y','width','height']) assert.ok(Math.abs(a.box[field] - b.box[field]) < .15, `baseline geometry ${id}/${i}/${field}: ${a.box[field]} vs ${b.box[field]}`);
            assert.equal(a.areas.length, b.areas.length);
            for (let j = 0; j < a.areas.length; j++) for (const field of ['x','y','width','height'])
                assert.ok(Math.abs(a.areas[j][field] - b.areas[j][field]) < .15, 'retained target fragment geometry');
            summary.matchedTargets++;
        }
        for (const state of row.states) {
            summary.states++;
            assert.equal(state.fragments.rowDisplay, 'list-item'); assert.match(state.fragments.nonTargetText, /cem-source-editor — Code editor/);
            assert.deepEqual(state.fragments.links.map(t => t.name), ['Properties','Gallery','Demo element playground documentation']);
            const links = state.fragments.links;
            for (const link of links) {
                assert.equal(link.display, 'inline'); assert.equal(link.position, 'static');
                assert.equal(link.padding, '0px'); assert.equal(link.border, '0px');
                assert.equal(link.hits.length, link.areas.length * 9);
                assert.ok(link.hits.every(hit => hit.href === link.href), 'fragment hit owner');
                summary.hitSamples += link.hits.length; summary.fragments += link.areas.length;
                summary.unionSquares += Number(!!squareInUnion(link.areas));
            }
            for (let i = 0; i < links.length; i++) for (let j = i + 1; j < links.length; j++)
                for (const a of links[i].areas) for (const b of links[j].areas) {
                    const area = Math.max(0, Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)) * Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
                    assert.ok(area < .01, 'distinct links must not overlap');
                }
            const candidates = state.measured.targets.reduce((n,t) => n + t.spacingConflicts.length,0);
            assert.equal(candidates, !state.spacing && row.width === 320 ? 2 : 0);
            if (state.spacing) summary.spacingCandidates += candidates;
            assert.equal(state.circleHits.length, candidates);
            for (const witness of state.circleHits) {
                assert.ok(witness.distance < 12); assert.equal(witness.href, links[2].href);
            }
            summary.circleWitnesses += state.circleHits.length;
        }
    }
}
assert.equal(seen.size, baseline.size);
const navigation = [];
for (const name of ['index-review-navigation-chromium','index-review-navigation-firefox','index-review-navigation-geometry-firefox','index-review-navigation-geometry-visible-firefox']) {
    const rows = await read(`${name}/observations.json`);
    assert.equal(rows.length, name.includes('geometry-visible') ? 8 : 6);
    for (const row of rows) {
        const clicks = row.trace.filter(e => e.type === 'click' && e.phase === 'capture');
        if (row.outcome === 'navigated') {
            assert.ok(clicks.some(e => e.trusted && e.target.href === './cem-accordion.html'));
            assert.ok(row.network.some(e => e.type === 'commit' && e.url.endsWith('/cem-accordion.html')));
            assert.ok(row.network.some(e => e.type === 'load' && e.url.endsWith('/cem-accordion.html')));
        } else assert.ok(row.error && row.trace.length, 'failure evidence must remain present');
    }
    navigation.push({ name, cases: rows.length, navigated: rows.filter(r => r.outcome === 'navigated').length,
        failures: rows.filter(r => r.outcome !== 'navigated').map(r => ({ readiness:r.readiness, trial:r.trial, error:r.error })) });
}
const reproduction = (await read('index-review-navigation-geometry-visible-firefox/observations.json')).find(row => row.outcome === 'failed');
assert.ok(reproduction, 'retain the detailed Firefox reproduction');
const phases = reproduction.trace.filter(event => event.phase === 'capture');
const down = phases.find(event => event.type === 'pointerdown'), up = phases.find(event => event.type === 'pointerup'), click = phases.find(event => event.type === 'click');
assert.equal(down.target.href, './cem-accordion.html'); assert.equal(up.target.tag, 'h1'); assert.equal(click.target.tag, 'cem-gallery-page');
assert.equal(down.geometry.link.id, up.geometry.link.id); assert.ok(up.geometry.link.connected);
assert.equal(down.geometry.navigation.rect.height, 0); assert.equal(up.geometry.navigation.rect.height, 147);
assert.equal(down.geometry.link.rect.y, 95); assert.equal(up.geometry.link.rect.y, 242);
assert.equal(down.geometry.scrollY, up.geometry.scrollY);
assert.ok(reproduction.trace.filter(event => event.type !== 'target-change').every(event => event.defaultPrevented === false));
assert.ok(!reproduction.network.some(event => event.type === 'navigation-request' && event.url.endsWith('/cem-accordion.html')));
const retained = await read('index-review-logs/retained-sha256.json');
for (const entry of retained) assert.equal(createHash('sha256').update(await readFile(resolve(entry.path))).digest('hex'), entry.sha256, entry.path);
const result = { ...summary, navigation, retainedFiles: retained.length };
await writeFile(resolve(base, 'index-review-verification.json'), JSON.stringify(result, null, 2)+'\n');
console.log(JSON.stringify(result, null, 2));
