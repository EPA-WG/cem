import assert from 'node:assert/strict';

export async function verifyDestinationOutcomes({ page, scenario, draft, dialog, destination, writes, errors }) {
    const browser = scenario.includes('browser'), custom = scenario.endsWith('custom');
    const task = dialog('A'), field = task.getByRole('textbox'), format = task.getByRole('combobox');
    const accept = task.locator('[submit-role=accept]');
    const messages = [], operations = [], results = [];
    page.on('console', message => messages.push(message.text()));
    const privateService = id => page.evaluate(id => window.fixture.files.state(id), id);
    const pinnedDocument = async () => (await page.evaluate(() => window.fixture.documents('A')))[0];
    const behave = next => page.evaluate(next => window.fixture.files.behave(next), next);
    let downloads = 0;
    page.on('download', () => downloads++);

    // Keep probes of private service state outside the public snapshot inspected here.
    async function channels(stage) {
        const { state, handleExposed } = await page.evaluate(async () => {
            const state = await window.fixture.inspect();
            let handleExposed = false;
            JSON.stringify(state, (_, value) => {
                if (Object.prototype.toString.call(value) === '[object FileSystemFileHandle]') handleExposed = true;
                return value;
            });
            return { state, handleExposed };
        });
        assert.equal(handleExposed, false, stage + ': private handle escaped');
        const visible = await Promise.all(page.frames().map(frame => frame.evaluate(() => ({
            events: window.projections, local: { ...localStorage }, session: { ...sessionStorage },
        }))));
        assert.ok(!JSON.stringify([state, visible, errors, messages]).includes(destination), stage + ': private destination escaped');
        for (const { snapshot, exported, island } of Object.values(state.snapshots)) {
            assert.deepEqual(Object.keys(snapshot.formData), ['draft']);
            assert.deepEqual(Object.keys(snapshot.validationState), ['draft']);
            assert.ok(exported.formData && exported.eventPayloads && island.includes('data-cem-island'));
        }
        for (const guard of state.guards) assert.deepEqual(Object.keys(guard).sort(), ['commandId', 'id', 'invocationId']);
        for (const event of state.observations) {
            const keys = ['commandId', 'id', 'invocationId', 'phase'];
            if (event.phase === 'result') keys.push('status');
            assert.deepEqual(Object.keys(event).sort(), keys.sort());
            assert.equal(event.id, 'A');
        }
        assert.deepEqual(state.shared.A, state.shared.B);
        assert.deepEqual(Object.keys(state.shared.A), ['format']);
        return state;
    }
    async function edit(id, value) {
        const field = draft(id);
        await field.click();
        await field.fill(value);
        const [model] = await page.evaluate(id => window.fixture.documents(id), id);
        assert.equal(model.content, value, 'edit reached the document provider');
    }
    async function open(download = false) {
        await draft('A').focus();
        await page.locator('#file').click();
        const item = download ? page.locator('[command-id="file.download-copy"]') : page.locator('#save');
        if (download) assert.equal(await item.textContent(), 'Télécharger une copie');
        await item.click();
        await task.waitFor();
        assert.equal(await task.locator('span[slot=label]').count(), custom ? 1 : 0);
        assert.equal(await dialog('B').count(), 0);
    }
    async function fill(name, type = 'text/markdown') {
        await field.fill(name);
        await format.selectOption(type);
    }
    async function settled(status, evidence, download = false) {
        const source = download ? 'downloadResults' : 'menuResults';
        await page.waitForFunction(([download, count]) => {
            const { files, menuResults } = window.fixture;
            return (download ? files.downloadResults : menuResults).length >= count;
        }, [download, download ? 1 : results.length + 1]);
        const state = await channels(status);
        const result = state[source].at(-1);
        assert.deepEqual(result, { invocationId: result.invocationId, status, ...(download ? { code: 'download-requested' } : {}) });
        assert.ok(result.invocationId && !results.some(r => r.invocationId === result.invocationId));
        if (!download) {
            results.push(result);
            assert.deepEqual(state.menuResults, results);
            assert.deepEqual(state.results.map(({ id, status, invocationId }) => ({ id, status, invocationId })),
                results.map(r => ({ id: 'A', ...r })));
        }
        assert.equal(state.observations.filter(e => e.invocationId === result.invocationId && e.phase === 'result').length, 1);
        if (evidence) operations.push(evidence);
        assert.deepEqual(state.checkpoint.receipt.operations.map(r => r.outcome), operations);
        assert.equal(await task.count(), 0);
        return state;
    }
    function saved(state) { return [state.destination ?? null, state.revision ?? null, state.dirty]; }

    await edit('B', 'Public sibling edit');
    const sibling = await privateService('B');
    await open();
    const cancelledName = 'cancel-' + destination;
    await field.fill(cancelledName);
    assert.deepEqual(await field.evaluate(input => {
        input.ownerDocument.defaultView.retiredDraft = () => !input.isConnected && input.value === '';
        return [...new FormData(input.form)];
    }), []);
    const editing = await channels('editing');
    assert.ok(JSON.stringify(editing.snapshots.B.snapshot).includes('Public sibling edit'), 'positive control for snapshot capture');
    assert.ok((await Promise.all(page.frames().map(f => f.evaluate(() => window.projections))))
        .some(events => events.some(e => e.value === 'Public sibling edit')), 'positive control for event capture');
    await accept.click();
    assert.ok(await format.evaluate(select => select.validity.valueMissing));
    assert.equal((await channels('invalid input')).menuResults.length, 0);
    await page.evaluate(() => window.fixture.beginFrench());
    await channels('pending locale');
    await page.evaluate(() => window.fixture.apply());
    await page.waitForFunction(() => document.querySelector('#file').textContent === 'Fichier');
    await page.evaluate(() => window.fixture.confirm());
    assert.equal(await field.inputValue(), cancelledName);
    assert.equal(await task.getAttribute('lang'), 'fr');
    await channels('localized draft');
    await page.keyboard.press('Escape');
    await settled('cancelled');
    assert.ok(await draft('A').evaluate(el => el.ownerDocument.defaultView.retiredDraft()));
    assert.deepEqual(saved(await privateService('A')), [null, null, true]);
    assert.deepEqual((await privateService('A')).requests, []);

    let previous = [null, null, true];
    if (browser) {
        // Establish an actual previous destination and saved revision before exercising failures.
        const baseline = await pinnedDocument();
        await open(); await fill('original.txt', 'text/plain'); await accept.click();
        await settled('succeeded', 'acknowledged');
        assert.deepEqual(saved(await privateService('A')), ['chosen-original.txt', baseline.revision, false]);
        await edit('A', 'Unsaved revision for picker tests');
        previous = ['chosen-original.txt', baseline.revision, true];
        for (const [decision, status] of [['deny', 'unavailable'], ['dismiss', 'cancelled'], ['fail-close', 'failed']]) {
            await behave(decision);
            const name = decision + '-' + destination;
            await open(); await fill(name); await accept.click();
            const state = await settled(status, 'not-applied');
            const service = await privateService('A');
            assert.deepEqual(saved(service), previous);
            assert.equal(service.requests.at(-1), name);
            assert.equal(state.shared.B.format, 'text/plain');
            assert.equal(downloads, 0);
            assert.equal(await page.evaluate(() => window.fixture.files.bytes('A', 'chosen-original.txt')), baseline.content);
            if (decision === 'fail-close') {
                assert.equal(await page.evaluate(name => window.fixture.files.bytes('A', 'chosen-' + name), name), 'Existing destination contents',
                    'failed close preserves the previous bytes');
            }
        }
    }
    // Editing after dispatch must not advance the saved revision past the bytes committed.
    await edit('A', 'Pinned bytes before dispatch');
    const pinned = await pinnedDocument();
    await behave('hold');
    await open(); await fill(destination); await accept.click();
    await page.waitForFunction(() => window.fixture.files.waiting());
    const pending = await channels('pending commit');
    assert.equal(pending.checkpoint.receipt.operations.at(-1).outcome, 'unknown');
    assert.equal(pending.menuResults.length, results.length);
    assert.deepEqual(saved(await privateService('A')), previous);
    await edit('A', 'New edit while the file is closing');
    await page.evaluate(() => window.fixture.files.release());
    const success = await settled('succeeded', 'acknowledged');
    assert.equal(success.shared.A.format, 'text/markdown');
    const committed = await privateService('A');
    const chosen = browser ? 'chosen-' + destination : destination;
    assert.deepEqual(saved(committed), [chosen, pinned.revision, true]);
    assert.equal(committed.requests.at(-1), destination);
    assert.equal(await draft('A').inputValue(), 'New edit while the file is closing');
    if (browser) {
        assert.equal(await page.evaluate(name => window.fixture.files.bytes('A', name), chosen), pinned.content);
        const copy = await pinnedDocument(), name = 'copy-' + destination;
        await open(true); await fill(name, 'text/plain');
        const requested = page.waitForEvent('download', { timeout: 10000 });
        await accept.click();
        const download = await requested;
        assert.equal(download.suggestedFilename(), name);
        const chunks = [];
        for await (const chunk of await download.createReadStream()) chunks.push(chunk);
        assert.equal(Buffer.concat(chunks).toString('utf8'), copy.content);
        const handedOff = await settled('succeeded', 'acknowledged', true);
        assert.equal(await page.getByLabel('Download status').textContent(), 'Download requested');
        assert.equal(handedOff.shared.B.format, 'text/markdown');
        assert.deepEqual(await privateService('A'), committed);
        assert.equal(downloads, 1);
        assert.deepEqual(writes, []);
    } else {
        assert.deepEqual(writes.map(w => [w.document, w.parameters.filePath]), [[pinned, destination]]);
    }
    assert.deepEqual(await privateService('B'), sibling);
    assert.deepEqual(errors, []);
}
