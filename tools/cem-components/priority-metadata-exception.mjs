import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// Disposable PS-01 page only. Keep the projection writes, the mutation
// observer and all pending work. Match one rejected publication to one
// delivery on the retained Priority chooser.
export function installMetadataProbe(demo, { mode, controls }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog');
    const ownerOf = host => runtime.sliceEventBindings.get(host)?.instance.deref();
    const owner = ownerOf(dense);
    const probe = window.ps01;
    const artifact = 'data-cem-template-artifact-id', revision = 'data-cem-data-revision';
    const snapshot = () => JSON.stringify(runtime.readInstanceSnapshot(peer).payload);
    const payload = snapshot();
    const rows = [...peer.querySelectorAll('[role=option]')];
    let publishing, pending;
    const within = (source, commit) => {
        const outer = publishing;
        publishing = { source };
        try { return commit(); } finally { publishing = outer; }
    };
    const publish = runtime.publishElementPlacements;
    runtime.publishElementPlacements = function (host, ...args) {
        if (host !== surface) return publish.call(this, host, ...args);
        return within('dialog', () => publish.call(this, host, ...args));
    };
    if (controls) probe.fixtureMarkers = (change, scenario) => {
        const reject = () => peer.setAttribute('value', 'low');
        if (scenario === 'separate publication') within('fixture', reject);
        within('fixture', () => {
            if (scenario !== 'unrelated markers' && scenario !== 'separate publication') reject();
            change?.(peer);
            peer.setAttribute(artifact, peer.getAttribute(artifact));
            const current = peer.getAttribute(revision);
            peer.setAttribute(revision, scenario === 'same revision' ? current : String(Number(current) + 1));
        });
    };
    probe.rejectedValue = () => {
        if (publishing) publishing.rejected = true;
    };
    const write = peer.setAttribute;
    peer.setAttribute = function (name, value) {
        const before = this.getAttribute(name);
        const result = write.call(this, name, value);
        const frame = publishing;
        if (!frame?.rejected) return result;
        if (name === 'value') {
            frame.raw = before;
            frame.rejected = before === this.getAttribute(name) && before !== null;
        } else if (name === artifact && before && before === this.getAttribute(name)) {
            frame.artifact = before;
        } else if (name === revision && frame.artifact && before !== this.getAttribute(name)) {
            frame.revision = this.getAttribute(name);
            pending = frame;
            // The observer was queued by the actual marker writes. Never
            // let a missing delivery authorize a later, unrelated batch.
            queueMicrotask(() => { if (pending === frame) pending = undefined; });
        } else frame.rejected = false;
        return result;
    };

    const handle = runtime.handleInstanceMutations;
    runtime.handleInstanceMutations = function (host, compiled, island, state, records) {
        if (host !== peer) return handle.apply(this, arguments);
        const frame = pending;
        pending = undefined;
        const names = records.map(r => r.target === peer && r.type === 'attributes' ? r.attributeName : r.type);
        const markers = names.length === 2 && names[0] === artifact && names[1] === revision;
        const retained = owner?.isConnected && ownerOf(dense) === owner && ownerOf(surface) === owner &&
            demo.contains(dense) && demo.contains(surface) && surface.contains(peer) &&
            rows.length === 3 && rows.every(row => peer.contains(row));
        const raw = peer.getAttribute('value');
        const consumed = probe.lastConsumed(peer);
        const eligible = !!(markers && frame?.rejected && retained && raw === frame.raw && raw === consumed &&
            peer.getAttribute(artifact) === frame.artifact && peer.getAttribute(revision) === frame.revision &&
            !peer.form && !peer.multiple && !peer.hasAttribute('value-request') && !peer.hasAttribute('selected-values') &&
            snapshot() === payload);
        const skip = eligible && mode === 'skip';
        const before = probe.childStatus();
        const result = skip ? undefined : handle.apply(this, arguments);
        probe.work('metadata-batch', { names, source: frame?.source, eligible, skip, raw, consumed,
            before, after: probe.childStatus(), artifact: peer.getAttribute(artifact), revision: peer.getAttribute(revision) });
        return result;
    };
}

