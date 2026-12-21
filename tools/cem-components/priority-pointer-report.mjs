// Count delivery and owner capture independently of exposed marker lag.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selection } from './priority-list-state.mjs';

const targets = ['original:High', 'Larger priority choices', 'chooser:Low'];
function markers(state, label) {
    return state.descendant === label && state.active.join() === label && state.selected.join() === label;
}

function aligned(state, label) {
    return state.value === label.toLowerCase() && markers(state, label);
}

function audit(row, pointer, stats) {
    const { launch, trace, setup, points } = row;
    const count = key => { stats[key] = (stats[key] ?? 0) + 1; };
    const all = step => launch.filter(e => e.step === step);
    count('attempts');
    assert.ok(row.retained);
    assert.deepEqual(row.diagnostics, []);
    const down = all('pointerdown'), up = all('pointerup'), clicks = all('click');
    assert.equal(points.length, 3);
    assert.equal(down.length, 3);
    assert.equal(up.length, 3);
    for (const [i, event] of down.entries()) {
        assert.ok(event.trusted && up[i].trusted);
        assert.equal(event.pointer, pointer === 'coarse' ? 'touch' : 'mouse');
        assert.equal(up[i].pointer, event.pointer);
        assert.ok(Math.abs(event.x - points[i][0]) <= 1 && Math.abs(event.y - points[i][1]) <= 1);
        assert.ok(launch.indexOf(event) < launch.indexOf(up[i]));
        if (i) assert.ok(launch.indexOf(up[i - 1]) < launch.indexOf(event));
    }
    assert.ok(aligned(down[0].original, 'Normal'));
    assert.equal(down[1].original.value, 'high');
    for (const [i, event] of clicks.entries()) {
        assert.ok(event.trusted && launch.indexOf(up[i]) < launch.indexOf(event));
        if (down[i + 1]) assert.ok(launch.indexOf(event) < launch.indexOf(down[i + 1]));
    }
    const hit = events => events.length === 3 && events.every((e, i) =>
        e.trusted && e.target === targets[i] && e.modal === (i === 2));
    if (hit(down)) count('downs');
    if (hit(up)) count('ups');
    if (hit(clicks)) count('clicks');
    count('thirdDown:' + down[2].target);
    const [show] = all('show'), [shown] = all('shown');
    if (show && shown) {
        assert.ok(!show.modal && shown.modal && launch.indexOf(show) < launch.indexOf(shown));
        if (launch.indexOf(shown) < launch.indexOf(down[2])) count('openedBeforeHit');
        if (!aligned(show.chooser, 'High')) count('admissionLag');
    } else count('missingOpening');
    for (const [name, event] of [['launcherDown', down[1]], ['launcherClick', clicks[1]]]) {
        if (!event || event.target !== targets[1]) continue;
        assert.equal(event.original.value, 'high');
        if (!markers(event.original, 'High')) {
            assert.ok(markers(event.original, 'Normal'));
            count(name + 'Lag');
        }
    }
    if (!aligned(down[2].chooser, 'High')) count('chooserDownLag');
    const high = setup.events.filter(e => e.op === 'capture' && e.sourceTag === 'cem-select' && e.rev === 1);
    assert.equal(high.length, 1);
    assert.ok(high[0].value === 'high' && high[0].at <= down[1].at);
    count('highCaptured');
    assert.equal(trace[0].value, 'high');
    assert.equal(trace[0].rev, 1);
    const edits = trace.filter(e => e.op === 'capture');
    const published = edits.length === 1 && edits[0].sourceTag === 'cem-dialog' && edits[0].value === 'low';
    if (published) {
        assert.equal(edits[0].rev, 2);
        assert.deepEqual(trace.filter(e => ['input', 'change'].includes(e.step) || e.op === 'capture')
            .map(e => e.op ?? e.step), ['input', 'change', 'capture']);
        count('lowCaptured');
    } else if (edits.length) count('otherCapture');
    for (const [host, label] of [['original', 'High'], ['chooser', 'Low']]) {
        for (const step of ['input', 'change']) {
            const events = all(step).filter(e => e.target === host);
            if (host === 'original' || published) assert.equal(events.length, 1);
            for (const e of events) {
                assert.equal(e[host].value, label.toLowerCase());
                if (!markers(e[host], label)) {
                    assert.ok(markers(e[host], host === 'original' ? 'Normal' : 'High'));
                    count(host + '-' + step + 'Lag');
                }
            }
        }
    }
    for (const read of trace.filter(e => e.op === 'chooser-read' && e.origin === 1 && e.rev === 2)) {
        assert.ok(published && read.stale && read.skip && read.raw === 'high' &&
            read.value === 'low' && read.live === 'low');
        count('lateHighSkipped');
    }
    const final = trace.at(-1);
    assert.equal(final.step, 'settled');
    assert.equal(row.pass, hit(down) && hit(clicks) && published && final.value === 'low');
    if (!row.pass) count('failed');
    if ([0, 1].every(i => selection(final, 'low', i).aligned)) count('settledLow');
}

const results = {};
for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.freshReopen && p.initialAdmission && p.ownerMarkers && p.guardDenseEdits &&
        p.originalReplay === 'guard' && p.lateChooser === 'guard' && p.denseScalar === 'guard' &&
        p.revealChooser && p.protectSilentRepeat);
    const name = [p.engine, p.width, p.pointer].join('-');
    assert.ok(!results[name]);
    const stats = results[name] = { rapid: {}, observed: {} };
    assert.equal(p.rows.length, 12);
    for (const [i, row] of p.rows.entries()) {
        assert.equal(row.route, ['rapid', 'observed', 'observed', 'rapid'][i % 4]);
        assert.deepEqual(row.points[2], p.low);
        audit(row, p.pointer, stats[row.route]);
    }
}
for (const engine of ['chromium', 'firefox']) for (const width of [320, 1280])
    for (const pointer of ['fine', 'coarse']) assert.ok(results[[engine, width, pointer].join('-')]);
assert.equal(Object.keys(results).length, 8);
console.log(JSON.stringify(results, null, 2));
