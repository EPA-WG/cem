import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.1, `${actual} vs ${expected}`);
const clipped = e => e.rows[2][1] > e.bottom + 0.1;
const endpoint = e => e.step === 'keydown' && ['Home', 'End'].includes(e.key);
function bounds(e) {
    if (!e.client) {
        assert.equal(e.height, 0);
        return;
    }
    assert.equal(e.sizing, 'border-box');
    assert.deepEqual(e.border, ['0px', '0px']);
    assert.deepEqual(e.padding, ['2px', '2px']);
    assert.deepEqual([e.client, e.height, e.extent, e.rows.length], [144, 144, 148, 3]);
    assert.ok(e.top >= 0 && e.bottom <= e.innerHeight);
    assert.ok([0, 2].includes(e.scroll));
    close(e.bottom, e.top + e.client);
    e.rows.forEach(([top, bottom], i) => {
        close(top, e.top + 2 + i * 48 - e.scroll);
        close(bottom, top + 48);
    });
}

function auditReveal(before, after, count) {
    assert.equal(after.step, 'reveal');
    assert.equal(after.reason, before.step);
    assert.ok(after.focusPreserved && after.allowed && before.modal && after.modal);
    for (const key of ['opening', 'live', 'selected', 'page', 'ancestors', 'top', 'bottom', 'client', 'extent'])
        assert.deepEqual(after[key], before[key], key);
    assert.equal(['low', 'normal', 'high'][before.selected], before.live);
    const [top, bottom] = before.rows[before.selected];
    const delta = top < before.top ? top - before.top : bottom > before.bottom ? bottom - before.bottom : 0;
    close(after.delta, delta);
    close(after.scroll, before.scroll + delta);
    const row = after.rows[after.selected];
    assert.ok(row[0] >= after.top - 0.1 && row[1] <= after.bottom + 0.1);
    count(before.step + 'Attempts');
    count(before.step + 'Moved', !!delta);
}

