import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { tracePriorityPreparation } from './priority-sequencing.mjs';
import { priorityExample, verifyPriorityKeyboard } from './priority-page-checks.mjs';

const choices = ['Normal', 'High', 'Low'];
const key = name => ({ Low: 'Home', High: 'End' })[name];
const option = (list, name) => list.getByRole('option', { name, exact: true });
const center = target => target.evaluate(node => {
    const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (!node.contains(document.elementFromPoint(x, y))) throw new Error('Obscured target');
    return [x, y];
});

export function priorityCandidate(demo, candidate, originalReplay) {
    if (candidate === 'input') return demo.replaceAll('@slice=priority @slice-event=change', '@slice=priority @slice-event=input');
    if (candidate === 'dense-replay') {
        const tag = 'datadom.eventPayloads.priority.currentTarget.tag';
        // Before the first event there is no target to compare with a string.
        const request = source => `if seq:count(${tag}) > 0 { if ${tag} == "${source}" { datadom.eventPayloads.priority.revision } else { null } } else { null }`;
        if (originalReplay) {
            const original = '@size=4 @indicator=outline';
            assert.equal(demo.split(original).length, 2);
            demo = demo.replace(original, `${original} @value-request={${request('cem-dialog')}}`);
        }
        return demo.replace('@size=3 @indicator=outline', `@size=3 @indicator=outline @value-request={${request('cem-select')}}`);
    }
    if (candidate === 'replay') return demo.replace('@size=3 @indicator=outline',
        '@size=3 @indicator=outline @value-request={datadom.eventPayloads.priority.revision}');
    // The native launcher is a timing fixture only. This variant necessarily
    // remounts the dialog and cannot satisfy the retained-host contract.
    const start = demo.indexOf('{cem-dialog');
    const end = demo.lastIndexOf('        }');
    assert.ok(start > 0 && end > start);
    const dialog = demo.slice(start, end).replace('@trigger="Larger priority choices"',
        '@default-open=true @return-focus="#priority-launcher"');
    return `{slice @name=showPriority | no}
${demo.slice(0, start)}{button @id=priority-launcher @type=button @aria-haspopup=dialog
            @slice=showPriority @slice-event=click @slice-value="'yes'" | Larger priority choices}
        {cem:if @test='datadom.slices.showPriority == "yes"' |
            {div @slice=showPriority @slice-event=cem-close @slice-value="'no'" |
                ${dialog}        }
            }
        }
${demo.slice(end + '        }'.length)}`;
}

// Snapshot live values separately from the rendered options. Capture clicks
// before the select handler runs, and input/change as the host publishes them.
function observePriority(demo) {
    const controls = () => [...demo.querySelectorAll('cem-select')];
    const hosts = controls();
    const events = [];
    const read = () => controls().map(host => ({
        value: host.value, request: host.getAttribute('value-request'),
        selected: [...host.querySelectorAll('[role=option][aria-selected=true]')].map(n => n.textContent.trim()),
    }));
    window.priorityEdits = { read, events, hosts };
    for (const type of ['pointerdown', 'click', 'keydown', 'input', 'change']) {
        document.addEventListener(type, event => {
            const node = event.target.closest('[role=option], [role=listbox], button, cem-select');
            events.push({ type, at: performance.now(), trusted: event.isTrusted, pointer: event.pointerType, key: event.key,
                route: controls().indexOf(node?.closest('cem-select')), label: node?.textContent.trim().slice(0, 50),
                modal: !!demo.querySelector('dialog:modal'), state: read() });
        }, true);
    }
}

const agrees = (state, name) => state.length === 2 && state.every(host =>
    host.value === name.toLowerCase() && host.selected.length === 1 && host.selected[0] === name);

