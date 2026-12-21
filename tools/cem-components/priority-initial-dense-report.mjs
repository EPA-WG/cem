// Audit the original separately before focus leaves it, at launcher
// activation and behind the modal. A stale marker is evidence to retain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const names = ['low', 'normal', 'high'];
function verifyLocal(row, down, sample) {
    const { previous, local, dense } = sample;
    assert.ok(dense.focused && !dense.modal);
    assert.equal(previous, down.dense.live);
    assert.equal(sample.revision, down.revision);
    assert.equal(local.op, 'local-markers');
    assert.equal(local.host, 'original');
    assert.equal(local.value, row.first);
    assert.deepEqual(local.ids, row.reopened.denseMarkers.ids);
    assert.equal(local.rowIds.length, names.length);
    assert.ok(local.rowIds.every(Boolean) && new Set(local.rowIds).size === names.length);
    const markers = value => [
        { 'aria-activedescendant': local.rowIds[names.indexOf(value)] },
        ...names.map(name => ({ 'aria-selected': String(name === value), 'data-active': String(name === value) }))
    ];
    assert.deepEqual(local.before, markers(previous));
    assert.deepEqual(local.after, markers(row.first));
    const expected = [];
    // Rows first, then the list's active descendant. Reject redundant writes too.
    for (const i of [1, 2, 3, 0]) {
        for (const [name, from] of Object.entries(local.before[i])) {
            const to = local.after[i][name];
            if (from !== to) expected.push({ id: local.ids[i], name, from, to });
        }
    }
    assert.deepEqual(local.writes, expected);
}

