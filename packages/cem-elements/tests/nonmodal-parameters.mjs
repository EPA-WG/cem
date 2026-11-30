import assert from 'node:assert/strict';

export async function verifyNonmodalParameters({ page, scenario, draft, dialog, inspect, destination, writes }) {
    const task = dialog('A'), file = page.locator('#file'), save = page.locator('#save');
    const focused = field => field.evaluate(el => el.ownerDocument.hasFocus() && el.ownerDocument.activeElement === el);
    const results = [];
    async function invoke(reference = null) {
        await save.evaluate((button, ref) => {
            if (ref === null) button.removeAttribute('command-dialog');
            else button.setAttribute('command-dialog', ref);
        }, reference);
        await draft('A').focus();
        await file.click();
        await save.click();
    }
    async function settle(status, code, ownerLive = true) {
        await page.waitForFunction(async count => (await window.fixture.inspect()).menuResults.length >= count, results.length + 1);
        const state = await inspect(), result = state.menuResults.at(-1);
        assert.deepEqual(result, { invocationId: result.invocationId, status });
        assert.ok(result.invocationId && !results.some(prev => prev.invocationId === result.invocationId));
        results.push(result);
        assert.deepEqual(state.menuResults, results);
        const owners = state.results.filter(r => r.invocationId === result.invocationId);
        assert.deepEqual(owners.map(({ generation, ...r }) => r), ownerLive ? [{ id: 'A', ...result, ...(code ? { code } : {}) }] : []);
        assert.ok(state.results.every(r => r.id === 'A'), 'sibling editor received a result');
        assert.equal(await task.count(), 0);
        assert.equal(await dialog('B').count(), 0);
    }
    async function install(id, reference, marker, variant = 'template') {
        await draft(id).evaluate((field, { reference, marker, variant }) => {
            const doc = field.ownerDocument, template = doc.createElement('template');
            template.innerHTML = '<span></span><form method="dialog">'
                + '<label for="custom-path" text-key="save.filePath"></label><input type="text" id="custom-path" name="filePath">'
                + '<label><span text-key="save.contentType"></span><select name="contentType"><option value=""></option>'
                + '<option value="text/markdown" text-key="save.markdown"></option></select></label>'
                + '<button type="submit" submit-role="accept" text-key="save.submit"></button>'
                + '<button type="submit" submit-role="cancel" text-key="save.cancel"></button></form>';
            template.content.querySelector('span').textContent = marker;
            const form = template.content.querySelector('form');
            if (variant === 'duplicate-field') form.append(form.querySelector('select').cloneNode(true));
            if (variant === 'unknown-field') form.querySelector('input').name = 'other';
            const provider = variant === 'declaration' ? doc.createElement('cem-element') : template;
            if (provider !== template) {
                provider.setAttribute('tag', 'editor-export-form');
                provider.append(template);
            }
            provider.setAttribute('kind', 'parameter-form');
            provider.setAttribute('command-revision', '1');
            provider.id = reference;
            let parent = field.closest('section,main');
            if (variant === 'nested') {
                const child = doc.createElement('cem-application');
                parent.append(child);
                parent = child;
            }
            parent.append(provider);
        }, { reference, marker, variant });
    }
    async function remove(reference) {
        await draft('A').evaluate((field, ref) => {
            for (const el of field.closest('section,main').children) {
                if (el.id === ref) { el.remove(); break; }
            }
        }, reference);
    }
    async function shows() {
        return draft('A').evaluate(field => field.ownerDocument.defaultView.parameterShows);
    }
    await draft('A').evaluate(field => {
        const view = field.ownerDocument.defaultView, prototype = view.HTMLDialogElement.prototype;
        view.parameterShows = 0;
        const show = prototype.show;
        prototype.show = function () { view.parameterShows++; return show.call(this); };
    });
    async function refused(reference, code) {
        const before = await shows(), count = writes.length;
        await invoke(reference);
        await settle('unavailable', code);
        assert.equal(await shows(), before, 'invalid resolution displayed a form');
        assert.equal(writes.length, count);
    }
    if (scenario === 'unsupported-parameter') {
        await refused(null, 'parameters-required');
        return;
    }
    await install('B', 'file.save-as', 'Sibling form');
    await install('A', 'file.save-as', 'Nested form', 'nested');
    await install('A', 'file.save-as', 'Editor A form');
    await install('A', 'export-form', 'A export settings', 'declaration');
    if (scenario === 'definition-form') {
        // The definition names an inherited manifest template even though A has a same-ID form.
        await invoke();
        await task.locator('span[slot=label]').waitFor();
        assert.equal(await task.getByText('Editor A form').count(), 0);
        await page.keyboard.press('Escape');
        await settle('cancelled');
        await invoke('export-form');
        await task.getByText('A export settings').waitFor();
        await page.keyboard.press('Escape');
        await settle('cancelled');
        await refused('missing-export', 'parameter-form-unavailable');
        return;
    }

    await invoke('export-form');
    await task.getByText('A export settings').waitFor();
    assert.ok(await task.evaluate(d => d.open && !d.matches(':modal')));
    const path = task.getByRole('textbox', { name: 'File path' });
    const format = task.getByRole('combobox');
    const accept = task.locator('[submit-role=accept]');
    await accept.click();
    assert.ok(await focused(path));
    assert.ok(await path.evaluate(input => input.validity.valueMissing));
    await path.fill(destination);
    await accept.click();
    assert.ok(await focused(format));
    // A value may pass native select validation yet fail the pinned enum schema.
    await format.evaluate(select => { select.add(new Option('Other', 'other')); select.value = 'other'; });
    await accept.click();
    assert.equal(await format.getAttribute('aria-invalid'), 'true');
    assert.ok(await focused(format));
    const invalid = await inspect();
    assert.deepEqual([writes.length, invalid.menuResults.length, invalid.checkpoint.receipt.operations.length], [0, 0, 0]);
    await format.selectOption('text/markdown');
    assert.equal(await format.getAttribute('aria-invalid'), null);

    await accept.evaluate(button => button.form.requestSubmit());
    assert.ok(await task.isVisible(), 'a submission without a declared submitter cannot resolve the invocation');
    assert.equal(writes.length, 0);
    const [pinned] = await page.evaluate(() => window.fixture.documents('A'));
    await draft('B').fill('Sibling keeps editing');
    await page.evaluate(() => { window.fixture.beginFrench(); window.fixture.apply(); });
    await page.waitForFunction(() => document.querySelector('#file').textContent === 'Fichier');
    await page.evaluate(() => window.fixture.confirm());
    assert.ok(await focused(draft('B')));
    assert.equal(await task.getByRole('textbox', { name: 'Chemin du fichier' }).inputValue(), destination);
    assert.equal(await format.inputValue(), 'text/markdown');
    await accept.evaluate(button => { button.form.requestSubmit(button); button.form.requestSubmit(button); });
    await settle('succeeded');
    assert.ok(await focused(draft('B')));
    assert.deepEqual(writes.map(w => w.document), [pinned]);
    assert.equal(writes[0].parameters.filePath, destination);
    assert.equal(await draft('B').inputValue(), 'Sibling keeps editing');

    // A same-ID lookup, in the absence of an explicit reference, is owner-local.
    await invoke();
    await task.getByText('Editor A form').waitFor();
    await draft('B').focus();
    await task.locator('[submit-role=cancel]').evaluate(button => button.form.requestSubmit(button));
    await settle('cancelled');
    assert.ok(await focused(draft('B')));

    await install('A', 'file.save-as', 'Duplicate resource');
    await refused(null, 'invalid-parameter-form');
    await remove('file.save-as'); await remove('file.save-as');
    for (const variant of ['duplicate-field', 'unknown-field']) {
        await install('A', 'file.save-as', 'Broken resource', variant);
        await refused(null, 'invalid-parameter-form');
        await remove('file.save-as');
    }
    await install('B', 'only-in-B', 'Wrong owner');
    await refused('only-in-B', 'parameter-form-unavailable');

    // With only sibling and nested registrations left, A must generate from its schema.
    await invoke();
    const generatedPath = task.getByRole('textbox', { name: 'Chemin du fichier' });
    await generatedPath.waitFor();
    assert.match(await generatedPath.evaluate(field => field.ownerDocument.getElementById(field.getAttribute('aria-describedby')).textContent),
        /Enregistrer le document/);
    assert.equal(await task.getByText(/Sibling form|Nested form/).count(), 0);
    await task.getByRole('combobox').selectOption('text/plain');
    await page.keyboard.press('Escape');
    await settle('cancelled');
    assert.ok(await focused(file));

    await invoke();
    await task.getByRole('textbox').fill('Discard this draft');
    await accept.evaluate(button => {
        const form = button.form, path = form.querySelector('input');
        button.ownerDocument.defaultView.retryRetiredForm = () => {
            form.requestSubmit(button);
            return { connected: form.isConnected, value: path.value };
        };
    });
    await draft('B').focus();
    await page.evaluate(() => window.fixture.closeOwner('A'));
    await settle('unavailable', undefined, false);
    assert.ok(await focused(draft('B')));
    assert.deepEqual(await draft('A').evaluate(field => field.ownerDocument.defaultView.retryRetiredForm()),
        { connected: false, value: '' });
    assert.deepEqual((await inspect()).menuResults, results);
    await page.evaluate(() => window.fixture.replace('A'));
    await invoke();
    assert.equal(await task.getByRole('textbox').inputValue(), '');
    await page.keyboard.press('Escape');
    await settle('cancelled');
    const final = await inspect();
    assert.equal(final.checkpoint.receipt.operations.length, 1);
    assert.equal(writes.length, 1);
    assert.equal(await draft('B').inputValue(), 'Sibling keeps editing');
}
