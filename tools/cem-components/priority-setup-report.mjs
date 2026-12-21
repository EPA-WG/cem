import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const values = ['low', 'normal', 'high'];
function marker(event) {
    const index = event.descendant;
    assert.ok(values[index]);
    const flags = values.map((_, i) => String(i === index));
    assert.deepEqual(event.selected, flags);
    assert.deepEqual(event.active, flags);
    return values[index];
}

function checkPlan(setup, event) {
    const [list, ...rows] = setup.plans[event.plan];
    const planned = marker({
        descendant: rows.findIndex(row => row.id === list['aria-activedescendant']),
        selected: rows.map(row => row['aria-selected']),
        active: rows.map(row => row['data-active']),
    });
    assert.equal(marker(event), planned);
}

function audit(row, stats, ownerMarkers) {
    const s = row.reopened.setup, t = s.events;
    const first = t[0], last = t.at(-1), value = row.first;
    const writes = (op, host) => t.filter(e => e.op === op && e.host === host);
    const steps = step => t.filter(e => e.step === step);
    function count(name) {
        stats[name] = (stats[name] ?? 0) + 1;
    }
    const order = (...events) => events.forEach((e, i) => {
        assert.ok(e && t.includes(e) && (!i || t.indexOf(events[i - 1]) < t.indexOf(e)));
    });
    assert.equal(first.key, value === 'low' ? 'Home' : 'End');
    assert.ok(!first.list && last.list && last.key === row.keys[0]);
    assert.equal(s.plan, first.plan);
    assert.equal(s.finalPlan, last.plan);
    checkPlan(s, first);
    checkPlan(s, last);
    for (const step of ['wait', 'promises', 'frames']) assert.equal(steps(step).length, 2);
    const [wait, second] = steps('wait'), [promises, resolved] = steps('promises');
    const [frames, end] = steps('frames'), [ready] = steps('ready');
    const enter = t.find(e => e.key === 'Enter');
    const focus = t.slice(t.indexOf(enter)).find(e => e.step === 'focus');
    const tab = t.slice(t.indexOf(enter)).find(e => e.key === 'Tab');
    order(first, wait, promises, frames, enter, focus, tab, second, resolved, end, ready, last);
    const main = row.trace.find(e => e.step === 'keydown');
    assert.equal(main.value, last.owner);
    assert.equal(main.rev, last.revision);
    assert.equal(main.lists[1].live, last.live);
    assert.deepEqual(main.lists[1].selected, [marker(last)]);
    assert.equal(last.owner, value);

    const changed = first.live !== value;
    count(changed ? 'changes' : 'same');
    assert.equal(writes('capture', 'owner').length, Number(changed));
    const publications = steps('published').filter(e => e.source === 'chooser');
    assert.equal(publications.length, s.publications.length);
    if (!changed) {
        assert.equal(last.revision, first.revision);
        assert.equal(publications.length, 0);
    }
    if (changed) {
        const [capture] = writes('capture', 'owner');
        assert.equal(capture.sourceTag, 'cem-select');
        assert.equal(capture.revision, first.revision + 1);
        assert.equal(last.revision, capture.revision);
        const snapshot = (host, token) => writes('snapshot', host).find(e => e.renderToken === token);
        const applied = (host, token) => steps('published').find(e =>
            e.source === host && e.renderToken === token && e.status === 'applied');
        const data = writes('attribute', 'dialog').find(e => e.name === 'data-cem-data-revision');
        assert.equal(data.source, 'owner');
        const owner = snapshot('owner', data.renderToken);
        assert.equal(owner.rendered, value);
        order(capture, owner, data, applied('owner', data.renderToken));
        const request = writes('attribute', 'chooser').find(e => e.name === 'value-request');
        if (request) {
            const dialog = snapshot('dialog', request.renderToken);
            assert.equal(request.source, 'dialog');
            const scalar = writes('attribute', 'chooser').find(e => e.name === 'value');
            assert.equal(scalar.renderToken, request.renderToken);
            assert.equal(scalar.to, value);
            assert.equal(dialog.dataRevision, data.to);
            assert.equal(dialog.rendered, value);
            assert.equal(request.to, String(capture.revision));
            assert.equal(dialog.request, request.to);
            const delivered = applied('dialog', request.renderToken);
            order(data, dialog, request, delivered);
            const [model] = writes('model-before', 'chooser');
            if (model) {
                assert.equal(model.valueRequest, request.to);
                assert.deepEqual(model.normalized, [value]);
                const [after] = writes('model-after', 'chooser');
                assert.equal(after.live, value);
                const [choice] = writes('snapshot', 'chooser');
                assert.equal(choice.rendered, value);
                order(delivered, model, after, choice);
                const publication = applied('chooser', choice.renderToken);
                if (publication) {
                    order(choice, publication);
                    checkPlan(s, publication);
                    assert.equal(marker(publication), value);
                    const batch = s.publications.find(b => b.token === choice.renderToken);
                    assert.equal(batch.previous, batch.committed);
                    assert.deepEqual(batch.structural, []);
                    const expected = s.plans[publication.plan].flatMap((node, i) =>
                        (i ? ['aria-selected', 'data-active'] : ['aria-activedescendant'])
                            .map(name => ({ id: s.ids[i], name, to: node[name] })));
                    assert.deepEqual(batch.ops, expected);
                    assert.equal(batch.committed, first.plan);
                    const before = writes('publish', 'chooser').find(e => e.renderToken === batch.token);
                    assert.equal(before.live, value);
                    const receipts = steps('owner-markers');
                    assert.equal(receipts.length, ownerMarkers ? 1 : 0);
                    const receipt = receipts[0];
                    if (receipt?.writes) {
                        order(after, receipt, choice);
                        assert.equal(receipt.ownerToken, owner.renderToken);
                        assert.equal(receipt.dialogToken, dialog.renderToken);
                        assert.equal(receipt.revision, capture.revision);
                        assert.equal(receipt.plan, first.plan);
                        assert.equal(receipt.writes.length, 5);
                        assert.equal(marker(after), first.live);
                        assert.equal(marker(receipt), value);
                        assert.equal(marker(before), value);
                        count('ownerUpdates');
                    } else {
                        if (receipt) assert.equal(receipt.refused, 'inactive');
                        assert.equal(marker(before), first.live);
                    }
                    order(choice, before, publication);
                    count('published');
                } else count('pendingChooser');
            } else count('pendingModel');
        } else count('pendingDialog');
    }
    for (const [name, point] of Object.entries({ frames, focus, tab, second, resolved, end, ready, key: last })) {
        assert.equal(point.owner, value);
        const phase = point.scalar !== value ? 'dialog' : point.live !== value ? 'model' :
            marker(point) !== value ? 'markers' : 'aligned';
        count(name + '-' + phase);
    }
}

const files = process.argv.slice(2);
assert.ok(files.length && new Set(files).size === files.length);
const results = {};
for (const file of files) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.traceSetup && p.revealChooser && p.chooserGeometry && p.activeMarkers &&
        p.guardDenseEdits && p.protectSilentRepeat && p.originalReplay === 'guard' && p.lateChooser === 'guard' &&
        p.denseScalar === 'guard' && p.engine === 'firefox' && p.width === 320 && p.closeReconcile === 'apply');
    assert.equal(p.rows.length, 24);
    const stats = results[p.freshReopen ? 'fresh' : 'reuse'] ??= {};
    for (const row of p.rows) audit(row, stats, p.ownerMarkers);
}
console.log(JSON.stringify(results, null, 2));