function audit(row, mode, stats, initialLocalMarkers) {
    const t = row.reopened.setup.events;
    const count = key => { stats[key] = (stats[key] ?? 0) + 1; };
    const keys = t.filter(e => e.step === 'keydown' && !e.dense.modal);
    const [down, tab, enter] = keys;
    assert.deepEqual(keys.map(e => e.key), [row.first === 'high' ? 'End' : 'Home', 'Tab', 'Enter']);
    assert.ok(keys.every(e => e.trusted && e.target && !e.shift));
    for (const step of ['before-admission', 'keyup']) assert.equal(t.filter(e => e.step === step).length, 1);
    const before = t.find(e => e.step === 'before-admission');
    const up = t.find(e => e.step === 'keyup');
    const background = t.at(-1);
    assert.ok(up.trusted && up.key === down.key && background.dense.modal && background.list);
    assert.ok(down.dense.focused && up.dense.focused && tab.dense.focused);
    assert.ok([enter, before].every(e => !e.dense.modal && e.dense.button === 'Larger priority choices'));
    const changed = down.dense.live !== row.first;
    const rapid = row.first === 'high' && mode.startsWith('rapid-');
    const prefix = !changed ? 'repeat' : rapid ? 'rapid' : 'paced';
    count(prefix);
    const input = t.filter(e => e.step === 'input' || e.step === 'change' || e.op === 'capture');
    assert.deepEqual(input.map(e => e.op ?? e.step), changed ? ['input', 'change', 'capture'] : []);
    if (changed) {
        assert.ok(input[0].dense.focused && input[1].dense.focused);
        assert.equal(input[2].sourceTag, 'cem-select');
        assert.equal(input[2].value, row.first);
    }
    const local = t.filter(e => e.step === 'initial-local');
    assert.equal(local.length, initialLocalMarkers ? 1 : 0);
    const edits = t.filter(e => e.op === 'slices' && e.host === 'original' && e.silent === false);
    if (initialLocalMarkers) {
        assert.equal(edits.length, 1);
        assert.equal(edits[0].incoming, row.first);
        verifyLocal(row, down, local[0]);
        count(changed ? 'localChanges' : 'silentRepeats');
    }
    const route = [down, ...(initialLocalMarkers ? edits : []), ...local, ...input, up, tab, enter, before, background];
    assert.ok(route.every((e, i) => !i || t.indexOf(route[i - 1]) < t.indexOf(e)));
    for (const e of [up, tab, enter, before, background]) {
        assert.equal(e.owner, row.first);
        assert.equal(e.revision, down.revision + Number(changed));
    }
    const waits = t.slice(0, t.indexOf(tab)).filter(e => ['wait', 'promises', 'frames'].includes(e.step));
    assert.deepEqual(waits.map(e => e.step), rapid ? [] : ['wait', 'promises', 'frames']);

    let published = false;
    for (const [i, e] of t.entries()) {
        if (e.step === 'published' && e.source === 'original') {
            const snapshot = t.slice(0, i).find(x => x.op === 'snapshot' && x.host === 'original' &&
                x.renderToken === e.renderToken);
            assert.ok(e.status === 'applied' && snapshot?.rendered === row.first);
            assert.equal(e.dense.descendant, row.first);
            if (!published) count(prefix + (i < t.indexOf(tab) ? 'PublishedBeforeTab' :
                i < t.indexOf(enter) ? 'PublishedBeforeEnter' :
                i < t.indexOf(before) ? 'PublishedBeforeAdmission' : 'PublishedAfterEnter'));
            published = true;
        }
        if (['input', 'change', 'keyup', 'keydown', 'before-admission'].includes(e.step)) assert.ok(e.dense);
        if (!e.dense) continue;
        const a = e.dense;
        assert.ok(a.retained);
        assert.equal(a.live, e === down ? down.dense.live : row.first);
        assert.deepEqual(a.values, [a.live]);
        assert.equal(names[a.index], a.live);
        assert.deepEqual(a.paint.map(x => x.name), names);
        assert.ok(names.includes(a.descendant));
        assert.deepEqual(a.selected, [a.descendant]);
        assert.deepEqual(a.active, a.selected);
        assert.deepEqual(a.paint.filter(x => x.outlined).map(x => x.name), a.selected);
        if (!a.modal && a.paint.some(x => !x.visible && (x.outlined || x.name === a.live))) count('clipped');
        // A submitted plan alone cannot advance the retained selection.
        const committed = initialLocalMarkers && i >= t.indexOf(local[0]);
        assert.equal(a.descendant, published || committed ? row.first : down.dense.live);
        if (a.live === a.descendant) continue;
        const boundary = e === tab ? 'Tab' : e === enter ? 'Enter' : e === before ? 'BeforeAdmission' :
            e === background ? 'Background' : e === up ? 'Keyup' : e.step === 'input' ? 'Input' :
                e.step === 'change' ? 'Change' : undefined;
        if (boundary) count(prefix + boundary);
    }
    const original = row.trace[1].lists[0];
    assert.equal(original.live, background.dense.live);
    assert.deepEqual(original.selected, background.dense.selected);
    assert.equal(row.result.failures.includes('open selection'), original.live !== original.descendant);
}

const results = {};
for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.traceInitialDense && p.initialAdmission && p.ownerMarkers && p.revealChooser &&
        p.reconcileEntry && p.guardDenseEdits && p.lateChooser === 'guard' && p.originalReplay === 'guard' &&
        p.denseScalar === 'guard' && p.reopenScroll === 'reveal' && p.width === 320);
    const profiles = results[p.engine] ??= {};
    assert.ok(!profiles[p.initialHome]);
    const stats = profiles[p.initialHome] = {};
    assert.equal(p.rows.length, 24);
    for (const row of p.rows) audit(row, p.initialHome, stats, p.initialLocalMarkers);
    assert.equal(stats.repeat, 12);
}
assert.ok(Object.keys(results).length);
for (const profiles of Object.values(results))
    assert.deepEqual(Object.keys(profiles).sort(), ['immediate', 'rapid-immediate', 'rapid-wait', 'wait']);
console.log(JSON.stringify(results, null, 2));
