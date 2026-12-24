// Audit the recorded control failures separately from the proposed behavior.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key } from './icon-lifecycle-cases.mjs';

const [control, candidate, fixture = 'lifecycle'] = process.argv.slice(2);
assert.ok(['lifecycle', 'handoff'].includes(fixture));
const icon = 'cem-icon', button = 'cem-icon-button', nav = 'cem-nav', theme = 'cem-theme-switch';
const base = [icon, button];
const leaf = [button, icon];
const cancelled = 'fixture.dependency_cancelled';
const duplicate = 'cem-element.registry_same_scope_duplicate';
const failed = 'cem-element.browser_define_failed';
const totals = { pairs: 0, cancelled: 0, fresh: 0, cycles: 0, limits: 0, retries: 0, duplicates: 0,
    controlStaleAccepts: 0, controlPendingGraphs: 0, controlLeakingBranches: 0, controlUnsuccessfulRetries: 0 };
const versions = {};
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);
const sorted = values => [...values].sort();
function state(s, tags = [], logical = [], owners = [], edges = []) {
    check(s.definitions.map(([tag]) => tag), tags);
    check(new Set(s.definitions.map(([, ctor]) => ctor)).size, tags.length);
    check(s.local, tags);
    check(s.logical, logical);
    check(s.owners, owners);
    check(sorted(s.edges), sorted(edges));
}
function stable(a, b) {
    const { traceLength, ...start } = a;
    const { traceLength: end, ...finish } = b;
    check(finish, start);
    assert.ok(end >= traceLength, id);
}
function rendered(s, owner, count = 1) {
    check(s.styles.map(([, label]) => label), owner ? [owner, owner] : []);
    check(new Set(s.styles.map(([node]) => node)).size, s.styles.length);
    check(new Set(s.styles.map(([, , key]) => key)).size, s.styles.length);
    assert.ok(s.styles.every(([node, , key]) => node && key), id);
    check(s.glyphs.map(([, value]) => value), Array(count).fill('◐'));
}
function audit({ result, trace, test }, fixed) {
    const { snapshots: s, events, attempts } = result;
    const { group, name } = test;
    const f = s.final;
    const all = type => events.filter(([event]) => event === type);
    const phase = type => trace.filter(e => e.phase === type);
    const expected = [];
    function attempt(label, code = null, accepted = code === null) {
        if (code === 'pending') expected.push({ label, status: 'pending', started: true });
        else expected.push({ label, status: 'settled', started: true, accepted, codes: code ? [code] : [] });
    }
    if (group === 'graph') {
        const cycle = ['self', 'pair', 'opposite'].includes(name);
        const blocked = cycle && !fixed;
        const depth = fixed && name === 'limit';
        check(all('completed'), [['completed', !blocked]]);
        const code = blocked ? 'pending' : cycle ? 'fixture.dependency_cycle' : depth ? 'fixture.dependency_depth' : null;
        attempt('a', code);
        if (name === 'opposite') attempt('b', code);
        const chain = ['test-a', 'test-b', 'test-c', 'test-d'];
        const length = cycle ? name === 'self' ? 1 : 2 : name === 'limit' && !fixed ? 4 : 3;
        const path = chain.slice(0, length);
        check(sorted(all('read').map(([, url]) => new URL(url).pathname)), path.map(tag => '/' + name + '/' + tag + '.xhtml'));
        if (code) {
            state(f);
            if (blocked) {
                assert.ok(phase('reserve').some(r => r.queued), id);
                totals.controlPendingGraphs++;
            } else {
                assert.ok(phase('refuse').some(r => r.code === code && r.reason === code), id);
                if (depth) totals.limits++;
                else totals.cycles++;
            }
        } else {
            state(f, path, ['test-a'], ['a'], path.slice(1).map((tag, i) => [path[i], tag]));
            check(all('defined').map(([, tag]) => tag), [...path].reverse());
        }
        rendered(f, null, 0);
    } else if (group === 'rollback') {
        const keeper = name === 'shared';
        const target = name === 'icon' ? icon : name === 'button' ? button : nav;
        const kept = keeper ? [theme] : [];
        const owners = keeper ? ['keeper'] : [];
        const prior = keeper ? [leaf, [theme, button]] : [];
        const retained = [...base.slice(0, [icon, button, nav].indexOf(target)), ...kept];
        const interests = fixed || target === icon ? prior : target === button ? [leaf] :
            [...(keeper ? prior : [leaf]), [nav, button]];
        if (keeper) attempt('keeper');
        attempt('root', target === nav ? failed : 'fixture.dependency_unavailable');
        if (target !== nav) check(phase('settled').find(e => e.tag === target).diagnostics, [failed]);
        check(all('failure'), [['failure', target]]);
        state(s.before, keeper ? retained : [], kept, owners, prior);
        check(s.defining.local, [...base, nav, theme].filter(t => retained.includes(t) || t === target));
        check(s.defining.logical, target === nav ? [nav, ...kept] : kept);
        check(s.defining.owners, target === nav ? [...owners, 'root'] : owners);
        check(s.defining.definitions, s.failed.definitions);
        check(s.defining.styles, s.before.styles);
        if (fixed) check(s.defining.edges, prior);
        check(s.failed.definitions.filter(([tag]) => s.before.local.includes(tag)), s.before.definitions);
        state(s.failed, retained, kept, owners, interests);
        check(s.failed.styles, s.before.styles);
        check(s.failed.glyphs, s.before.glyphs);
        if (fixed) {
            attempt('retry');
            totals.retries++;
        } else {
            if (interests.length > prior.length) totals.controlLeakingBranches++;
            attempt('retry', null, false);
            stable(s.failed, s.retried);
            totals.controlUnsuccessfulRetries++;
            attempt('replacement');
        }
        const restored = fixed ? 'root' : 'replacement';
        attempt('duplicate', duplicate);
        if (fixed) totals.duplicates++;
        const active = [...base, nav, ...kept];
        // A retained button keeps its original icon edge. A failed button
        // in the control leaks that edge and the replacement adds another.
        const edges = [...interests, [nav, button]];
        if (!keeper && (fixed || target !== nav)) edges.push(leaf);
        state(f, active, [nav, ...kept], [...owners, restored], edges);
        if (fixed) state(s.retried, active, [nav, ...kept], [...owners, restored], edges);
        check(f.definitions.filter(([tag]) => retained.includes(tag)), s.failed.definitions);
        stable(s.restored, f);
        rendered(f, keeper ? 'keeper' : restored, keeper ? 2 : 1);
        if (keeper) {
            check(f.styles, s.before.styles);
            check(f.glyphs.slice(0, 1), s.before.glyphs);
        }
    } else {
        const shared = group === 'shared';
        const gate = shared ? button : icon;
        const url = 'http://127.0.0.1/node_modules/@epa-wg/cem-components/src/components/' + gate + '/' + gate + '.xhtml';
        const requests = all('request').filter(([, path]) => path === url).map(([, , promise]) => promise);
        const retry = !shared && name !== 'queued' && fixed;
        check(all('hold'), [['hold', gate]]);
        check(all('return'), [['return', gate]]);
        check(all('parsed'), [['parsed', requests[0]]]);
        const returned = events.indexOf(all('return')[0]);
        assert.ok(events.indexOf(all('hold')[0]) < returned && returned < events.indexOf(all('parsed')[0]), id);
        if (name !== 'keep') assert.ok(events.indexOf(all('early')[0]) < returned, id);
        check(requests.length, shared || retry ? 2 : 1);
        check(new Set(requests).size, retry ? 2 : 1);
        check(all('read').filter(([, path]) => path === url).length, retry ? 2 : 1);
        check(all('early'), name === 'keep' ? [] : [['early', fixed]]);
        state(s.held);
        stable(s.held, s.cancelled);
        rendered(s.held, null, 0);
        if (!retry) assert.ok(all('defined').every(e => events.indexOf(e) > returned), id);
        if (shared) {
            const roots = [], owners = [];
            for (const [label, tag] of [['first', nav], ['second', theme]]) {
                const removed = name === 'both' || name === label;
                attempt(label, fixed && removed ? cancelled : null);
                if (removed && !fixed) totals.controlStaleAccepts++;
                if (!removed || !fixed) {
                    roots.push(tag);
                    owners.push(label);
                }
            }
            if (roots.length) state(f, [...base, ...roots], roots, owners, [leaf, ...roots.map(tag => [tag, button])]);
            else state(f);
            rendered(f, name === 'both' ? null : name === 'first' ? 'second' : 'first', roots.length ? 1 : 0);
        } else {
            state(f, base, [button], ['first'], [leaf]);
            rendered(f, 'first');
            if (name === 'queued') {
                check(phase('reserve').filter(e => e.tag === button).map(e => e.queued), [false, true]);
                check(phase('source').filter(e => e.tag === button).length, 2);
                attempt('first');
                attempt('second', fixed ? cancelled : duplicate);
            } else {
                attempt('first', fixed ? cancelled : null);
                if (retry) {
                    attempt('retry');
                    check(all('fresh'), [['fresh', true]]);
                    assert.ok(events.indexOf(all('fresh')[0]) < events.indexOf(all('return')[0]), id);
                    check(all('request').filter(([, path]) => path === './components.xhtml').length, name === 'source' ? 1 : 0);
                    check(s.fresh, s.returned);
                    check(s.fresh, f);
                    totals.fresh++;
                } else totals.controlStaleAccepts++;
            }
        }
        totals.cancelled += expected.filter(t => t.codes?.includes(cancelled)).length;
    }
    check(attempts, expected);
    check(f.traceLength, trace.length);
    check(sorted(all('defined').map(([, tag]) => tag)), sorted(f.local));
    check(sorted(phase('publish').map(e => e.tag)), sorted(f.local));
    check(sorted(phase('handle').map(e => [e.from, e.tag])), sorted(f.edges));
}

for (const engine of ['chromium', 'firefox']) for (const test of cases) {
    const name = key(engine, 'candidate', test);
    for (const [directory, variant] of [[control, 'guarded'], [candidate, fixture]]) {
        id = variant + ' ' + name;
        const row = JSON.parse(await readFile(join(directory, name + '.json'), 'utf8'));
        assert.ok(row.version, id);
        versions[engine] ??= row.version;
        check([row.engine, row.version, row.mode, row.test, row.errors, row.result.variant],
            [engine, versions[engine], 'candidate', test, [], variant]);
        audit(row, variant === fixture);
    }
    totals.pairs++;
}
console.log(JSON.stringify({ versions, totals }, null, 2));
