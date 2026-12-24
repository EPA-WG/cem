// Compare the original Tab observations with separately instrumented loads.
// Stage offsets are relative to the first observation of the index anchor.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { declareOuterIcon, reduceSliderMatrix } from './slider-startup-probes.mjs';

function one(events, description) {
    assert.equal(events.length, 1, description);
    return events[0];
}

function stages(row, index, button, first, second) {
    const { events, origin } = row.timing;
    assert.ok(row.driver.waiting <= row.driver.first && row.driver.first <= row.driver.second);
    const trigger = events.filter(e => e.tag === 'cem-icon-button' && e.part === 'trigger' && e.parent === 'cem-theme-switch');
    assert.equal(new Set(trigger.map(e => e.id)).size, 1);
    const phase = name => one(trigger.filter(e => e.phase === name), name);
    const request = events.filter(e => e.tag === 'cem-icon-button' && e.phase === 'lookup');
    assert.equal(request.length, 3);
    assert.equal(new Set(request.map(e => e.key)).size, 3);
    assert.ok(request.every(e => !e.cached && !e.leased));
    const loads = request.map(r => one(events.filter(e => e.phase === 'load' && e.id === r.id), 'load'));
    assert.equal(new Set(loads.map(e => e.candidate)).size, 1);
    assert.equal(loads[1].parent, 'cem-gallery-page');
    assert.ok(row.trace.resources.some(e => e.name === loads[0].candidate));
    const nested = one(loads.filter(e => e.parent === 'cem-theme-switch'), 'nested load');
    const parsed = one(events.filter(e => e.phase === 'parsed' && e.id === nested.id), 'parsed');
    const job = phase('style-job');
    assert.equal(job.action, 'begin');
    const result = phase('style-result');
    assert.equal(result.jobId, job.jobId);
    assert.equal(result.status, 'ready');
    const ready = trigger.find(e => e.phase === 'styles-ready');
    assert.equal(ready.status, 'ready');
    const schedule = events.filter(e => e.phase === 'schedule');
    const mark = (jobId, operation, kind) =>
        one(schedule.filter(e => e.jobId === jobId && e.operation === operation && e.kind === kind), operation + ' ' + kind);
    const queued = mark(job.jobId, 'stylesheet', 'enqueue');
    const dispatched = mark(job.jobId, 'stylesheet', 'dispatch');
    const timings = {
        // Approximate only. Driver wall time and browser timeOrigin are separate clocks.
        driverFirst: row.driver.first - origin - index, driverSecond: row.driver.second - origin - index,
        firstDelivery: first.at - (row.driver.first - origin), secondDelivery: second.at - (row.driver.second - origin),
        parsed: parsed.at - index, connected: phase('connect').at - index,
        styles: phase('styles').at - index, styleJob: job.at - index,
        styleQueue: queued.at - index, styleDispatch: dispatched.at - index,
        styleReady: ready.at - index, submit: phase('submit').at - index,
        commit: phase('commit').at - index, patched: phase('patched').at - index,
    };
    const order = [phase('connect'), phase('styles'), job, queued, dispatched, result,
        ready, phase('submit'), phase('commit'), phase('patched')].map(e => e.at).concat(button);
    assert.deepEqual(order, order.toSorted((a, b) => a - b));
    const preflight = one(events.filter(e => e.phase === 'preflight' && e.jobId === job.jobId), 'stylesheet preflight');
    const start = mark(preflight.compileId, 'compile', 'enqueue');
    const end = mark(preflight.compileId, 'compile', 'dispatch');
    assert.ok(job.at <= start.at && start.sequence < end.sequence && end.sequence < queued.sequence);
    assert.equal(start.workerSlot, end.workerSlot);
    const ahead = schedule.filter(e => e.workerSlot === start.workerSlot && e.kind === 'dispatch' &&
        e.sequence > start.sequence && e.sequence < end.sequence);
    const prior = ahead.filter(e => e.operation === 'render-diff');
    const alreadyQueued = prior.filter(e => mark(e.jobId, e.operation, 'enqueue').sequence < start.sequence);
    const renders = prior.map(e =>
        one(events.filter(r => r.phase === 'render-job' && r.jobId === e.jobId), 'render owner').tag);
    return { ...timings, compileQueued: start.at - index, compileDispatch: end.at - index,
        compileWait: end.at - start.at, styleWait: ready.at - job.at, afterStyles: button - ready.at,
        jobsAhead: ahead.length, rendersAhead: renders.length, alreadyQueued: alreadyQueued.length,
        tabDuringWait: start.at <= second.at && second.at < end.at,
        owners: Object.fromEntries(Object.entries(Object.groupBy(renders, tag => tag)).map(([tag, list]) => [tag, list.length])) };
}

