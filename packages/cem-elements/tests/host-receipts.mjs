import assert from 'node:assert/strict';

export async function verifyHostReceipts({ page, mode, xml, draft, dialog, inspect, errors, destination }) {
    const service = (method, ...args) => page.evaluate(([method, args]) => window.fixture.receipts[method](...args), [method, args]);
    const state = () => service('state');
    const mount = () => page.evaluate(() => window.fixture.mount('A'));
    const unmount = () => page.evaluate(() => window.fixture.unmount('A'));
    const read = reader => service('read', reader);
    const resultLog = [];
    async function dispatch(label, apply, immediate = false) {
        const before = await state();
        await service('prepare', apply, immediate);
        await draft('A').focus();
        await page.locator('#file').click();
        await page.locator('#save').click();
        await dialog('A').getByRole('textbox').fill(destination + '-' + label);
        await dialog('A').getByRole('combobox').selectOption('text/markdown');
        await dialog('A').locator('[submit-role=accept]').click();
        await page.waitForFunction(n => window.fixture.receipts.state().attempts.length === n, before.attempts.length + 1);
        const after = await state(), operationId = after.attempts.at(-1);
        assert.deepEqual(after.menuResults, resultLog);
        const [request, start] = after.events.slice(before.events.length);
        assert.equal(request.phase, 'request');
        assert.deepEqual(start, { ...request, phase: 'start' });
        assert.equal(request.id, 'A');
        assert.notEqual(request.invocationId, operationId);
        return { operationId, invocationId: request.invocationId };
    }
    async function expectMenu(call, status) {
        resultLog.push({ invocationId: call.invocationId, status });
        await page.waitForFunction(n => window.fixture.receipts.state().menuResults.length >= n, resultLog.length);
        assert.deepEqual((await state()).menuResults, resultLog);
    }
    async function checkReceipts(call, outcome, opposite) {
        const records = (await inspect()).checkpoint.receipt.operations;
        assert.deepEqual(records.filter(record => record.operationId === call.operationId),
            [{ instanceId: 'A', operationId: call.operationId, outcome }]);
        const { seal } = await state();
        assert.ok(Number.isSafeInteger(seal));
        await service('confirm', call.operationId, outcome);
        await assert.rejects(service('confirm', call.operationId, opposite), /cem\.checkpoint\.operations\.reconciliation/);
        assert.equal((await state()).seal, seal, 'duplicate and conflicting evidence preserve the published checkpoint');
        assert.deepEqual((await inspect()).checkpoint.receipt.operations, records);
        assert.deepEqual((await state()).menuResults, resultLog);
    }

    // The host can settle independently while the writing editor is entirely absent.
    const saved = await dispatch('saved', true);
    await service('grant', 'original', 'A', saved.operationId);
    assert.equal(await read('original'), 'unknown');
    await unmount();
    assert.equal(await page.locator('#A').count(), 0);
    assert.equal(await read('original'), undefined);
    await service('confirm', saved.operationId, 'acknowledged');
    await expectMenu(saved, 'succeeded');
    assert.deepEqual((await state()).results, []);
    await mount();
    await page.evaluate(() => window.fixture.grant('A', false));
    assert.equal(await read('original'), undefined);
    assert.equal(await read('replacement'), undefined);
    await service('grant', 'sibling', 'B', saved.operationId);
    assert.equal(await read('sibling'), undefined);
    await service('grant', 'replacement', 'A', saved.operationId);
    assert.equal(await read('replacement'), 'acknowledged');
    await draft('A').focus();
    await page.locator('#file').click();
    assert.ok(await page.locator('#save').isDisabled(), 'status access grants no write');
    await page.keyboard.press('Escape');
    await checkReceipts(saved, 'acknowledged', 'not-applied');
    await service('reply', saved.operationId, 'not-applied');
    assert.deepEqual((await state()).events.map(e => e.phase), ['request', 'start']);
    assert.deepEqual((await state()).results, []);
    assert.deepEqual((await state()).menuResults, resultLog);
    assert.equal((await inspect()).lastContentType, null);
    await service('revoke', 'replacement');
    assert.equal(await read('replacement'), undefined);

    // Confirmed non-commit is terminal in the opposite direction too.
    await page.evaluate(() => window.fixture.grant('A', true));
    const failed = await dispatch('failure', false);
    await service('reply', failed.operationId, 'not-applied');
    await expectMenu(failed, 'failed');
    await checkReceipts(failed, 'not-applied', 'acknowledged');
    await service('grant', 'failed', 'A', failed.operationId);
    assert.equal(await read('failed'), 'not-applied');
    assert.deepEqual((await state()).results, [{ id: 'A', generation: 2, invocationId: failed.invocationId, status: 'failed' }]);

    // Losing the reply after a real commit cannot establish whether the save happened.
    const uncertain = await dispatch('uncertain', true);
    await service('reply', uncertain.operationId, 'missing');
    await expectMenu(uncertain, 'failed');
    const terminal = await state();
    assert.deepEqual(terminal.results.at(-1), { id: 'A', generation: 2, invocationId: uncertain.invocationId,
        status: 'failed', code: 'outcome-unknown' });
    await unmount();
    await mount();
    await service('grant', 'late', 'A', uncertain.operationId);
    assert.equal(await read('late'), 'unknown');
    await service('confirm', uncertain.operationId, 'acknowledged');
    assert.equal(await read('late'), 'acknowledged');
    await checkReceipts(uncertain, 'acknowledged', 'not-applied');
    assert.deepEqual((await state()).results, terminal.results);
    assert.deepEqual((await state()).events, terminal.events);
    assert.equal((await inspect()).lastContentType, null);

    // Reload the top-level host with an outstanding operation and no retained receipt.
    const lost = await dispatch('lost', true);
    await service('grant', 'lost', 'A', lost.operationId);
    assert.equal(await read('lost'), 'unknown');
    assert.deepEqual((await state()).attempts, [saved, failed, uncertain, lost].map(call => call.operationId));
    await page.reload();
    await page.evaluate(async ([mode, xml]) => {
        const manifest = new DOMParser().parseFromString(xml, 'application/xml');
        manifest.querySelector('deliver-result').remove();
        window.fixture = await (await import('/fixture.mjs')).start(mode, new XMLSerializer().serializeToString(manifest), 'host-receipts');
    }, [mode, xml]);
    assert.equal(await read('lost'), undefined);
    await service('grant', 'fresh', 'A', lost.operationId);
    assert.equal(await read('fresh'), undefined);
    await assert.rejects(service('confirm', lost.operationId, 'acknowledged'), /cem\.checkpoint\.operations\.reconciliation/);
    assert.deepEqual((await inspect()).checkpoint.receipt.operations, []);
    const fresh = await state();
    assert.deepEqual([fresh.attempts, fresh.menuResults, fresh.results, fresh.events], [[], [], [], []]);
    // The new host permits execution but its manifest grants no caller result.
    resultLog.length = 0;
    const immediate = await dispatch('no-delivery', false, true);
    assert.notEqual(immediate.operationId, lost.operationId);
    const completed = await state();
    assert.deepEqual(completed.events.map(e => e.phase), ['request', 'start', 'result']);
    assert.deepEqual(completed.results, [{ id: 'A', generation: 1, invocationId: immediate.invocationId, status: 'failed' }]);
    assert.deepEqual(completed.menuResults, []);
    assert.deepEqual(completed.attempts, [immediate.operationId]);
    assert.deepEqual(errors, []);
}
