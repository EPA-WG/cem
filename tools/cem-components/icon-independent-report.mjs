// Audit the live DOM and transport independently. Raw startup skips are
// measured separately from keyboard entry after the first native render.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cases } from './icon-independent-cases.mjs';
import { startupCases } from './icon-startup-cases.mjs';
import { compareFirstTabs, firstTab } from './icon-startup-report.mjs';
import { key, fallbackPath } from './icon-loading-cases.mjs';
import { button, icon, source } from './icon-source-cases.mjs';

const directory = process.argv[2];
const unicode = process.argv[3] === '--unicode';
const suite = unicode ? (await import('./icon-unicode-cases.mjs')).cases : cases;
const startup = process.argv[4] === '--startup';
const observations = [];
const versions = {};
const totals = { pairs: 0, matchedSizes: 0, duplicateRefusals: 0, lateFirstClaims: 0, denied: 0,
    preloadedDenied: 0, heldFocus: 0, fallbackAfterFailure: 0, tooltipEscapes: 0, trustedClicks: 0 };
const counts = () => ({ earlySkips: 0, slowSkips: [], slowVisible: 0, slowZero: 0, heldVisible: 0,
    heldZero: 0, zeroDuringRender: 0, reusedAfterDenial: 0 });
const outcomes = { packed: counts(), candidate: counts() };
const duplicate = 'cem-element.registry_same_scope_duplicate';
const failed = 'cem-element.src_load_failed';
let id;
const check = (actual, expected) => assert.deepEqual(actual, expected, id);
const positive = size => Array.isArray(size) && size.length === 2 && size.every(n => n > 0);
const delayed = policy => ['held', 'slow', 'early'].includes(policy);
const preloaded = policy => ['preloaded', 'refused'].includes(policy);
const denied = policy => ['denied', 'refused'].includes(policy);
const unavailable = policy => policy === 'missing' || denied(policy);
const application = policy => preloaded(policy) || ['allowed', 'denied'].includes(policy);

function reads({ mode, test, result, trace }) {
    const { path, iconPath, policy, kind } = test;
    const { transport, attempts, events, declarations, samples, mainTransport } = result;
    const packed = mode === 'packed';
    const paths = [path, iconPath];
    if (packed && unavailable(policy)) paths.push(fallbackPath);
    const records = paths.map((url, i) => {
        const record = { path: url, authorizedTransport: application(policy) };
        if (!i || !unavailable(policy)) record.resolved = url;
        else record.error = denied(policy) ? ['NotAllowedError', 'Application network operation denied']
            : ['Error', 'HTTP 404 for http://127.0.0.1' + url];
        return record;
    });
    const prior = url => records.unshift({ path: url, authorizedTransport: false, resolved: url });
    if (preloaded(policy)) prior(iconPath);
    if (kind === 'projected') prior(source('cem-tooltip'));
    check(attempts, records);
    const permitted = denied(policy) ? [path] : paths;
    const expected = [];
    for (const url of permitted) {
        expected.push(['request', url]);
        if (delayed(policy) && url === (policy === 'early' ? path : iconPath)) {
            expected.push(['hold', url]);
            for (const [stage, s] of Object.entries(samples)) {
                if (startup && stage.startsWith('pending')) {
                    // Input can precede the icon request. Its response must
                    // still be gated until after the entire pending route.
                    assert.ok(Number.isInteger(s.transportLength) && s.transportLength >= 2
                        && s.transportLength <= expected.length, id);
                } else if (stage === 'held' || stage.startsWith('pending')) check(s.transportLength, expected.length);
            }
            expected.push(['release', url]);
        }
        expected.push(['response', url, policy === 'missing' && url !== path ? 404 : 200]);
    }
    check(events.filter(e => e[0] === 'hop'), application(policy) ? permitted.map(url => ['hop', url, 'GET', 'omit']) : []);
    check(samples.settled.transportLength, expected.length);
    if (!packed) {
        check(mainTransport, expected.length);
        // Challenges occur after the measurements. Application reads still
        // require grants even for an explicit duplicate or an existing icon.
        if (kind === 'link') {
            // Fragment navigation changed document.baseURI, part of the
            // source cache key. Each challenged URL is fetched once again.
            check(samples.next.hash, '#destination');
            expected.push(...expected.slice(0, unavailable(policy) ? 2 : expected.length));
        } else if (application(policy)) {
            const extra = [path];
            if (!denied(policy)) extra.push(...(preloaded(policy) ? [iconPath] : [iconPath, iconPath]));
            for (const url of extra) expected.push(['request', url], ['response', url, 200]);
        }
    }
    check(transport, expected);
    check(result.hostDiagnostics, []);
    const root = [button, true, !packed && unavailable(policy) ? ['fixture.dependency_unavailable'] : []];
    if (packed) {
        const codes = unavailable(policy) ? [failed] : preloaded(policy) ? [duplicate] : [];
        check(declarations, [[icon, !codes.length, codes], root]);
        return;
    }
    check(declarations, [root]);
    const phase = name => trace.filter(e => e.phase === name);
    check(phase('settled').map(e => [e.tag, e.diagnostics]), [[icon, unavailable(policy) ? [failed] : []]]);
    check(phase('enhance').map(e => e.tag), unavailable(policy) ? [] : [button]);
    check(phase('handle').map(e => [e.from, e.tag]), unavailable(policy) ? [] : [[button, icon]]);
    const order = trace.findIndex(e => e.phase === 'publish' && e.tag === button);
    assert.ok(order >= 0 && order < trace.findIndex(e => e.phase === 'reserve' && e.kind === 'automatic'), id);
    if (denied(policy)) totals.denied++;
    if (policy === 'refused') totals.preloadedDenied++;
    const challenges = [[button, false, [duplicate]]];
    if (policy === 'refused') challenges.push([icon, false, [failed]]);
    if (!unavailable(policy)) {
        if (!preloaded(policy)) {
            challenges.push([icon, true, []]);
            totals.lateFirstClaims++;
        }
        challenges.push([icon, false, [duplicate]]);
    }
    check(result.duplicate.requests, challenges);
    totals.duplicateRefusals += challenges.filter(([, , codes]) => codes.includes(duplicate)).length;
    const after = result.duplicate.after;
    for (const field of ['id', 'size', 'glyph', 'visibleText', 'embedded', 'defined']) check(after[field], samples.next[field]);
    const identities = state => state.styles.map(([node, , key]) => [node, key]).sort();
    check(identities(after), identities(samples.next));
}

