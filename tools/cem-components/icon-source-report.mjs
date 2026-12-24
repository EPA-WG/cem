// Independent audit of both fixtures. A refusal needs evidence at the
// transport, registration, dependency and live DOM boundaries.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key, icon, button, nav, source, bundle, parent } from './icon-source-cases.mjs';

const [original, guarded, fixture = 'guarded'] = process.argv.slice(2);
assert.ok(['guarded', 'lifecycle', 'handoff'].includes(fixture));
const origin = 'http://127.0.0.1';
const tags = [icon, button, nav];
const totals = { pairs: 0, mirror: 0, edge: 0, invalidTargets: 0, authority: 0, permitted: 0,
    originalTargetFailures: 0, originalAuthorityFailures: 0, preserved: 0 };
const versions = {};
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);
const path = tag => tag === bundle ? bundle : source(tag);
const prefix = tag => origin + path(tag);

function checkAuthority(test, result, trace, fixed) {
    const { scenario } = test;
    const seed = scenario === 'cached' ? icon : scenario.endsWith('borrowed') ? button :
        scenario.endsWith('late') ? nav : null;
    check(result.seed?.tag ?? null, seed);
    if (seed) {
        const warmed = tags.slice(0, tags.indexOf(seed) + 1).reverse();
        check(result.events.slice(0, result.events.findIndex(e => e[0] === 'attempt')),
            warmed.map(tag => ['fetch', path(tag), null]));
    }
    const events = result.events.slice(result.events.findIndex(e => e[0] === 'attempt') + 1);
    const complete = [nav, button, icon];
    // Expected reads here are independent of the grant table used to construct
    // the applications. Omitted reads include refusals before host transport.
    const expected = {
        missing: [], direct: [button], intermediate: [nav], downstream: [nav, button],
        cached: [button], borrowed: [nav, button], late: [bundle], revoked: complete,
        allowed: complete, 'allowed-borrowed': complete, 'allowed-late': [bundle, icon],
    }[scenario];
    const legacy = {
        missing: [], direct: [button, icon], intermediate: complete, downstream: complete,
        cached: [button], borrowed: [nav], late: [bundle], revoked: complete,
        allowed: complete, 'allowed-borrowed': [nav], 'allowed-late': [bundle],
    }[scenario];
    const reads = [];
    for (const [index, tag] of (fixed ? expected : legacy).entries()) {
        if (fixed || !index) reads.push(['hop', path(tag), 'GET', 'omit'], ['fetch', path(tag), 'omit']);
        else reads.push(['fetch', path(tag), null]);
    }
    if (scenario === 'revoked') reads.push(['revoked', icon]);
    check(events, reads);
    if (!fixed) return;
    if (scenario.startsWith('allowed')) {
        const borrowed = scenario.endsWith('borrowed');
        const late = scenario.endsWith('late');
        check(trace.filter(e => e.phase === 'verified').map(e => e.tag), borrowed || late ? [icon] : []);
        check(trace.filter(e => e.phase === 'handle').map(e => e.tag), late ? [] : borrowed ? [button] : [icon, button]);
        check(trace.filter(e => e.phase === 'publish').map(e => e.tag), late ? [button] : borrowed ? [nav] : [icon, button, nav]);
        for (const entry of result.after.tags) {
            check(entry.visible, true);
            check(entry.base, prefix(entry.tag));
        }
        if (result.seed) {
            check(result.after.glyph, result.before.glyph);
            check(result.after.styles.map(([n, owner, key]) => [n, key]), result.before.styles.map(([n, owner, key]) => [n, key]));
            check(result.after.styles.map(s => s[1]), [late ? 'attempt' : 'seed', late ? 'attempt' : 'seed']);
        }
        totals.permitted++;
    } else {
        if (scenario === 'missing' || scenario === 'revoked') {
            check(result.result.diagnostics[0][1], 'fixture.dependency_authority');
        } else {
            const failed = trace.find(e => e.phase === 'settled');
            check([failed.tag, failed.diagnostics], [scenario === 'intermediate' ? button : icon, ['cem-element.src_load_failed']]);
        }
        totals.authority++;
    }
}