// The visible index locator gates the first key. Record initial geometry,
// visibility at actual focus and render timing independently.
function iconDetails(row, index, link, next, icon, dom) {
    const events = row.trace.events;
    const probes = row.timing.events.filter(e => e.tag === 'cem-icon');
    const defined = one(probes.filter(e => e.phase === 'defined'), 'browser icon definition');
    assert.equal(defined.id, icon.id);
    const lookup = one(probes.filter(e => e.phase === 'lookup' && e.id === icon.id), 'icon declaration');
    const outer = row.iconSource === 'outer';
    assert.equal(lookup.key.split('\n').at(-1), outer ?
        '@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml' : '../cem-icon/cem-icon.xhtml');
    assert.equal(defined.parent === 'cem-icon-button', !outer);
    assert.ok(icon.at <= defined.at && defined.at <= dom('indexGlyph') && defined.at <= dom('glyph'));
    const frames = events.filter(e => e.type === 'frame' && e.index);
    const visible = frames.find(e => e.index.visible && e.indexHit);
    const ready = events.find(e => e.type === 'ready');
    assert.ok(ready.indexHit && ready.indexGlyph?.visible);
    assert.deepEqual([ready.index.width, ready.index.height], [104.140625, 19]);
    const diagnostics = probes.filter(e => e.phase === 'icon-diagnostics');
    assert.ok(link.trusted && next.trusted);
    assert.ok(row.driver.waiting <= row.timing.origin + index);
    const indexUsable = link.index.visible && link.indexHit && link.indexFocusVisible;
    return { iconSource: row.iconSource, indexWait: row.indexAttached ? 'attached' : 'visible',
        defined: defined.at - index, indexGlyph: dom('indexGlyph') - index,
        indexFirstVisible: visible.at - index, indexInitiallyZero: frames[0].index.width === 0 && frames[0].index.height === 0,
        indexUsable, indexGlyphAtFocus: !!link.indexGlyph?.visible, indexWidth: link.index.width,
        indexHeight: link.index.height, indexFocusTime: link.at - index, secondFocusTime: next.at - index,
        themeBoundAtFocus: next.bound, themeGlyphAtFocus: !!next.glyph?.visible,
        iconDiagnostics: diagnostics.flatMap(e => e.diagnostics.map(([severity, code]) =>
            ({ severity, code, parent: e.parent, at: e.at - index }))) };
}