// Compare the literal with a successfully loaded packed glyph of the
// same profile, even when the current read is missing or denied.
const references = new Map();
function checkLiteral({ engine, mode, test, result }, identity, loaded) {
    const { samples, events, frames, duplicate } = result;
    const packed = mode === 'packed';
    const profile = engine + '-' + test.profile;
    if (packed && test.policy === 'normal') references.set(profile, samples.ready);
    const reference = references.get(profile);
    const eligible = !packed && !test.excluded;
    const sameSize = (actual, expected) => assert.ok(positive(actual)
        && actual.every((n, i) => Math.abs(n - expected[i]) < 0.01), id);
    function measure(node, size, glyphs, source) {
        check(node, identity);
        if (!source) {
            // An explicit control height survives an empty packed icon.
            check([size, glyphs], [[0, test.size ? reference.size[1] : 0], []]);
            return;
        }
        check(glyphs.length, 1);
        const [glyph] = glyphs;
        check([glyph.source, glyph.hidden, glyph.text, glyph.font],
            [source, true, test.image, reference.glyphFont]);
        assert.ok(glyph.color && glyph.color !== 'rgba(0, 0, 0, 0)', id);
        sameSize(size, reference.size);
        sameSize(glyph.size, reference.glyphSize);
    }
    const settled = loaded ? 'icon' : eligible ? 'literal' : null;
    const pending = eligible ? 'literal' : null;
    for (const [stage, state] of Object.entries(samples)) {
        if (!state.id) continue;
        const source = stage === 'held' || stage.startsWith('pending') ? pending : settled;
        check([state.named, state.label, state.literal], [1, 'Inspect', eligible]);
        check(state.text, source ? test.image : '');
        check(state.iconLabel, source === 'icon' ? 'Inspect' : undefined);
        check(state.embedded, packed || source === 'icon');
        measure(state.id, state.size, state.visibleGlyphs, source);
    }
    if (packed) return;
    const inserted = events.find(e => e[0] === 'insert')[1];
    check([inserted.label, inserted.literal], ['Inspect', eligible]);
    if (!loaded || test.policy === 'held') check(inserted.embedded, false);
    measure(inserted.id, inserted.size, inserted.visibleGlyphs, pending);
    for (const field of ['visibleGlyphs', 'literal', 'iconLabel', 'label']) check(duplicate.after[field], samples.next[field]);
    const mutations = events.filter(e => e[0] === 'content').map(e => [e[1], e[4], e[6]]);
    for (const observations of [mutations, frames]) {
        assert.ok(observations.length, id);
        let current = pending;
        for (const [node, size, glyphs] of observations) {
            if (loaded && glyphs[0]?.source === 'icon') current = 'icon';
            measure(node, size, glyphs, current);
        }
        check(current, settled);
    }
    if (eligible) {
        totals.visibleFrames = (totals.visibleFrames ?? 0) + frames.length;
        totals.visibleUpdates = (totals.visibleUpdates ?? 0) + mutations.length;
        check(mutations[0][2][0].source, 'literal');
    } else totals.excluded = (totals.excluded ?? 0) + 1;
}

