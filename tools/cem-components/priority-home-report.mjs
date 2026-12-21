import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function one(events, match) {
    const matches = events.filter(match);
    assert.equal(matches.length, 1);
    return matches[0];
}

function selection(event, live, marked) {
    const list = event.lists[1];
    assert.equal(list.live, live);
    assert.deepEqual(list.values, [live]);
    assert.deepEqual(list.selected, [marked]);
    assert.deepEqual(list.active, [marked]);
    assert.equal(list.descendant, marked);
}

function checkOwnerUpdate(setup, response) {
    const t = setup.events;
    const receipt = one(t, e => e.step === 'owner-markers');
    const before = t[t.indexOf(receipt) - 1];
    assert.equal(before.op, 'model-after');
    assert.equal(before.live, 'high');
    assert.equal(before.descendant, 0);
    assert.equal(receipt.plan, before.plan);
    assert.equal(receipt.revision, response.revision);
    assert.equal(receipt.request, String(response.revision));
    assert.equal(receipt.owner, 'high');
    assert.equal(receipt.descendant, 2);
    assert.deepEqual(receipt.selected, ['false', 'false', 'true']);
    assert.deepEqual(receipt.active, receipt.selected);
    const owner = one(t, e => e.step === 'published' && e.source === 'owner' && e.renderToken === receipt.ownerToken);
    const dialog = one(t, e => e.step === 'published' && e.source === 'dialog' && e.renderToken === receipt.dialogToken);
    assert.ok(owner.status === 'applied' && dialog.status === 'applied' &&
        t.indexOf(owner) < t.indexOf(dialog) && t.indexOf(dialog) < t.indexOf(before));
    const nodes = setup.plans[setup.plan];
    const writes = [1, 3].flatMap(i => ['aria-selected', 'data-active'].map(name => ({
        id: setup.ids[i], name, from: String(i === 1), to: String(i === 3),
    })));
    writes.push({ id: setup.ids[0], name: 'aria-activedescendant', from: nodes[1].id, to: nodes[3].id });
    assert.deepEqual(receipt.writes, writes);
}

function check(row, held, ownerMarkers) {
    const stale = held && !ownerMarkers;
    const { home, setup } = row.reopened;
    const { events, token } = home;
    const at = step => one(events, e => e.step === step);
    const response = at('response'), up = at('up');
    const down = one(events, e => e.step === 'down' && e.key === 'Home');
    assert.ok(response.modal && response.current === token && response.token === token);
    assert.equal(response.live, 'high');
    assert.equal(response.selected, ownerMarkers ? 2 : 0);
    if (ownerMarkers) checkOwnerUpdate(setup, response);
    const nodes = setup.plans[setup.plan];
    assert.deepEqual(response.ops, nodes.flatMap((_, i) => i === 0 ?
        [{ id: setup.ids[0], name: 'aria-activedescendant', to: nodes[3].id }] :
        ['aria-selected', 'data-active'].map(name => ({ id: setup.ids[i], name, to: String(i === 3) }))));
    const snapshot = one(setup.events, e => e.op === 'snapshot' && e.host === 'chooser' && e.renderToken === token);
    assert.equal(snapshot.rendered, 'high');
    assert.equal(snapshot.revision, response.revision);
    assert.ok(events.indexOf(response) < events.indexOf(down) && events.indexOf(down) < events.indexOf(up));
    assert.ok(down.focused && up.focused && down.live === 'high' && down.owner === 'high');
    assert.equal(down.selected, stale ? 0 : 2);
    assert.equal(up.revision, response.revision + 1);
    assert.ok(up.owner === 'low' && up.live === 'low' && up.selected === 0);

    const end = row.trace.findIndex(e => e.step === 'keydown' && e.key === 'Escape');
    assert.ok(end > 0);
    const edit = row.trace.slice(0, end);
    const key = one(edit, e => e.step === 'keydown');
    assert.ok(key.trusted && key.route === 1 && key.key === 'Home');
    selection(key, 'high', stale ? 'low' : 'high');
    const local = one(edit, e => e.op === 'local-markers');
    assert.equal(local.writes.length, stale ? 0 : 5);
    const input = one(edit, e => e.step === 'input');
    const change = one(edit, e => e.step === 'change');
    const capture = one(edit, e => e.op === 'capture');
    assert.ok(edit.indexOf(local) < edit.indexOf(input) && edit.indexOf(input) < edit.indexOf(change) &&
        edit.indexOf(change) < edit.indexOf(capture));
    assert.ok(capture.sourceTag === 'cem-dialog' && capture.value === 'low' && capture.rev === up.revision);
    const keyup = one(row.reopened.geometry, e => e.opening === 1 && e.step === 'keyup' && e.key === 'Home');
    assert.ok(keyup.trusted && keyup.list && keyup.live === 'low' && keyup.selected === 0);
    for (const e of [input, change, row.trace[end]]) selection(e, 'low', 'low');

    const publications = events.filter(e => e.step === 'publish');
    const latest = one(publications, e => e.token !== token);
    assert.ok(latest.status === 'applied' && latest.token > token && latest.live === 'low' && latest.selected === 0);
    const low = one(edit, e => e.op === 'snapshot' && e.host === 'chooser' && e.renderToken === latest.token);
    assert.equal(low.rendered, 'low');
    if (held) {
        const release = at('release');
        assert.ok(events.indexOf(up) < events.indexOf(release) && release.reason === 'Home');
        assert.ok(release.current > token && release.owner === 'low' && release.live === 'low');
        assert.equal(publications.length, 1);
        assert.ok(![...setup.events, ...row.trace, ...row.reopened.trace].some(e =>
            e.op === 'publish' && e.host === 'chooser' && e.renderToken === token));
        assert.deepEqual(row.result.failures, stale ? ['open selection', 'chooser selection 0'] : []);
    } else {
        assert.ok(!events.some(e => e.step === 'release'));
        const high = one(publications, e => e.token === token);
        assert.ok(high.status === 'applied' && high.selected === 2 && events.indexOf(high) < events.indexOf(down));
        assert.deepEqual(row.result.failures, []);
    }
}

const files = process.argv.slice(2);
assert.ok(files.length);
const pairs = new Map();
for (const file of files) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(['control', 'hold'].includes(p.homeResponse) && p.traceSetup && p.revealChooser &&
        p.protectSilentRepeat && p.activeMarkers && p.guardDenseEdits && p.originalReplay === 'guard' &&
        p.lateChooser === 'guard' && p.denseScalar === 'guard' && p.reopenScroll === 'reveal' &&
        p.width === 320 && !p.freshReopen && p.closeReconcile === 'apply');
    assert.equal(p.rows.length, 24);
    const id = [p.engine, p.version, p.revision].join('/') + (p.ownerMarkers ? '/owner' : '');
    if (!pairs.has(id)) pairs.set(id, {});
    const pair = pairs.get(id);
    assert.ok(!pair[p.homeResponse]);
    const targets = [];
    for (const [i, row] of p.rows.entries()) {
        if (row.reopened.home.target) {
            check(row, p.homeResponse === 'hold', p.ownerMarkers);
            targets.push(i);
        } else assert.ok(!row.reopened.home.events.some(e => ['response', 'release'].includes(e.step)));
    }
    assert.equal(targets.length, 6);
    pair[p.homeResponse] = targets;
}
for (const [id, pair] of pairs) {
    assert.deepEqual(pair.control, pair.hold);
    console.log(id, 'matched trials', pair.hold.join(', '));
}