function review(row) {
    const { events, resources, density, zone, minHeight } = row.trace;
    assert.deepEqual(row.errors, []);
    assert.ok(row.sharedEntry && row.frameReady && row.mode === 'early');
    const dom = name => one(events.filter(e => e.changes?.[name]), name).at;
    const index = dom('index'), button = dom('button');
    const [first, second] = events.filter(e => e.type === 'keydown');
    for (const key of [first, second]) assert.ok(key.trusted && key.key === 'Tab' && !key.shift);
    assert.deepEqual([first.target, second.target], ['body', 'index']);
    const entry = one(events.filter(e => e.type === 'entry'), 'entry');
    const [link, next] = events.filter(e => e.type === 'focusin');
    assert.ok(index <= first.at && first.at <= link.at && link.at <= second.at &&
        second.at <= next.at && next.at <= entry.at);
    assert.deepEqual([link.target, next.target], ['index', entry.active]);
    const route = entry.active === 'trigger' ? 'direct' : !second.button ? 'absent' : second.inert ? 'inert' : 'other';
    if (route === 'absent') assert.ok(second.at <= button);
    if (route === 'direct') assert.ok(second.button && !second.inert && button <= second.at);
    const ready = one(events.filter(e => e.type === 'ready'), 'ready');
    assert.ok(ready.active === entry.active && ready.bound && ready.hit && !ready.inert && ready.glyph.visible);
    assert.deepEqual([density, zone, minHeight, ready.width, ready.button.width, ready.button.height],
        ['super-compact', '0px', '0px', 320, 13.96875, 16]);
    if (route !== 'direct') {
        const recover = one(events.filter(e => e.type === 'recover'), 'recovery');
        assert.ok(entry.active === 'field' && recover.active === 'trigger' && recover.focusVisible);
    }
    const responses = tag => resources.filter(e => e.name.endsWith('/cem-' + tag + '.xhtml'));
    for (const [tag, count] of [['gallery-page', 1], ['theme-switch', 2], ['icon-button', 3], ['dropdown', 2]]) {
        assert.equal(responses(tag).length, count, tag);
        assert.equal(new Set(responses(tag).map(e => e.name)).size, 1);
    }
    const last = responses('icon-button').toSorted((a, b) => b.end - a.end)[0];
    const frame = events.find(e => e.type === 'frame' && e.hit && e.bound && !e.inert && e.glyph?.visible);
    const comparison = {};
    if (row.workload) {
        assert.equal(row.galleryResponses, 1);
        const probes = row.timing.events;
        const sliders = probes.filter(e => e.phase === 'render-job' && e.tag === 'cem-slider');
        const count = row.workload === 'full' ? 28 : 8;
        assert.equal(sliders.length, count);
        assert.equal(new Set(sliders.map(e => e.id)).size, count);
        const icon = one(probes.filter(e => e.phase === 'registration' && e.tag === 'cem-icon' &&
            e.action === 'define-browser-tag'), 'icon definition decision');
        if (row.iconSource) Object.assign(comparison, iconDetails(row, index, link, next, icon, dom));
        const glyph = dom('glyph');
        assert.ok(button <= glyph && icon.at <= glyph && glyph <= frame.at);
        const usable = e => e.bound && e.enabled && !e.inert && e.hit && e.glyph?.visible;
        const outcome = route !== 'direct' ? route :
            next.button.width === 0 && next.button.height === 0 ? 'zero-size' :
            usable(next) && next.focusVisible ? 'usable' : 'incomplete';
        if (route !== 'direct') {
            const reverse = one(events.filter(e => e.type === 'keydown' && e.shift && e.key === 'Tab'), 'reverse');
            assert.ok(reverse.trusted && reverse.target === 'field' && reverse.at >= ready.at);
        }
        assert.ok(ready.focusVisible || route !== 'direct');
        const indexVisibleBeforeFocus = events.some(e => e.type === 'frame' && e.at < link.at && e.index?.visible);
        Object.assign(comparison, { workload: row.workload, position: row.position, outcome,
            indexVisibleBeforeFocus, indexZeroAtFocus: link.index.width === 0 && link.index.height === 0,
            indexVisibleAtReady: ready.index.visible, popup: dom('popup') - index,
            sliders: sliders.length, iconRegistration: icon.at - index, glyph: glyph - index,
            buttonToRegistration: icon.at - button, buttonToGlyph: glyph - button,
            frameMinusTab: frame.at - second.at, navigationToFrame: frame.at, tabBeforeGlyph: second.at < glyph,
            tabBound: second.bound, tabUsable: !!usable(second) });
    }
    return { ...comparison, id: row.id, guarded: row.guarded, route, index, first: first.at - index, second: second.at - index,
        gap: second.at - first.at, child: dom('child') - index, button: button - index, frame: frame.at - index,
        buttonMinusTab: button - second.at, lastResponse: last.end - index, responseDuration: last.end - last.start,
        afterResponse: button - last.end, ...(row.driver && stages(row, index, button, first, second)) };
}

function summary(rows) {
    const stats = {};
    for (const key of Object.keys(rows[0]).filter(k => typeof rows[0][k] === 'number')) {
        const list = rows.map(r => r[key]).sort((a, b) => a - b);
        assert.ok(list.every(Number.isFinite));
        const middle = (list[Math.floor((list.length - 1) / 2)] + list[Math.floor(list.length / 2)]) / 2;
        stats[key] = [list[0], middle, list.at(-1)].map(n => Math.round(n * 10) / 10);
    }
    return { count: rows.length, stats };
}

function pairedSummary(results, byIcon = false) {
    const change = [];
    const measures = byIcon ?
        ['index', 'defined', 'indexFirstVisible', 'indexGlyph', 'driverFirst', 'first', 'second',
            'compileWait', 'button', 'glyph', 'frame', 'navigationToFrame'] :
        ['index', 'compileWait', 'styleReady', 'first', 'second', 'button', 'glyph', 'frame', 'navigationToFrame'];
    for (let i = 0; i < results.length; i += 2) {
        const [baseline, candidate] = results.slice(i, i + 2);
        if (byIcon) assert.deepEqual([baseline.iconSource, candidate.iconSource], ['nested', 'outer']);
        else assert.deepEqual([baseline.workload, candidate.workload], ['full', 'reduced']);
        change.push(Object.fromEntries(measures.map(key => [key, candidate[key] - baseline[key]])));
    }
    const count = predicate => change.filter(predicate).length;
    if (byIcon) {
        return { outerMinusNested: summary(change), laterFirst: count(d => d.first > 0),
            laterSecond: count(d => d.second > 0), earlierFrame: count(d => d.frame < 0),
            earlierFromNavigation: count(d => d.navigationToFrame < 0) };
    }
    return { reducedMinusFull: summary(change), fasterQueue: count(d => d.compileWait < 0),
        laterSecondTab: count(d => d.second > 0), earlierButton: count(d => d.button < 0),
        earlierFrame: count(d => d.frame < 0), earlierFromNavigation: count(d => d.navigationToFrame < 0) };
}