function keyboard(row) {
    const { mode, test, result } = row;
    const { policy, profile, kind } = test;
    const packed = mode === 'packed', count = outcomes[mode];
    const { samples: s, events, forced, zone, density } = result;
    const projected = kind === 'projected', link = kind === 'link';
    const text = ['precedence', 'distinct'].includes(profile) ? 'Details' : 'Inspect';
    const loaded = !unavailable(policy) || (packed && policy === 'refused');
    check([forced, zone, density], [profile === 'forced', '0px', 'super-compact']);
    check([s.before.active, s.before.id], ['before', null]);
    const inserted = events.filter(e => e[0] === 'insert');
    check(inserted.length, 1);
    const identity = inserted[0][1].id;
    const content = events.filter(e => e[0] === 'content');
    assert.ok(identity && content.length, id);
    if (content.some(e => !positive(e[4]))) count.zeroDuringRender++;
    if (unicode) checkLiteral(row, identity, loaded);
    else if (!packed) {
        check(inserted[0][1].visibleText, [text]);
        for (const [, node, , , size, runs] of content) {
            check([node, runs], [identity, [text]]);
            assert.ok(positive(size), id);
        }
        for (const state of Object.values(s)) if (state.id) {
            check([state.id, state.visibleText], [identity, [text]]);
            assert.ok(positive(state.size), id);
            if (unavailable(policy)) check([state.embedded, state.glyphSize], [false, null]);
        }
    }
    const trusted = events.filter(e => ['click', 'focusin', 'keydown', 'keyup'].includes(e[0]));
    assert.ok(trusted.every(e => e[3]), id);
    const stages = ['before'];
    let clicks = 0;
    const mark = stage => events.findIndex(e => e[0] === 'stage' && e[1] === stage);
    function advance(stage) {
        const from = mark(stages.at(-1)), to = mark(stage);
        assert.ok(from >= 0 && to > from, id);
        stages.push(stage);
        return events.slice(from + 1, to);
    }
    function exercise(stage, glyph) {
        const route = advance(stage), state = s[stage];
        check(route.filter(e => e[0] === 'keydown').map(e => e.slice(1, 3)), [['before', 'Tab']]);
        const focus = route.find(e => e[0] === 'focusin');
        assert.ok(focus, id);
        check(focus[1], state.active);
        if (stage === 'pending' && state.active === 'after') {
            assert.ok(policy === 'early' || policy === 'slow', id);
            check(focus[4], null);
            if (policy === 'early') count.earlySkips++;
            else count.slowSkips.push(id);
            return;
        }
        assert.ok(stage !== 'pending' || policy !== 'early', id);
        check([state.active, state.element, state.focusVisible, state.id, state.named],
            ['control', link ? 'a' : 'button', true, identity, 1]);
        check([focus[4], focus[5]], [identity, state.size]);
        const visible = glyph || (!packed && !test.excluded) || projected;
        if (unicode) check(state.visibleText, visible && !glyph ? [test.image] : []);
        else check(state.visibleText, visible ? [text] : []);
        if (visible) assert.ok(positive(state.size), id);
        else if (!unicode) check(state.size, [0, 0]);
        check(state.label, profile === 'projected' ? null : 'Inspect');
        check(state.embedded, packed || glyph);
        if (glyph) {
            check(state.glyph, unicode ? test.image : '◐');
            assert.ok(positive(state.glyphSize), id);
            if (projected || forced) check([state.iconSize, state.glyphFont], ['1.5rem', '24px']);
        } else check(state.glyphSize, null);
        if (forced) assert.ok(state.outline[0] === 'solid' && parseFloat(state.outline[1]) > 0
            && state.outline[2] !== 'rgba(0, 0, 0, 0)', id);
        if (stage === 'pending') count[policy + (visible ? 'Visible' : 'Zero')]++;
        if (projected) {
            check([state.description, state.tooltip], [true, ['Opens details', true]]);
            const escape = stage + '-escape';
            check(advance(escape).filter(e => e[0] === 'keydown').map(e => e[2]), ['Escape']);
            check([s[escape].active, s[escape].tooltip], ['control', ['Opens details', false]]);
            if (!packed) totals.tooltipEscapes++;
        }
        for (const key of link ? ['enter'] : ['enter', 'space']) {
            const after = stage + '-' + key, value = key === 'enter' ? 'Enter' : ' ';
            const action = advance(after).filter(e => ['keydown', 'keyup', 'click'].includes(e[0]));
            check(action.map(e => [e[0], e[2]]), key === 'enter'
                ? [['keydown', value], ['click', null], ['keyup', value]]
                : [['keydown', value], ['keyup', value], ['click', null]]);
            if (link) {
                check(action.find(e => e[0] === 'click').slice(1, 5), ['control', null, true, identity]);
                check([s[after].id, s[after].hash, s[after].active], [identity, '#destination', 'body']);
            } else {
                assert.ok(action.every(e => e[1] === 'control' && e[4] === identity), id);
                check([s[after].id, s[after].active], [identity, 'control']);
            }
            clicks++;
        }
    }
    if (delayed(policy)) {
        if (startup) observations.push(firstTab(row, id));
        else {
            advance('held');
            check(s.held.active, 'before');
        }
        exercise('pending', false);
    }
    const settling = advance('settled');
    check(s.settled.active, s['pending-enter']?.active ?? s.pending?.active ?? 'before');
    if (s.pending?.active === 'control') {
        check(s.settled.id, identity);
        check(settling.filter(e => e[0] === 'focusin'), []);
        if (!packed && policy === 'held' && !link) totals.heldFocus++;
    }
    if (delayed(policy)) {
        advance('reverse');
        check(s.reverse.active, 'before');
    }
    exercise('ready', loaded);
    advance('next');
    // The fragment target follows the last sentinel, so Tab wraps.
    check(s.next.active, link ? 'before' : 'after');
    check(events.filter(e => e[0] === 'click').length, clicks);
    check(Object.keys(s), stages);
    if (!packed) {
        totals.trustedClicks += clicks;
        if (unicode && !test.excluded) totals.literalProfileClicks = (totals.literalProfileClicks ?? 0) + clicks;
        if (!loaded && !test.excluded) totals.fallbackAfterFailure++;
    } else if (policy === 'refused' && s.ready.glyph) count.reusedAfterDenial++;
}

for (const engine of ['chromium', 'firefox']) for (const test of startup ? startupCases(suite) : suite) {
    const pair = [];
    for (const mode of ['packed', 'candidate']) {
        id = key(engine, mode, test);
        const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        versions[engine] ??= row.version;
        check([row.engine, row.version, row.test, row.mode, row.errors], [engine, versions[engine], test, mode, []]);
        reads(row);
        keyboard(row);
        pair.push(row.result.samples.ready);
    }
    if (!unavailable(test.policy)) {
        const [packed, candidate] = pair;
        for (const field of ['text', 'label', 'glyph', 'description', 'tooltip', 'visibleText']) check(candidate[field], packed[field]);
        for (const field of ['size', 'glyphSize']) assert.ok(candidate[field].every((n, i) => Math.abs(n - packed[field][i]) < 0.01), id);
        totals.matchedSizes++;
    }
    totals.pairs++;
}
console.log(JSON.stringify({ versions, totals, outcomes, ...(startup ? { pairsByOutcome: compareFirstTabs(observations), observations } : {}) }, null, 2));