function audit(row, counts, edits, veto, reveal, ownerMarkers) {
    const events = row.reopened.geometry;
    function count(key, yes = true) {
        counts[key] = (counts[key] ?? 0) + Number(yes);
    }
    assert.deepEqual(events.filter(e => e.step === 'opening').map(e => e.opening), [1, 2]);
    assert.notEqual(events[0].step, 'reveal');
    const ownerUpdates = events.filter(e => e.step === 'owner');
    const changes = ownerMarkers ? row.reopened.setup.events.filter(e => e.step === 'owner-markers' && e.writes?.length) : [];
    assert.equal(ownerUpdates.length, changes.length);
    ownerUpdates.forEach((e, i) => {
        assert.equal(e.opening, 1);
        assert.equal(e.live, changes[i].live);
        assert.equal(e.selected, changes[i].descendant);
    });
    const firstFocus = events.find(e => e.step === 'focus' && e.opening === 1);
    for (const [i, e] of events.entries()) {
        const expected = reveal && (e === firstFocus || e.step === 'owner' || (e.step === 'local' && e.writes > 0));
        if (expected) auditReveal(e, events[i + 1], count);
        else assert.notEqual(events[i + 1]?.step, 'reveal');
        bounds(e);
        if (e.step !== 'render-before') continue;
        const after = events[i + 1];
        assert.equal(after.step, 'render-after');
        assert.equal(after.client, e.client);
        assert.equal(after.index, e.index);
        if (e.index !== 2 || e.skip || !e.client) continue;
        close(after.scroll, Math.max(2, e.scroll));
        assert.deepEqual(after.ancestors, e.ancestors);
        assert.equal(after.page, e.page);
        count('renderReveal', clipped(e));
    }
    for (const opening of [1, 2]) {
        const t = events.filter(e => e.opening === opening);
        const focus = t.find(e => e.step === 'focus');
        assert.ok(focus.modal && focus.trusted && focus.client);
        const keys = t.filter(endpoint);
        const trace = opening === 1 ? row.trace : row.reopened.trace;
        const recorded = trace.filter(e => e.route === 1 && endpoint(e));
        assert.equal(keys.length, (opening === 1 ? edits : 1) + Number(veto));
        assert.equal(recorded.length, keys.length);
        keys.forEach((key, i) => {
            assert.ok(key.client && key.list && key.trusted && key.modal);
            assert.equal(key.key, recorded[i].key);
            close(key.rows[2][1] - key.bottom, recorded[i].paint[2].clip.bottom);
        });
        if (opening === 1) {
            count('focusMismatch', focus.live !== row.first || focus.selected !== (row.first === 'high' ? 2 : 0));
            count('selectedHigh', focus.live === 'high' && focus.selected === 2);
            count('selectedHighClipped', focus.live === 'high' && focus.selected === 2 && clipped(focus));
        }
        if (opening === 1 && reveal) {
            const mismatch = e => e.live !== row.first || e.selected !== (row.first === 'high' ? 2 : 0);
            const tab = t.find(e => e.step === 'keydown' && e.key === 'Tab');
            count('initialTab', !!tab);
            count('initialTabMismatch', !!tab && mismatch(tab));
            count('readyMismatch', mismatch(t.find(e => e.step === 'ready')));
            count('firstKeyMismatch', mismatch(keys[0]));
            count('movedStaleSelection', mismatch(focus) && t[t.indexOf(focus) + 1].delta !== 0);
        }
        if (opening === 1 && row.first === 'high') {
            count('initialHigh');
            const hidden = events.some(e => !e.opening && e.step === 'render-before' &&
                e.index === 2 && !e.skip && !e.client);
            count('hiddenRender', hidden);
            count('hiddenThenClipped', hidden && clipped(keys[0]));
            count('visibleRenderBeforeKey', t.slice(0, t.indexOf(keys[0])).some(e => e.step === 'render-before' && e.client));
            for (const e of [focus, t.find(e => e.step === 'ready'), keys[0]]) {
                count(e.step + 'Clipped', clipped(e));
                count(e.step + 'Disagreement', e.live !== 'high' || e.selected !== 2);
            }
        }
        if (opening === 2) {
            const { attempt } = trace.find(e => e.step === 'focus').scroll;
            assert.ok(attempt.valid && attempt.focusPreserved);
            close(focus.scroll, attempt.before.list[1] + attempt.delta);
            count('reopenMoved', attempt.delta !== 0);
            count('reopenClipped', focus.selected === 2 && clipped(focus));
        }
        const commits = t.filter(e => e.step === 'local');
        assert.equal(commits.length, keys.length);
        for (const [i, e] of commits.entries()) {
            assert.ok(t.indexOf(e) > t.indexOf(keys[i]) && e.client && e.modal);
            assert.ok(!keys[i + 1] || t.indexOf(e) < t.indexOf(keys[i + 1]));
            assert.ok([0, 5].includes(e.writes));
            assert.equal(e.live, keys[i].key === 'End' ? 'high' : 'low');
            assert.equal(e.selected, e.live === 'high' ? 2 : 0);
            const tail = t.slice(t.indexOf(e) + 1);
            const next = tail.findIndex(x => endpoint(x) || (x.step === 'keydown' && x.key === 'Escape'));
            assert.ok(next >= 0);
            assert.ok(tail[next].client && tail[next].modal);
            const interval = tail.slice(0, next);
            // A live change can land on already-selected stale markers.
            const changed = interval.some(x => x.step === 'input');
            if (reveal) {
                assert.equal(changed, interval.some(x => x.step === 'change'));
                count('changeWithoutWrites', changed && !e.writes);
                count('silentWithWrites', !changed && !!e.writes);
            }
            if (e.live !== 'high') continue;
            const name = !changed ? 'repeat' : opening === 1 ? 'first' : 'second';
            count(name + 'High');
            count(name + 'Clipped', clipped(e));
            if (changed) {
                for (const step of ['input', 'change', 'keyup']) {
                    const event = interval.find(x => x.step === step);
                    assert.ok(event?.client && event.modal);
                    count(name + step[0].toUpperCase() + step.slice(1) + 'Clipped', clipped(event));
                }
            }
            count(name + 'NewClip', !clipped(e) && clipped(tail[next]));
            count(name + 'RapidClip', clipped(tail[next]) && endpoint(tail[next]));
            count(name + 'NextClipped', clipped(tail[next]));
            count(name + 'Rendered', interval.some(x => x.step === 'render-before' && x.client && x.index === 2 && !x.skip));
        }
    }
}

const files = process.argv.slice(2), results = {};
assert.ok(files.length);
for (const file of files) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.chooserGeometry && p.protectSilentRepeat && p.activeMarkers && p.guardDenseEdits &&
        p.originalReplay === 'guard' && p.lateChooser === 'guard' && p.denseScalar === 'guard' && p.reopenScroll === 'reveal');
    assert.equal(p.rows.length, 24);
    const id = [p.engine, p.width, p.freshReopen ? 'fresh' : 'reuse', p.closeReconcile, p.rapidEndpoints ? 3 : 1].join('-');
    assert.ok(!results[id]);
    const counts = results[id] = {};
    for (const row of p.rows) audit(row, counts, p.rapidEndpoints ? 3 : 1, p.closeReconcile === 'veto', p.revealChooser, p.ownerMarkers);
}
console.log(JSON.stringify(results, null, 2));
