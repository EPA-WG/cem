import assert from 'node:assert/strict';

// Reconstruct provenance from actual writes independently of the hook.
// A model read can have a newer revision than the owner snapshot.
export function auditDenseScalar(history, stats) {
    const counts = stats.scalar;
    const reads = history.filter(e => e.op === 'dense-scalar');
    const model = e => e.host === 'original' && e.op === 'model-before' && e.valueRequest === null;
    assert.deepEqual(history.filter(model), reads.filter(e => !e.skip).map(e => history[history.indexOf(e) + 1]));
    const index = event => history.indexOf(event);
    const prior = (event, match) => history.slice(0, index(event)).findLast(match);
    // A skipped read produces no model assignment. Independently require
    // a decision on the first render of each changed dense projection.
    for (const [i, event] of history.entries()) {
        if (event.op !== 'perform' || event.host !== 'original') continue;
        const write = prior(event, e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
        if (!write) continue;
        const previous = prior(event, e => e.op === 'model-after' && e.host === 'original');
        if (previous?.raw === write.to) continue;
        const snapshot = prior(write, e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === write.renderToken);
        if (!snapshot || prior(snapshot, e => e.op === 'capture')?.sourceTag !== 'cem-select') continue;
        const decision = history[i + 1];
        assert.ok(decision?.op === 'dense-scalar' && decision.host === 'original' &&
            decision.previous === previous?.raw && decision.raw === write.to, 'Missing dense scalar decision');
    }
    for (const read of reads) {
        const write = prior(read, e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
        assert.ok(write?.source === 'owner' && write.to === write.attempted && write.to === read.raw);
        const commit = prior(write, e => e.op === 'publish' && e.host === 'owner');
        assert.equal(commit?.renderToken, write.renderToken);
        const snapshot = prior(commit, e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === write.renderToken);
        assert.ok(snapshot && snapshot.rendered === write.to && snapshot.value === write.to);
        const dense = prior(snapshot, e => e.op === 'capture');
        assert.ok(dense?.sourceTag === 'cem-select' && dense.rev === snapshot.rev && dense.value === write.to);
        assert.ok(read.eligible && read.raw !== read.previous && read.ownerToken === write.renderToken &&
            read.origin === dense.rev && read.scalar === dense.value);
        const latest = prior(read, e => e.op === 'capture');
        assert.ok(latest.rev === read.rev && latest.value === read.value);
        const conflict = dense.rev < latest.rev && dense.value !== latest.value;
        // Keep newer chooser and original edits separate. Only the
        // second-return comparison can opt into guarding both.
        const sameRoute = stats.secondReturn && conflict && latest.sourceTag === 'cem-select';
        const reversal = conflict && read.live === latest.value;
        if (sameRoute) {
            const closing = prior(read, e => e.step === 'closing');
            assert.ok(closing && closing.rev === dense.rev && latest.rev === dense.rev + 1 &&
                index(latest) > index(closing));
            counts.sameRoute++;
        } else if (conflict) {
            assert.equal(latest.sourceTag, 'cem-dialog');
            if (reversal) {
                counts.atRisk++;
                if (index(write) < index(latest)) counts.writtenBeforeEdit++;
                const focus = prior(read, e => e.step === 'focusin');
                if (index(focus) > index(latest) && focus.button === 'Larger priority choices') counts.afterReturn++;
            } else counts.ownerAhead++;
        } else counts.current++;
        assert.equal(read.conflict, conflict);
        const protectedSource = !sameRoute || stats.guardDenseEdits === true;
        assert.equal(read.stale, reversal && protectedSource);
        assert.equal(read.skip, reversal && protectedSource && stats.denseScalar === 'guard');
        const next = history[index(read) + 1];
        if (read.skip) {
            assert.ok(next.op === 'slices' && next.host === 'original' && next.silent &&
                next.rev === read.rev && next.incoming === read.live);
            const later = history.slice(index(read) + 1);
            if (sameRoute) {
                auditDenseFollowUp(later, read);
                counts.sameRouteSkipped++;
                continue;
            }
            counts.skipped++;
            const request = later.find(e => e.op === 'original-read');
            // A new dense edit can supersede the chooser before its request
            // is issued. Require an actual newer capture and consumption.
            if (stats.secondReturn && !request) {
                const edit = later.find(e => e.op === 'capture');
                const current = later.find(e => e.op === 'dense-scalar');
                assert.ok(edit?.sourceTag === 'cem-select' && edit.rev === read.rev + 1 &&
                    current?.rev === edit.rev && current.value === edit.value && current.raw === edit.value && !current.skip);
                counts.superseded++;
                continue;
            }
            assert.ok(request && !request.skip && request.rev === read.rev && request.request === String(read.rev) &&
                request.previous === read.previous && request.raw === read.live && request.live === read.live);
            counts.acknowledged++;
        } else {
            const after = history[index(read) + 2];
            assert.ok(model(next) && next.raw === read.raw && next.local === read.live && next.rev === read.rev &&
                next.initialized && !next.typed && !next.payloadChanged && !next.modeChanged &&
                next.authoredValueChanged && !next.valueRequested);
            assert.deepEqual(next.normalized, [read.raw]);
            assert.ok(after.op === 'model-after' && after.host === 'original' &&
                after.token === next.token && after.rev === read.rev && after.local === read.raw);
            if (sameRoute && reversal) {
                counts.sameRouteReversed++;
                const recovery = history.slice(index(after) + 1).find(model);
                if (recovery?.rev === latest.rev && recovery.raw === latest.value &&
                    history[index(recovery) + 1].local === latest.value) counts.sameRouteRecovered++;
            } else if (reversal) counts.reversed++;
        }
    }
    if (!reads.length) counts.noRead++;
}

// A skipped dense edit preserves the last authored value. The next
// projection already matches it, so expect a render without reassignment.
export function auditDenseFollowUp(later, read) {
    assert.equal(read.previous, read.live);
    assert.ok(!later.some(e => e.op === 'capture' ||
        (e.host === 'original' && (e.op === 'model-before' || e.op === 'original-read'))));
    const original = later.filter(e => e.host === 'original');
    assert.ok(later[0].op === 'slices' && later[0].host === 'original' && later[0].rev === read.rev);
    const writes = original.filter(e => e.op === 'attribute' && e.name === 'value');
    assert.equal(writes.length, 1);
    const [write] = writes;
    assert.ok(write.source === 'owner' && write.rev === read.rev && write.attempted === read.live &&
        write.to === read.live && write.from === read.raw);
    const owner = later.slice(0, later.indexOf(write)).filter(e =>
        e.host === 'owner' && e.renderToken === write.renderToken);
    assert.deepEqual(owner.map(e => e.op), ['snapshot', 'publish']);
    assert.ok(owner[0].rendered === read.live && owner.every(e => e.rev === read.rev && e.value === read.live));
    const follow = original.slice(original.indexOf(write) + 1);
    const published = follow.findLast(e => e.op === 'publish');
    assert.ok(published && published.rev === read.rev);
    const rendered = follow.slice(0, follow.indexOf(published)).find(e =>
        e.op === 'snapshot' && e.renderToken === published.renderToken);
    assert.ok(rendered?.rendered === read.live && rendered.rev === read.rev);
    assert.ok(original.filter(e => e.op === 'slices').every(e => e.silent && e.incoming === read.live));
    assert.equal(later.at(-1).lists[0].live, read.live);
    return write;
}