const compareIcon = process.argv[2] === '--compare-icon';
const indexAttached = compareIcon && process.argv[3] === '--index-attached';
const compare = compareIcon || process.argv[2] === '--compare-sliders';
const directories = process.argv.slice(indexAttached ? 4 : compare ? 3 : 2);
assert.ok(directories.length && new Set(directories).size === directories.length);
if (compare) assert.equal(directories.length, 2, 'Supply plain and guarded batches in that order');
const results = [];
let source;
for (const [arm, directory] of directories.entries()) {
    if (compare) {
        const full = await readFile(join(directory, 'full.html'), 'utf8');
        source ??= full;
        assert.equal(full, source);
        const reduced = reduceSliderMatrix(full);
        assert.equal(await readFile(join(directory, 'reduced.html'), 'utf8'), reduced);
        if (compareIcon) {
            assert.equal(await readFile(join(directory, 'full-outer.html'), 'utf8'), declareOuterIcon(full));
            assert.equal(await readFile(join(directory, 'reduced-outer.html'), 'utf8'), declareOuterIcon(reduced));
        }
    }
    let guard;
    for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= (compareIcon ? 4 : 8); i++) {
        for (const workload of compare ? ['full', 'reduced'] : [undefined]) {
            const pair = [];
            for (const iconSource of compareIcon ? ['nested', 'outer'] : [undefined]) {
                const id = ['early', pointer, i, workload, iconSource].filter(Boolean).join('-');
                const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
                guard ??= row.guarded;
                assert.equal(row.guarded, guard);
                assert.equal(row.workload, workload);
                assert.equal(row.iconSource, iconSource);
                assert.equal(!!row.indexAttached, indexAttached);
                if (compare) {
                    assert.equal(row.guarded, arm === 1);
                    const first = compareIcon ? (i <= 2 ? 'nested' : 'outer') : (i % 2 ? 'full' : 'reduced');
                    assert.equal(row.position, (iconSource ?? workload) === first ? 0 : 1);
                }
                assert.equal(row.id, id);
                assert.equal(row.pointer, pointer);
                assert.equal(row.version, results[0]?.version ?? row.version);
                assert.equal(!!row.driver, !!row.timing);
                results.push({ directory, version: row.version, ...review(row) });
                if (compareIcon) pair[row.position] = row.driver;
            }
            if (compareIcon) assert.ok(pair[0].second < pair[1].waiting);
        }
    }
}
const groups = Object.groupBy(results, r => compare ?
    [r.guarded ? 'guarded' : 'plain', r.workload, r.iconSource].filter(Boolean).join('-') :
    r.route + (r.styleJob === undefined ? '-saved' : '-instrumented'));
const summaries = {};
for (const [name, rows] of Object.entries(groups)) {
    summaries[name] = summary(rows);
    if (compare) {
        const outcomes = Object.groupBy(rows, r => r.outcome);
        summaries[name].outcomes = Object.fromEntries(Object.entries(outcomes).map(([key, list]) => [key, list.length]));
        summaries[name].zeroSizeIndexVisits = rows.filter(r => r.indexZeroAtFocus).length;
        if (compareIcon) {
            summaries[name].initiallyZero = rows.filter(r => r.indexInitiallyZero).length;
            summaries[name].usableIndex = rows.filter(r => r.indexUsable).length;
            summaries[name].bothUsable = rows.filter(r => r.indexUsable && r.outcome === 'usable').length;
            summaries[name].withDiagnostics = rows.filter(r => r.iconDiagnostics.length).length;
        }
    }
}
let pairs;
if (compareIcon) {
    pairs = {
        full: pairedSummary(results.filter(r => r.workload === 'full'), true),
        reduced: pairedSummary(results.filter(r => r.workload === 'reduced'), true),
    };
} else if (compare) pairs = pairedSummary(results);
console.log(JSON.stringify({ ranges: 'minimum, median, maximum', groups: summaries, pairs, results }, null, 2));
if (results.some(r => compare ? r.indexZeroAtFocus || r.outcome !== 'usable' : r.route !== 'direct')) process.exitCode = 1;
if (compareIcon && results.some(r => !r.indexUsable || r.iconDiagnostics.length)) process.exitCode = 1;