export function verifyMetadataTrace(row, mode) {
    const { trace, failures } = row;
    const batches = trace.filter(e => e.op === 'metadata-batch');
    if (batches.filter(e => !e.skip).length !== trace.filter(e => e.op === 'request').length)
        failures.push('chooser request accounting');
    for (const [i, batch] of trace.entries()) {
        if (batch.op !== 'metadata-batch') continue;
        const { names, before, after } = batch;
        if (batch.skip !== (mode === 'skip' && batch.eligible)) failures.push('metadata mode');
        if (!batch.skip) {
            if (after.token === before.token) failures.push('missing ordinary chooser request');
            continue;
        }
        const history = trace.slice(0, i);
        const writes = history.filter(e => e.op === 'host-write').slice(-3);
        const [value, artifact, revision] = writes;
        const rejection = history.findLast(e => e.step === 'stale-write' && e.route === 1 && e.name === 'value');
        if (names.join() !== 'data-cem-template-artifact-id,data-cem-data-revision' ||
            !['dialog', 'fixture'].includes(batch.source) || batch.raw !== batch.consumed || value?.name !== 'value' ||
            !rejection || rejection.next !== value.attempted || rejection.required === rejection.next ||
            value.from !== value.to || value.to !== batch.raw || artifact?.name !== names[0] ||
            artifact.from !== artifact.to || artifact.to !== batch.artifact || revision?.name !== names[1] ||
            revision.from === revision.to || revision.to !== batch.revision ||
            JSON.stringify(before) !== JSON.stringify(after)) failures.push('metadata scope');
    }
}