function classify(row, pointer) {
    const hits = type => row.events.filter(e => e.type === type);
    let edits;
    if (pointer === 'keyboard') {
        const keys = hits('keydown');
        edits = keys.filter(e => ['Home', 'End'].includes(e.key));
        if (edits.length !== 2 || edits.some((e, i) => !e.trusted || e.route !== i || e.modal !== Boolean(i) ||
            e.key !== key(i ? row.second : row.first))) return 'missed key';
        assert.ok(keys.some(e => e.key === 'Enter' && e.trusted && e.label === 'Larger priority choices'));
    } else {
        const path = [[0, row.first], [-1, 'Larger priority choices'], [1, row.second]];
        for (const type of ['pointerdown', 'click']) {
            const events = hits(type);
            if (events.length !== path.length || path.some(([route, label], i) => {
                const e = events[i];
                return !e.trusted || e.route !== route || e.label !== label || e.modal !== (i === 2) ||
                    (type === 'pointerdown' && e.pointer !== (pointer === 'coarse' ? 'touch' : 'mouse'));
            })) return 'missed hit';
        }
        edits = hits('click').filter(e => e.route !== -1);
    }
    row.intervalMs = edits[1].at - edits[0].at;
    row.beforeSecond = edits[1].state[1];
    const published = row.events.filter(e => ['input', 'change'].includes(e.type))
        .map(e => [e.route, e.type, e.state[e.route]?.value]);
    const pair = (route, name) => ['input', 'change'].map(type => [route, type, name.toLowerCase()]);
    assert.deepEqual(published.slice(0, 2), pair(0, row.first));
    if (row.first === row.second) {
        return published.length === 2 && agrees(row.settled, row.first) && agrees(row.reopened, row.first)
            ? 'no change' : 'unexpected same-choice outcome';
    }
    if (published.length === 2 && agrees(row.settled, row.first) && agrees(row.reopened, row.first))
        return 'second choice lost without publication';
    assert.deepEqual(published.slice(2), pair(1, row.second));
    return agrees(row.settled, row.second) && agrees(row.reopened, row.second)
        ? 'second choice retained' : 'published choice did not persist';
}

export async function verifyPrioritySecondEdits({ page, engine, width, pointer, revision, candidate, sequence, sameChoice, settle, activate, save }) {
    const { demo, original, trigger, dialog, list, done } = priorityExample(page);
    const hit = ([x, y]) => pointer === 'coarse' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const read = () => page.evaluate(() => window.priorityEdits.read());
    const waitForBoth = name => expect.poll(async () => agrees(await read(), name)).toBe(true);
    const close = async () => {
        await activate(done);
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
    };
    await trigger.waitFor();
    await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await settle();
    await demo.evaluate(observePriority);
    if (sequence) await demo.evaluate(tracePriorityPreparation, sequence);
    if (candidate === 'conditional') {
        return verifyConditional({ page, demo, original, trigger, dialog, list, close, activate, settle, hit, read, save });
    }
    await waitForBoth('Normal');

    // Calibrate on the open modal so Playwright does not insert any locator
    // readiness checks between the three trusted hits in a rapid sequence.
    await activate(trigger);
    await expect(dialog).toBeVisible();
    const points = {};
    const keyboard = pointer === 'keyboard';
    const startsOnDone = await done.evaluate(node => node === document.activeElement);
    if (!keyboard) for (const name of choices) points[name] = await center(option(list, name));
    await close();

    const report = { engine, version: page.context().browser().version(), width, pointer, revision, candidate, sequence, sameChoice, rows: [] };
    for (const start of choices) for (const first of choices.filter(name => name !== start)) {
        const third = choices.find(name => name !== start && name !== first);
        for (const second of sameChoice ? [first] : [start, third]) for (const pace of ['rapid', 'synchronized']) {
            // Home and End name absolute destinations, independent of the
            // chooser's active index. Normal has no corresponding absolute key.
            if (keyboard && (!key(first) || !key(second))) continue;
            const row = { start, first, second, pace };
            report.rows.push(row);
            try {
                await activate(option(original, start));
                await waitForBoth(start);
                if (keyboard) await original.focus();
                const firstPoint = keyboard ? null : await center(option(original, first));
                const launch = keyboard ? null : await center(trigger);
                await page.evaluate(() => {
                    window.priorityEdits.events.length = 0;
                    if (window.prioritySequence) window.prioritySequence.length = 0;
                });
                if (keyboard) {
                    await page.keyboard.press(key(first));
                    await page.keyboard.press('Tab');
                    await page.keyboard.press('Enter');
                    if (startsOnDone) await page.keyboard.press('Shift+Tab');
                } else {
                    await hit(firstPoint);
                    await hit(launch);
                }
                if (pace === 'synchronized') {
                    await expect(dialog).toBeVisible();
                    await waitForBoth(first);
                }
                if (keyboard) await page.keyboard.press(key(second));
                else await hit(points[second]);
                await settle();
                row.initial = await read();
                // Sample again after the nested owner and peer have had time to render.
                // Never replay an edit or wait for a preferred value after the burst.
                await page.waitForTimeout(250);
                await settle();
                row.settled = await read();
                row.events = await page.evaluate(() => window.priorityEdits.events.slice());
                if (sequence) row.trace = await page.evaluate(() => window.prioritySequence.slice());
                if (await dialog.isVisible()) await close();
                await activate(trigger);
                await expect(dialog).toBeVisible();
                await settle();
                row.reopened = await read();
                row.outcome = classify(row, pointer);
                await close();
                const diagnostics = await demo.evaluate(node => window.priorityEdits.hosts.flatMap(host => {
                    if (!node.contains(host)) throw new Error('Priority host was replaced');
                    return window.cemPlaygroundRuntime.diagnosticsFor(host);
                }));
                assert.deepEqual(diagnostics, []);
                console.log(pace, start, first, second, row.outcome);
            } finally {
                await save('second-edits', report);
            }
        }
    }
    const expected = sameChoice ? 'no change' : 'second choice retained';
    assert.equal(report.rows.length, keyboard ? 8 : sameChoice ? 12 : 24);
    const failures = report.rows.filter(row => row.outcome !== expected);
    assert.equal(failures.length, 0, JSON.stringify(failures.map(({ start, first, second, pace, outcome }) =>
        ({ start, first, second, pace, outcome }))));
}

