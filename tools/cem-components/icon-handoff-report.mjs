// Verify actual styles, placement owners and dependency sets at each step.
// Independently require one trace transition per acquired or released edge.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases, key } from './icon-handoff-cases.mjs';

const [control, candidate] = process.argv.slice(2);
const icon = 'cem-icon', button = 'cem-icon-button', nav = 'cem-nav', theme = 'cem-theme-switch';
const leaf = [button, icon], branch = [nav, button], sibling = [theme, button];
const totals = { pairs: 0, samples: 0, releases: 0, duplicates: 0, pending: 0, remounts: 0,
    controlRetainedAtLastRelease: 0, controlOrderChanges: 0, controlLateDefinitions: 0, controlAuthority: 0 };
const versions = {};
const sorted = list => [...list].sort();
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);

function audit({ test, trace, result }, fixed) {
    const { group, name } = test;
    const { samples, events, attempts } = result;
    const sequence = [], calls = [];
    const direct = ['detached', 'replacement'].includes(name);
    const constructors = new Map();
    let identity, glyph, cursor = 0, previous = [];
    function register(...keys) {
        for (const key of keys) {
            const duplicate = key === 'duplicate';
            calls.push({ key, started: true, codes: duplicate ? ['cem-element.registry_same_scope_duplicate'] : [],
                owned: !duplicate });
            if (duplicate && fixed) totals.duplicates++;
        }
    }
    function step(key, tags, explicit, interests, anchor, iconAnchor = anchor, reverse = false) {
        sequence.push(key);
        const s = samples[key];
        assert.ok(s, id + ' missing ' + key);
        if (fixed) totals.samples++;
        check(s.defined.map(([tag]) => tag), tags);
        for (const [tag, ctor] of s.defined) {
            assert.ok(ctor, id);
            if (!constructors.has(tag)) constructors.set(tag, ctor);
            check(ctor, constructors.get(tag));
        }
        check(new Set(constructors.values()).size, constructors.size);
        check(s.explicit, explicit);
        // The earlier fixture accumulated interests even across disconnected gaps.
        const active = fixed ? interests : [...new Set([...previous, ...interests])];
        check(sorted(s.edges), sorted(active));
        const changes = trace.slice(cursor, s.traceLength).filter(e => ['handle', 'release'].includes(e.phase));
        const delta = (before, after, kind) => after.filter(e => !before.includes(e)).map(e => [kind, ...e]);
        check(sorted(changes.map(e => [e.phase, e.from, e.tag])),
            sorted([...delta(previous, active, 'handle'), ...delta(active, previous, 'release')]));
        totals.releases += changes.filter(e => e.phase === 'release').length;
        cursor = s.traceLength;
        previous = active;
        if (anchor === undefined) {
            check([s.styles, s.order, s.glyphs], [[], [], []]);
            return;
        }
        const original = s.styles.map(style => style.slice(0, 3));
        identity ??= original;
        check(original, identity);
        check(identity.map(([tag]) => tag), [button, icon]);
        for (const column of [1, 2]) {
            check(new Set(identity.map(row => row[column])).size, 2);
            assert.ok(identity.every(row => row[column]), id);
        }
        check(s.styles.map(style => style.slice(3)), [anchor, iconAnchor].map(label => [label, !!label, !label]));
        const mounted = [button, icon].filter(tag => tag === button ? anchor : iconAnchor);
        if (reverse && !fixed && anchor && anchor === iconAnchor) totals.controlOrderChanges++;
        check(s.order, (reverse && !fixed) || (anchor && anchor !== iconAnchor) ? mounted.reverse() : mounted);
        glyph ??= s.glyphs;
        check(glyph.map(([, text]) => text), ['◐']);
        check(s.glyphs, glyph);
    }
    const base = [icon, button], first = [...base, nav], all = [...first, theme];
    const chain = [leaf, branch], both = [...chain, sibling];
    if (group === 'pending') {
        const disposed = name === 'dispose';
        check(events, [['hold'], ['early', fixed], ['return'], ['parsed']]);
        const call = { key: 'button', started: true, codes: fixed ? ['fixture.dependency_cancelled'] : [], owned: false };
        if (!fixed) call.error = disposed ? ['CemDeclarationScopeError', 'the logical CEM declaration scope is disposed']
            : ['Error', 'stale requester'];
        calls.push(call);
        step('held', [], [], []);
        const late = !fixed && !disposed;
        step('late', late ? [icon] : [], [], []);
        if (late) totals.controlLateDefinitions++;
        if (fixed) {
            totals.pending++;
            check(samples.late, samples.held);
        }
        if (!disposed) {
            register('retry');
            step('retry', base, ['button'], [leaf], 'button');
        }
    } else if (group === 'boundary') {
        const disposed = name === 'dispose', revoked = name === 'revoked', shared = name === 'shared';
        const authority = revoked || name === 'application';
        const bypass = !fixed && authority;
        if (bypass) totals.controlAuthority++;
        const tags = disposed || shared ? all : first;
        check(events, revoked ? [nav, button, icon].map(tag => ['hop',
            '/node_modules/@epa-wg/cem-components/src/components/' + tag + '/' + tag + '.xhtml', 'omit']) : []);
        register('nav');
        if (disposed || shared) register('theme');
        step('initial', tags, disposed || shared ? ['nav', 'theme'] : ['nav'], disposed || shared ? both : chain, 'nav');
        function reject(key) {
            if (bypass) return register(key);
            const code = disposed ? 'cem-element.scope_disposed' : authority ? 'fixture.dependency_authority'
                : 'cem-element.registry_unavailable';
            // The loader retains the owner record. Its current eligibility is checked separately.
            calls.push({ key, started: false, codes: [code], owned: true });
        }
        for (const key of ['changed', 'invalid']) {
            if (key === 'invalid') reject(key);
            const owner = shared ? 'theme' : bypass ? 'nav' : null;
            step(key, tags, owner ? [owner] : [], shared ? [leaf, sibling] : [], owner, owner, shared);
        }
        if (disposed || revoked) {
            step('removed', tags, [], [], null);
            reject('rejoin');
            const owner = bypass ? 'nav' : null;
            step('rejoin', tags, owner ? [owner] : [], [], owner, owner, bypass);
        } else {
            register('restored');
            // Reacquired interests follow the surviving borrower in the set.
            // The control never released navigation and retains its old position.
            const anchor = shared && fixed ? 'theme' : 'nav';
            step('restored', tags, shared ? ['nav', 'theme'] : ['nav'], shared ? both : chain,
                anchor, anchor, !bypass);
        }
    } else {
        check(events, []);
        const early = name === 'early', detached = name === 'detached', independent = name === 'independent';
        const borrowed = name === 'borrowed';
        if (early) register('button');
        register('first');
        if (detached) {
            step('reserved', base, [], fixed ? [] : [leaf]);
            register('duplicate', 'mount');
        }
        const initial = early ? 'button' : 'first';
        step('initial', direct ? base : first, early ? ['button', 'first'] : ['first'], direct ? [leaf] : chain, initial);
        if (direct) {
            step('gap', base, [], [], null);
            const owner = detached ? 'first' : 'button';
            register(detached ? 'mount-again' : 'button');
            step('remount', base, [owner], [leaf], owner);
            if (!detached) {
                register('rejoin');
                step('both', base, ['button'], [leaf], 'button');
                step('original', base, ['first'], [leaf], 'first');
                register('duplicate');
            }
        } else {
            register('theme');
            const roots = ['first', 'theme'];
            step('shared', all, early ? ['button', ...roots] : roots, both, initial);
            if (name === 'late' || borrowed || independent) {
                register('button');
                step('explicit', all, ['button', ...roots], both, 'button');
            }
            if (independent) {
                register('icon');
                step('independent', all, ['icon', 'button', ...roots], both, 'button', 'icon');
            }
            if (name === 'late' || borrowed) step('fallback', all, roots, both, 'first');
            if (borrowed) {
                register('replacement', 'rejoin', 'duplicate');
                for (const key of ['replacement', 'both']) step(key, all, ['replacement', ...roots], both, 'replacement');
                step('original', all, ['button', ...roots], both, 'button');
                step('fallback-again', all, roots, both, 'first');
            }
            const retains = early || independent;
            const rest = independent ? ['icon', 'button'] : early ? ['button'] : [];
            const owner = retains ? 'button' : 'theme';
            step('handoff', all, [...rest, 'theme'], [leaf, sibling], owner, independent ? 'icon' : owner, !retains);
            step('last-root', all, rest, retains ? [leaf] : [], retains ? 'button' : null,
                independent ? 'icon' : early ? 'button' : null);
            if (retains) step('no-button', all, independent ? ['icon'] : [], [], null, independent ? 'icon' : null);
        }
        step('released', direct ? base : all, [], [], null);
        if (!fixed && samples.released.edges.length) totals.controlRetainedAtLastRelease++;
        register('return', 'repeat');
        step('returned', direct ? base : all, ['first'], direct ? [leaf] : chain, 'first', 'first', !direct);
        if (fixed) totals.remounts++;
    }
    check(attempts, calls);
    check(Object.keys(samples), sequence);
    check(trace.length, cursor);
}

for (const engine of ['chromium', 'firefox']) for (const test of cases) {
    const name = key(engine, 'candidate', test);
    for (const [directory, variant] of [[control, 'lifecycle'], [candidate, 'handoff']]) {
        id = variant + ' ' + name;
        const row = JSON.parse(await readFile(join(directory, name + '.json'), 'utf8'));
        assert.ok(row.version, id);
        versions[engine] ??= row.version;
        check([row.engine, row.version, row.mode, row.test, row.errors, row.result.variant],
            [engine, versions[engine], 'candidate', test, [], variant]);
        audit(row, variant === 'handoff');
    }
    totals.pairs++;
}
console.log(JSON.stringify({ versions, totals }, null, 2));