// Deliberately generate known batches on a separate stationary document.
// These controls do not count as natural timing or reopening evidence.
export async function verifyMetadataContract({ demo, page, trigger, dialog, report, save }) {
    const controls = await demo.evaluate(async node => {
        const probe = window.ps01, runtime = window.cemPlaygroundRuntime;
        const [dense, peer] = node.querySelectorAll('cem-select');
        const owner = runtime.sliceEventBindings.get(dense).instance.deref();
        const other = document.querySelector('cem-select[label="Reviewer"]');
        const results = [];
        const markers = ['skip', 'unrelated markers', 'separate publication', 'same revision', 'coalesced markers'];
        for (const name of ['owner', ...markers, 'accepted value', 'other control']) {
            probe.start();
            const before = runtime.renderTokens.get(other);
            if (name === 'owner') runtime.setInstanceSlices(owner, { priority: 'high' });
            if (markers.includes(name)) probe.fixtureMarkers(undefined, name);
            if (name === 'coalesced markers') probe.fixtureMarkers();
            if (name === 'accepted value') probe.fixtureMarkers(host => host.setAttribute('value', 'high'));
            if (name === 'other control') other.setAttribute('value', 'grace');
            await probe.settle();
            await runtime.whenRenderSettled(other);
            results.push({ name, ...probe.finish(), value: peer.value, other: other.value,
                otherRendered: before !== runtime.renderTokens.get(other) });
        }
        return results;
    });
    report.rows.push(...controls);
    await save('ps01', report);
    // A label record mixed with the markers must render. While it is
    // pending a second, eligible batch must leave that exact request alone.
    await page.evaluate(() => {
        window.ps01.start('peer');
        window.ps01.fixtureMarkers(host => host.setAttribute('label', 'Priority level'));
    });
    await page.waitForFunction(() => window.ps01.held(), null, { timeout: 5000 });
    await page.evaluate(() => window.ps01.fixtureMarkers());
    await trigger.press('Enter');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-busy', 'true');
    await expect(demo.locator('cem-dialog dialog')).toBeHidden();
    await page.evaluate(() => window.ps01.release());
    await expect(dialog.getByRole('listbox', { name: 'Priority level', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    report.rows.push({ name: 'held label', ...await page.evaluate(() => window.ps01.finish()) });
    await save('ps01', report);

    // Deliver a second publication during the observer checkpoint, after
    // the accepted write but before its queued render can consume it.
    report.rows.push(await demo.evaluate(async node => {
        const probe = window.ps01, runtime = window.cemPlaygroundRuntime;
        const [dense, peer] = node.querySelectorAll('cem-select');
        const owner = runtime.sliceEventBindings.get(dense).instance.deref();
        const observer = new MutationObserver(() => {
            observer.disconnect();
            probe.fixtureMarkers();
        });
        probe.start();
        observer.observe(peer, { attributeFilter: ['value'] });
        try {
            runtime.setInstanceSlices(owner, { priority: 'normal' });
            await probe.settle();
            return { name: 'unconsumed value', ...probe.finish(), consumed: probe.lastConsumed(peer) };
        } finally { observer.disconnect(); }
    }));
    await save('ps01', report);

    const payload = await demo.evaluate(async node => {
        const probe = window.ps01;
        const peer = node.querySelector('cem-dialog cem-select');
        probe.start();
        probe.fixtureMarkers(host => {
            const island = host.querySelector('template[data-cem-island=instance]');
            island.content.querySelector('cem-option[value="low"]').textContent = 'Lower priority';
        });
        await probe.settle();
        return { name: 'payload', ...probe.finish(), label: peer.querySelector('[role=option]').textContent.trim() };
    });
    report.rows.push(payload);
    // The payload now differs from the initial static fixture even though
    // this new delivery contains only the two marker records.
    report.rows.push(await page.evaluate(async () => {
        const probe = window.ps01;
        probe.start();
        probe.fixtureMarkers();
        await probe.settle();
        return { name: 'changed payload retained', ...probe.finish() };
    }));
    for (const row of report.rows) {
        row.failures = [];
        verifyMetadataTrace(row, report.metadata);
    }
    await save('ps01', report);
    for (const row of report.rows) {
        assert.deepEqual(row.failures, [], row.name);
        assert.ok(row.retained && !row.diagnostics.length, row.name);
        const requests = row.trace.filter(e => e.op === 'request');
        const batches = row.trace.filter(e => e.op === 'metadata-batch');
        const skips = batches.filter(e => e.skip);
        assert.equal(skips.length, ['skip', 'held label'].includes(row.name) ? 1 : 0, row.name);
        const expected = { skip: 0, 'other control': 0, 'unconsumed value': 2 }[row.name] ?? 1;
        assert.equal(requests.length, expected, row.name);
        const markers = ['data-cem-template-artifact-id', 'data-cem-data-revision'];
        if (['separate publication', 'same revision', 'coalesced markers'].includes(row.name)) {
            const writes = row.trace.filter(e => e.op === 'host-write' && e.name === markers[1]);
            const count = row.name === 'coalesced markers' ? 2 : 1;
            assert.equal(row.trace.filter(e => e.step === 'stale-write' && e.route === 1 && e.name === 'value').length, count);
            assert.deepEqual(batches[0].names, count === 2 ? [...markers, ...markers] : markers);
            assert.equal(writes.length, count);
            for (const write of writes) assert.equal(write.from === write.to, row.name === 'same revision');
        }
        if (row.name === 'unconsumed value') {
            assert.deepEqual(batches[0].names, ['value', ...markers]);
            assert.deepEqual(batches[1].names, markers);
            assert.equal(batches[1].source, 'fixture');
            assert.equal(batches[1].raw, 'normal');
            assert.equal(batches[1].consumed, 'high');
            const id = requests[0].requestId;
            assert.ok(id && requests[1].requestId === id);
            const commits = row.trace.filter(e => e.op === 'chooser-commit');
            assert.equal(commits.length, 1);
            assert.equal(commits[0].requestId, id);
            assert.equal(commits[0].status, 'applied');
            assert.equal(row.consumed, 'normal');
            const final = row.trace.at(-1);
            assert.equal(final.value, 'normal');
            for (const list of final.lists) assert.deepEqual(list, {
                live: 'normal', index: 1, values: ['normal'], selected: ['normal'], active: ['normal'], descendant: 'normal',
            });
        }
        if (row.name === 'held label') {
            const wait = row.trace.find(e => e.op === 'wait');
            assert.ok(requests[0].mutations.includes('label') && wait.requestId === requests[0].requestId);
            assert.equal(skips[0].before.requestId, wait.requestId);
            const release = row.trace.findIndex(e => e.step === 'release');
            const ready = row.trace.findIndex(e => e.op === 'ready' && e.wait === wait.wait && !e.failed);
            assert.ok(row.trace.indexOf(wait) < release && release < ready &&
                ready < row.trace.findIndex(e => e.step === 'before-show'));
        }
        if (row.name === 'other control') assert.ok(row.otherRendered && row.other === 'grace');
        if (row.name === 'accepted value') assert.ok(requests[0].mutations.includes('value'));
        if ('value' in row) assert.equal(row.value, 'high');
    }
    assert.equal(payload.label, 'Lower priority');
    assert.ok(payload.trace.some(e => e.op === 'chooser-input' && !e.samePayload));
}
