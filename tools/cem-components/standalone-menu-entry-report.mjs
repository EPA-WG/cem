// Read both independent sets without changing the original browser observations.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const [root, batch, variant] = process.argv.slice(2);
assert.ok(variant === undefined || ['policy', 'aria', 'shared'].includes(variant));
const policyRun = variant !== undefined;
const results = [];

function review({ id, engine, arm, version, internal = false, timing, policy, input, errors, events }) {
    assert.deepEqual(errors, [], id);
    assert.equal(id, [timing, policy, input].join('-'));
    const all = type => events.filter(e => e.type === type);
    const mark = type => events.find(e => e.type === type);
    const opened = mark('opened'), complete = mark('complete'), end = mark('end');
    const arrow = input.startsWith('Arrow');
    const opens = policy !== 'keynav-off' && !['ArrowLeft', 'ArrowRight'].includes(input);
    const clicks = all('click');
    const diagnostics = all('cem-interaction-error').map(e => e.detail);
    const findings = [];
    const check = (ok, issue) => { if (!ok) findings.push(issue); };

    check(clicks.length === (arrow ? 0 : 1) && clicks.every(e => e.trusted && e.target === 'Open' && !e.prevented),
        'unexpected activation');
    if (!['mouse', 'touch'].includes(input)) {
        const key = input === 'Space' ? ' ' : input;
        const down = all('keydown').find(e => e.key === key);
        const up = all('keyup').find(e => e.key === key);
        check(down?.trusted && down.target === 'Open' && down.prevented === (arrow && opens) && up?.trusted,
            'unexpected key handling');
        if (!arrow) check(events.indexOf(clicks[0]) > events.indexOf(down) &&
            (events.indexOf(clicks[0]) > events.indexOf(up)) === (input === 'Space'), 'native click order');
    }
    check(opened.open === opens && complete.open === opens && complete.expanded === String(opens),
        'unexpected popup state');
    check(!end.open && end.expanded === 'false' && all('beforetoggle').filter(e => e.trusted)
        .map(e => e.state).join() === (opens ? 'open,closed' : ''), 'unexpected native transitions');

    const late = timing !== 'ready' && ['named', 'typed'].includes(policy);
    const invalid = late || ['disabled', 'outside'].includes(policy);
    check(diagnostics.join() === (invalid ? 'interaction-focus-target-invalid' : ''), 'unexpected diagnostic');
    let expected = input === 'ArrowUp' ? 'Last' : 'First';
    const delayed = policyRun && timing !== 'ready';
    if (delayed) expected = policy === 'group' && input === 'ArrowUp' ? 'Chosen' : 'First';
    if (!opens || policy === 'none') expected = 'Open';
    else if (['early-target', 'early-autofocus'].includes(policy)) expected = 'Early';
    else if (!invalid && ['named', 'typed', 'typed-none', 'autofocus', 'none-autofocus', 'named-autofocus'].includes(policy)) {
        expected = 'Chosen';
    }
    if (policyRun) {
        const automatic = opens && (invalid || ['group', 'default', 'auto', 'aria-disabled'].includes(policy));
        const defer = delayed && automatic;
        check(all('lookup').length === Number(automatic), 'unexpected semantic lookup');
        check(all('deferred').length === Number(defer) && all('delivering').length === Number(defer) &&
            !all('cancelled').length, 'unexpected request lifetime');
        if (delayed) {
            const origin = defer ? (timing === 'empty' ? 'Options' : 'Open') : expected;
            check(opened.active === origin && (timing !== 'missing' || mark('container')?.active === origin) &&
                (policy !== 'group' || mark('disabled')?.active === origin), 'early focus departure');
            const moves = events.slice(events.indexOf(opened), events.indexOf(complete)).filter(e => e.type === 'focusin');
            check(mark('first')?.active === expected && moves.length === Number(defer) &&
                moves.every(e => e.target === expected && e.open), 'first group or one-shot entry missed');
            if (defer) check(mark('deferred')?.active === origin && mark('delivering')?.active === origin &&
                mark('delivering')?.target === expected && mark('delivering')?.open, 'invalid transfer');
        }
    }
    // Keep the earlier comparison against the final endpoint reproducible.
    // Report disabled-item ambiguity separately.
    if (!['aria', 'shared'].includes(arm) && policy === 'aria-disabled' && expected === 'First') {
        check(complete.active !== 'Open', 'no entry at ARIA-disabled first item');
    } else if (complete.active !== expected) {
        findings.push(policy === 'none' ? 'none overridden' :
            complete.active === 'body' ? 'focus lost to body' : 'entry destination missed');
    }
    check(end.active === 'Open', 'launcher focus missing at end');
    return { id, engine, arm, version, internal, timing, policy, input, clicks: clicks.length,
        opened: opened.active, container: mark('container')?.active, first: mark('first')?.active,
        complete: complete.active, end: end.active, diagnostics, findings };
}

for (const engine of ['chromium', 'firefox']) for (const group of ['entry', 'targets']) {
    const chromium = engine === 'chromium';
    const count = group === 'entry' ? (chromium ? 78 : 69) : policyRun ? (chromium ? 54 : 45) : (chromium ? 30 : 25);
    let paired;
    for (const arm of policyRun ? [variant] : ['runtime', 'fixture']) {
        const directory = join(root, ['standalone', group, engine, arm, batch].join('-'));
        const files = (await readdir(directory)).filter(f => f.endsWith('.json')).sort();
        assert.equal(files.length, count, directory);
        paired ??= files;
        assert.deepEqual(files, paired);
        const rows = [];
        for (const file of files) {
            const row = JSON.parse(await readFile(join(directory, file), 'utf8'));
            assert.equal(row.engine, engine);
            assert.equal(row.arm, arm);
            assert.equal(file, row.id + '.json');
            rows.push(review(row));
        }
        results.push(...rows);
        console.error(group, engine, arm, rows.filter(r => r.findings.length).length, 'of', count, 'with findings');
    }
}
assert.equal(new Set(results.map(row => row.internal)).size, 1, 'mixed launcher types');
for (const engine of ['chromium', 'firefox']) {
    assert.equal(new Set(results.filter(row => row.engine === engine).map(row => row.version)).size, 1);
}
console.log(JSON.stringify(results, null, 2));
if (results.some(r => r.findings.length)) process.exitCode = 1;
