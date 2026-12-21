// Separate trusted delivery, owner publication and settled state. A late
// opening or an edit on the original cannot count as a chooser action.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const launcher = 'Larger priority choices';
const aligned = (list, value) => list.live === value && list.descendant === value &&
    ['selected', 'active', 'values'].every(k => list[k].length === 1 && list[k][0] === value);

function audit(row, stats) {
    const { launch, trace, setup } = row;
    const count = key => { stats[key] = (stats[key] ?? 0) + 1; };
    count('attempts');
    assert.ok(row.retained);
    assert.deepEqual(row.diagnostics, []);
    const keys = launch.filter(e => e.step === 'keydown');
    const reverse = row.route === 'rapid' || keys.length === 6;
    assert.deepEqual(keys.map(e => e.key), ['End', 'Tab', 'Enter', ...(reverse ? ['Shift', 'Tab'] : []), 'Home']);
    assert.ok(keys.every(e => e.trusted && e.target === e.focus));
    const [end, tab, enter] = keys, home = keys.at(-1);
    assert.ok([end, tab, enter, home].every(e => !e.shift));
    assert.deepEqual([end.target, tab.target, enter.target], ['original', 'original', launcher]);
    assert.ok(!end.modal && !tab.modal && !enter.modal);
    const initial = setup.events.slice(0, setup.events.findIndex(e => e.key === 'Enter'));
    const captures = initial.filter(e => e.op === 'capture');
    const local = initial.find(e => e.step === 'initial-local');
    assert.equal(local.previous, 'normal');
    assert.ok(aligned(local.dense, 'high'));
    assert.ok(aligned(initial.find(e => e.key === 'Tab').dense, 'high'));
    assert.deepEqual(captures.map(e => [e.sourceTag, e.value, e.rev]), [['cem-select', 'high', 1]]);
    const opening = launch.filter(e => ['show', 'shown'].includes(e.step));
    assert.deepEqual(opening.map(e => [e.step, e.modal]), [['show', false], ['shown', true]]);
    const [show, shown] = opening;
    const elapsed = home.at - enter.at;
    assert.ok(elapsed >= 0);
    stats.minEnterHomeMs = Math.min(stats.minEnterHomeMs ?? Infinity, elapsed);
    stats.maxEnterHomeMs = Math.max(stats.maxEnterHomeMs ?? 0, elapsed);
    const before = (a, b) => launch.indexOf(a) < launch.indexOf(b);
    assert.ok(before(enter, show));
    if (reverse) {
        const shift = keys.at(-3), back = keys.at(-2);
        count('shift:' + shift.target);
        if (before(shift, show)) count('shiftBeforeShow');
        else assert.ok(shift.modal && before(shown, shift));
        assert.ok(back.shift);
        count('reverse:' + back.target);
        if (before(back, show)) count('reverseBeforeShow');
        else assert.ok(back.modal && before(shown, back));
    }
    count('home:' + home.target);
    assert.equal(home.modal, before(shown, home));
    if (!home.modal) count('homeBeforeShow');
    const focus = launch.filter(e => e.step === 'focusin' && e.modal && before(e, home));
    count('focus:' + focus.map(e => e.target).join('>'));
    const key = trace.find(e => e.step === 'keydown');
    assert.ok(key.trusted && key.key === 'Home' && key.modal === home.modal);
    assert.equal(key.listTarget === 1, home.target === 'chooser');
    const delivered = home.modal && home.target === 'chooser';
    if (delivered) {
        count('delivered');
        assert.equal(focus.at(-1)?.target, 'chooser');
        assert.equal(key.value, 'high');
        assert.equal(key.rev, 1);
        if (!aligned(key.lists[1], 'high')) count('staleAtHome');
    }
    const edits = trace.filter(e => e.op === 'capture');
    const published = edits.length === 1 && edits[0].sourceTag === 'cem-dialog' && edits[0].value === 'low';
    if (published) {
        count('published');
        assert.equal(edits[0].rev, 2);
        assert.deepEqual(trace.filter(e => ['input', 'change'].includes(e.step) || e.op === 'capture')
            .map(e => e.op ?? e.step), ['input', 'change', 'capture']);
    } else if (edits.length) count('otherCapture');
    for (const read of trace.filter(e => e.op === 'chooser-read' && e.origin === 1 && e.rev === 2)) {
        assert.ok(published && read.stale && read.skip && read.raw === 'high' &&
            read.value === 'low' && read.live === 'low');
        count('lateHighSkipped');
    }
    const final = trace.at(-1);
    assert.equal(final.step, 'settled');
    assert.equal(row.pass, delivered && published && final.value === 'low');
    if (!row.pass) count('failed');
    if (!final.lists.every(list => aligned(list, final.value))) count('settledMismatch');
    if (final.value === 'low') count('finalLow');
}

const results = {};
for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.freshReopen && p.initialLocalMarkers && p.initialAdmission && p.ownerMarkers &&
        p.guardDenseEdits && p.originalReplay === 'guard' && p.lateChooser === 'guard' &&
        p.denseScalar === 'guard' && p.revealChooser && p.protectSilentRepeat);
    const name = p.engine + '-' + p.width;
    assert.ok(!results[name]);
    const stats = results[name] = { rapid: {}, observed: {} };
    assert.equal(p.rows.length, 24);
    for (const [i, row] of p.rows.entries()) {
        assert.equal(row.route, ['rapid', 'observed', 'observed', 'rapid'][i % 4]);
        audit(row, stats[row.route]);
    }
}
assert.deepEqual(Object.keys(results).sort(), ['chromium-1280', 'chromium-320', 'firefox-1280', 'firefox-320']);
console.log(JSON.stringify(results, null, 2));