function checkConflict(test, row, fixed) {
    const { tag, group, first, mirrored } = test;
    const requester = row.trace.filter(e => e.phase === 'source' && e.tag === parent(tag));
    const dir = mirrored === 'automatic' ? '/mirror' : undefined;
    check(requester.map(e => [e.base, e.edge]),
        [[origin + source(parent(tag), dir), origin + source(tag, dir) + '#' + tag]]);
    const sources = row.trace.filter(e => e.phase === 'source' && e.tag === tag);
    const sequence = first === 'explicit' ? ['explicit', 'automatic'] : ['automatic', 'explicit'];
    check(sources.map(e => e.kind), sequence);
    for (const selection of sources) {
        const directory = selection.kind === mirrored ? '/mirror' : undefined;
        check(selection.base, origin + source(tag, directory));
        const child = group === 'edge' && selection.kind === 'explicit'
            ? prefix(icon).replace('cem-icon/cem-icon.xhtml', 'other/cem-icon.xhtml') : origin + source(icon, directory);
        check(selection.edge, tag === icon ? null : child + '#' + icon);
    }
    check(row.result.before.tags.find(t => t.tag === tag).base, sources[0].base);
    if (fixed) {
        const failure = row.trace.find(e => e.phase === 'refuse');
        check([failure.tag, failure.code], [tag, 'fixture.dependency_source']);
        totals[group]++;
    } else check(row.result.result.error, ['Error', 'incompatible provider source ' + tag]);
}

function checkTarget(test, result, trace) {
    const { tag, fault } = test;
    const directory = '/invalid/' + fault + '/' + tag;
    check(result.events, [['attempt'], ['fetch', source(parent(tag), directory), null], ['fetch', source(tag, directory), null]]);
    const failed = trace.find(e => e.phase === 'settled');
    const missing = ['missing', 'wrong-fragment'].includes(fault);
    check(failed.tag, fault === 'wrong-fragment' ? 'other-target' : tag);
    check(failed.diagnostics, [missing ? 'cem-element.src_target_missing' : 'fixture.dependency_target']);
    check(result.result.diagnostics[0][1], 'fixture.dependency_unavailable');
    totals.invalidTargets++;
}

async function read(engine, test, fixed) {
    const variant = fixed ? fixture : 'original';
    const name = key(engine, 'candidate', test);
    id = variant + ' ' + name;
    const row = JSON.parse(await readFile(join(fixed ? guarded : original, name + '.json'), 'utf8'));
    const r = row.result;
    check([row.engine, row.mode, row.test, row.errors, r.variant], [engine, 'candidate', test, [], variant]);
    assert.ok(row.version, id);
    versions[engine] ??= row.version;
    check(row.version, versions[engine]);
    check(r.events.filter(e => e[0] === 'attempt').length, 1);
    if (r.seed) {
        check(r.initial, { error: null, accepted: true, diagnostics: [] });
        check(r.before.owners, ['seed']);
        check(r.before.glyph.slice(1), [true, '◐']);
        check(r.before.styles.length, r.seed.tag === icon ? 1 : 2);
        for (const [node, owner, styleKey] of r.before.styles) assert.ok(node && owner === 'seed' && styleKey, id);
    } else check([r.before.owners, r.before.styles, r.before.glyph], [[], [], null]);
    const trace = row.trace.slice(r.start);
    check([trace[0].phase, trace[0].tag, trace[0].kind], ['reserve', r.attempt.tag, 'explicit']);
    const authorized = test.scenario?.startsWith('allowed');
    const accepted = !!authorized || (!fixed && (test.group === 'authority' && test.scenario !== 'missing'
        || ['wrong-type', 'wrong-wrapper'].includes(test.fault)));
    check(r.result.accepted, accepted);
    if (!accepted) {
        check(r.before, r.after);
        check(r.mutations, []);
        check(trace.filter(e => ['handle', 'publish', 'verified'].includes(e.phase)), []);
        if (fixed) {
            check(r.result.error, null);
            check(r.result.diagnostics.map(d => d[0]), ['error']);
            if (r.seed) totals.preserved++;
        }
    } else {
        check([r.result.error, r.result.diagnostics], [null, []]);
        check(r.after.owners, [...r.before.owners, 'attempt']);
        if (!authorized) totals[test.group === 'target' ? 'originalTargetFailures' : 'originalAuthorityFailures']++;
    }
    if (test.group === 'authority') checkAuthority(test, r, trace, fixed);
    else if (test.group === 'target') {
        if (fixed) checkTarget(test, r, trace);
    } else checkConflict(test, row, fixed);
    return [r.seed, r.attempt, r.before];
}

for (const engine of ['chromium', 'firefox']) {
    for (const test of cases) {
        const previous = await read(engine, test, false);
        check(await read(engine, test, true), previous);
        totals.pairs++;
    }
}
console.log(JSON.stringify({ versions, totals }, null, 2));
