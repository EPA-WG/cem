// Compare the original Tab observations with separately instrumented loads.
// All page timings are relative to first observation of the index anchor.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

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
    return { id: row.id, guarded: row.guarded, route, index, first: first.at - index, second: second.at - index,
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

const directories = process.argv.slice(2);
assert.ok(directories.length && new Set(directories).size === directories.length);
const results = [];
for (const directory of directories) {
    let guard;
    for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= 8; i++) {
        const id = 'early-' + pointer + '-' + i;
        const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        guard ??= row.guarded;
        assert.equal(row.guarded, guard);
        assert.equal(row.id, id);
        assert.equal(row.pointer, pointer);
        assert.equal(row.version, results[0]?.version ?? row.version);
        assert.equal(!!row.driver, !!row.timing);
        results.push({ directory, version: row.version, ...review(row) });
    }
}
const groups = Object.groupBy(results, r => r.route + (r.styleJob === undefined ? '-saved' : '-instrumented'));
console.log(JSON.stringify({ ranges: 'minimum, median, maximum', groups: Object.fromEntries(
    Object.entries(groups).map(([name, rows]) => [name, summary(rows)])), results }, null, 2));
if (results.some(r => r.route !== 'direct')) process.exitCode = 1;
