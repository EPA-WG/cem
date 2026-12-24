// Join independent window capture logs without reclassifying a missed action
// as a pass. The sibling context receives only touchscreen taps and keys.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve(process.argv[2]);
const files = await readdir(directory);
const mouse = [], peer = [];
const matrix = files.some(file => file.startsWith('firefox-mouse-'));
const rounds = Number(process.argv[3] ?? 20);
if (matrix) {
    for (const mode of ['mouse', 'touch']) {
        assert.equal(files.filter(file => file.startsWith('firefox-' + mode + '-320-') && file.endsWith('.json')).length, 21);
    }
} else {
    assert.ok(Number.isSafeInteger(rounds) && rounds > 0);
    for (const mode of ['mouse', 'touch']) {
        const count = files.filter(file => file.startsWith(mode + '-') && file.endsWith('.json')).length;
        for (let i = 0; i < count; i++) assert.ok(files.includes(mode + '-' + i + '.json'));
    }
}
const touchLogs = (file, trace) => {
    for (const event of trace) {
        if (['mousedown', 'mouseup', 'mousemove', 'touchend'].includes(event.type)) peer.push({ file, ...event });
    }
};
for (const file of files.sort()) {
    if (!/^(firefox-)?(mouse|touch)-.*\.json$/.test(file)) continue;
    const row = JSON.parse(await readFile(resolve(directory, file), 'utf8'));
    assert.deepEqual(row.errors, []);
    if (!matrix) {
        assert.equal(file, row.mode + '-' + row.i + '.json');
        assert.equal(row.geometry.size, 20);
        if (row.mode === 'touch') touchLogs(file, row.trace);
        else {
            assert.equal(row.trial.aim, row.target.aim);
            assert.equal(row.trial.x, row.target.x);
            mouse.push({ ...row.target, file, trial: row.trial, trace: row.trace, geometry: row.geometry });
        }
        continue;
    }
    assert.deepEqual([row.engine, row.delivery, row.width], ['firefox', 'package', 320]);
    assert.equal(file, ['firefox', row.touch ? 'touch' : 'mouse', 320, row.theme, row.scheme, row.density].join('-') + '.json');
    for (const state of row.states) {
        if (row.touch) {
            for (const sample of [...state.trials, ...state.keys, ...(state.crossing ?? [])]) {
                touchLogs(file, sample.trace);
                if (sample.later) touchLogs(file, sample.later.trace);
            }
        } else {
            for (const trial of state.trials) {
                const { geometry } = state;
                const y = trial.aim === 'end' ? geometry.endY : geometry.y;
                mouse.push({ file, name: state.name, trial, trace: trial.trace, geometry, y });
            }
        }
    }
    if (row.touch) touchLogs(file, row.reset.trace);
}
assert.equal(mouse.length, matrix ? 189 : rounds * 3);
const peerMouse = peer.filter(e => e.type === 'mousedown' || e.type === 'mouseup');
const taps = peer.filter(e => e.type === 'touchend').sort((a, b) => a.time - b.time);
assert.ok(taps.length > 0, 'Expected a concurrent touch page');
const summary = {
    attempts: mouse.length, taps: taps.length, siblingMouseEvents: peerMouse.length,
    complete: 0, releaseHitDifferences: [], incomplete: [],
};
for (const { file, name, trial, trace, geometry, y } of mouse) {
    const { intended, x, values, events } = trial;
    const index = intended === 'start' ? 0 : 1;
    const start = trace.findLastIndex(e => e.type === (matrix ? 'prepared' : 'before'));
    assert.ok(start >= 0 && trace.at(-1).type === 'after');
    const before = trace[start], during = trace.slice(start);
    const { width, size } = geometry;
    if (!matrix) {
        assert.equal(before.aim, intended);
    } else if (trial.aim !== 'start-edge') {
        assert.deepEqual(before.centers[index], { x, y, hit: intended });
    }
    assert.ok(before.tops[1] - before.tops[0] >= size);
    // Firefox can coalesce a move. A delivered press records its own hit.
    const startHit = during.find(e => e.type === 'pointerdown') ??
        during.find(e => e.type === 'pointermove' && !e.buttons && e.coords[0] === x);
    assert.equal(startHit?.hit, intended, file);
    assert.ok(startHit.trusted && startHit.target === intended, file);
    assert.equal(startHit.coords[0], x);
    assert.ok(Math.abs(startHit.coords[1] - y) < 1);
    assert.ok(during.every(e => e.visible === 'visible' && e.scroll.every((pos, i) => pos === before.scroll[i]) &&
        e.tops.every((top, i) => top === before.tops[i])), file);
    assert.ok(trial.attached && events.every(e => e.trusted && e.target === intended));
    assert.deepEqual(trial.form, [['minimum', String(values[0])], ['maximum', String(values[1])]]);
    const down = events.some(e => e.type === 'pointerdown');
    const up = events.some(e => e.type === 'pointerup');
    const commit = events.some(e => e.type === 'change');
    const endX = Math.floor(x + (index ? 1 : -1) * (width - size) * .15);
    if (down && up && commit) {
        assert.equal(events[0].type, 'pointerdown');
        assert.ok(!events.some(e => e.type === 'pointercancel'));
        const release = during.find(e => e.type === 'pointerup');
        assert.ok(release.trusted && release.target === intended);
        // Capture can keep the native target when the final value update
        // occurs after pointerup. Keep the geometric hit as separate evidence.
        if (release.hit !== intended) {
            const tail = during.slice(during.indexOf(release) + 1).map(e => e.type);
            summary.releaseHitDifferences.push({ file, name, intended, hit: release.hit, atRelease: release.values, values, tail });
        }
        assert.equal(release.coords[0], endX);
        assert.ok(Math.abs(release.coords[1] - y) < 1);
        assert.ok(events.some(e => e.type === 'input') && events.at(-1).type === 'change');
        assert.equal(trial.focus, intended);
        assert.equal(values[1 - index], before.values[1 - index]);
        assert.ok(index ? values[1] > before.values[1] : values[0] < before.values[0]);
        summary.complete++;
        continue;
    }
    // Firefox floors the command coordinates. Include the recorded later
    // window. Times come from separate page clocks, so keep signed offsets
    // relative to the end of this capture instead of assuming exact order.
    const last = trial.later?.trace?.at(-1) ?? during.at(-1);
    const sibling = peerMouse.filter(e => e.trusted && e.time >= before.time && e.time <= last.time &&
        e.coords[1] === y && e.coords[0] === (e.type === 'mousedown' ? x : endX)).map(e => {
        const tap = taps.findLast(t => t.time <= e.time);
        return { file: e.file, type: e.type, coords: e.coords, target: e.target, hit: e.hit,
            msSinceTap: tap && e.time - tap.time, msFromCaptureEnd: e.time - during.at(-1).time };
    });
    const siblingMoves = peer.filter(e => e.type === 'mousemove' && e.trusted && e.buttons === 1 &&
        e.time >= before.time && e.time <= last.time).sort((a, b) => a.time - b.time).map(e => e.coords);
    summary.incomplete.push({ file, name, intended, x, y, endX, down, up, commit, values, siblingMoves,
        scroll: before.scroll, tops: before.tops, startHit: startHit.hit, active: during.at(-1).active,
        captured: during.filter(e => ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'change'].includes(e.type)).map(e => e.type),
        later: trial.later?.events.map(e => e.type), sibling });
}
console.log(JSON.stringify(summary, null, 2));
if (summary.incomplete.length || peerMouse.length) process.exitCode = 1;