// Keep hits before the modal exists separate from edits to a visible chooser.
async function verifyConditional({ page, demo, original, trigger, dialog, list, close, activate, settle, hit, read, save }) {
    const rows = [];
    const dismiss = async () => {
        await close();
        await expect(demo.locator('dialog')).toHaveCount(0);
        assert.ok(await original.evaluate(node => window.priorityEdits.hosts[0].contains(node)));
    };
    await activate(trigger);
    await expect(dialog).toBeVisible();
    const normal = await center(option(list, 'Normal'));
    await dismiss();
    for (const pace of ['visible', 'rapid']) for (const first of ['High', 'Low']) {
        await activate(option(original, 'Normal'));
        await expect(original.getByRole('option', { selected: true })).toHaveText('Normal');
        await original.evaluate(node => node.scrollIntoView({ block: 'center' }));
        await settle();
        const a = await center(option(original, first)), b = await center(trigger);
        await page.evaluate(() => { window.priorityEdits.events.length = 0; });
        await hit(a);
        await hit(b);
        if (pace === 'visible') await expect(dialog).toBeVisible();
        await hit(normal);
        await expect(dialog).toBeVisible();
        await settle();
        await page.waitForTimeout(250);
        await settle();
        const events = await page.evaluate(() => window.priorityEdits.events.slice());
        const clicks = events.filter(e => e.type === 'click');
        assert.equal(clicks.length, 3);
        assert.ok(clicks.every(e => e.trusted));
        assert.equal(clicks[0].label, first);
        assert.equal(clicks[1].label, 'Larger priority choices');
        const delivered = clicks[2].modal && clicks[2].route === 1 && clicks[2].label === 'Normal';
        const settled = await read();
        rows.push({ first, pace, delivered, settled, events });
        await save('conditional', rows);
        if (pace === 'visible') assert.ok(delivered);
        if (delivered) {
            assert.ok(agrees(clicks[2].state, first));
            assert.ok(agrees(settled, 'Normal'));
        }
        await dismiss();
    }
    await activate(option(original, 'Normal'));
    await verifyPriorityKeyboard(page);
    assert.ok(rows.every(r => r.delivered), 'Rapid input arrived before the conditional chooser was available');
}
