// Re-read the original observations. Compare both possible entry policies
// without counting a skipped activation attempt as a successful refusal.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { endpointProfiles } from './standalone-menu-endpoints.mjs';

function review({ id, engine, version, arm, internal, timing, policy, input, errors, events }) {
    assert.deepEqual(errors, [], id);
    const [test, side, state] = policy.split('-');
    const all = type => events.filter(e => e.type === type);
    const mark = type => events.find(e => e.type === type);
    const opened = mark('opened'), complete = mark('complete'), end = mark('end');
    const findings = [];
    const check = (ok, issue) => { if (!ok) findings.push(issue); };
    const entry = state === 'all' || (!state && test !== 'navigate');
    const opening = state === 'all' ? (side === 'first' ? 'ArrowDown' : 'ArrowUp') : state ? 'Enter' : input;
    const arrow = opening.startsWith('Arrow');
    const launcherClicks = all('click').filter(e => e.target === 'Open');
    check(launcherClicks.length === Number(!arrow) && launcherClicks.every(e => e.trusted), 'launcher click');
    if (!['mouse', 'touch'].includes(opening)) {
        const key = opening === 'Space' ? ' ' : opening;
        const down = all('keydown').find(e => e.target === 'Open' && e.key === key);
        check(down?.trusted && down.prevented === arrow, 'opening key handling');
    }
    check(opened.open && complete.open && complete.expanded === 'true' && !end.open && end.expanded === 'false' &&
        all('beforetoggle').filter(e => e.trusted).map(e => e.state).join() === 'open,closed', 'native transitions');
    check(all('cem-interaction-error').map(e => e.detail).join() ===
        (test === 'reference' ? 'interaction-focus-target-invalid' : ''), 'reference diagnostic');
    const items = complete.items;
    check(items.map(item => item.label).join() === 'First,Chosen,Last' &&
        items.every(item => item.role === 'menuitem' && item.tabindex === '-1'), 'menu projection');
    const target = side === 'first' ? 'First' : 'Last';
    for (const item of items) {
        const native = side === 'native' && item.label !== 'Chosen';
        const aria = side === 'all' || state === 'all' || (['aria', 'excluded'].includes(side) && item.label !== 'Chosen') ||
            (['first', 'last'].includes(side) && item.label === target && state !== 'enabled');
        if (['aria', 'shared'].includes(arm)) check(item.hidden === (side === 'excluded' && item.label === 'First') &&
            item.inert === (side === 'excluded' && item.label === 'Last'), 'hidden or inert projection');
        if (projected) check(item.projected && (item.parentAria === 'true') === aria, 'projected host');
        check(item.disabled === native && (item.aria === 'true') === aria, 'disabled projection ' + item.label);
    }
    const candidates = items.filter(item => !item.disabled && !item.inert && !item.hidden);
    if (opening === 'ArrowUp') candidates.reverse();
    const focusable = entry ? candidates[0].label : 'Chosen';
    const enabled = entry ? (candidates.find(item => item.aria !== 'true')?.label ?? null) : 'Chosen';
    check(complete.active === focusable, 'entry missed focusable endpoint');
    check(end.active === 'Open', 'return focus missed');
    if (timing !== 'ready') check(opened.active === (timing === 'empty' ? 'Options' : 'Open'), 'delayed origin');
    if (arm === 'policy' && timing !== 'ready') {
        check(all('deferred').length === 1 && all('cancelled').length + all('delivering').length === 1,
            'request lifetime');
    }

    if (['aria', 'shared'].includes(arm)) {
        const delayed = timing !== 'ready';
        const transfers = events.slice(0, events.indexOf(complete)).filter(e =>
            e.type === 'focusin' && items.some(item => item.label === e.target));
        check(transfers.length === 1 && transfers[0].target === focusable && transfers[0].open,
            'single item transfer');
        check(all('deferred').length === Number(delayed) && all('delivering').length === Number(delayed) &&
            !all('cancelled').length, 'request lifetime');
        if (delayed) check(mark('delivering')?.active === opened.active &&
            mark('delivering')?.target === focusable, 'transfer origin or destination');
        if (state === 'all') check(focusable === target, 'activation endpoint');
    }

    const moves = all('move');
    const expectedMoves = entry ? [] : state ? [target] : side === 'native' ?
        Array(6).fill('Chosen') : ['First', 'Last', 'First', 'Chosen', 'Last', 'First'];
    check(moves.map(e => e.active).join() === expectedMoves.join() && moves.every(e => e.open), 'movement');
    const navigation = all('keydown').filter(e => e.target !== 'Open' && /^(Arrow|Home|End)/.test(e.key));
    check(navigation.map(e => e.key).join() === moves.map(e => e.key).join() &&
        navigation.every(e => e.trusted && e.prevented), 'navigation key handling');
    const allow = state === 'enabled';
    check(all('dismiss').length === Number(allow) && all('item-click').length === Number(allow), 'item activation');
    const commands = all('command');
    check(commands.length === Number(allow && test === 'button') &&
        commands.every(e => e.trusted && e.source === target && e.command === '--choose'), 'command delivery');
    const outcome = mark('invocation');
    check(all('click').length === launcherClicks.length + (outcome?.clicks.length ?? 0), 'unexpected click');
    if (state) {
        const pointer = input === 'mouse' || input === 'touch';
        const spaceLink = input === 'Space' && test === 'link';
        if (pointer) check(mark('hit')?.direct, 'pointer missed');
        else {
            const key = input === 'Enter' ? input : ' ';
            const downs = all('keydown').filter(e => e.key === key && e.target === target);
            check(downs.length === 1 && downs[0].trusted && downs[0].prevented === (!allow || spaceLink),
                'activation key handling');
        }
        check(outcome.clicks.length === Number(allow || pointer) &&
            outcome.clicks.every(e => e.trusted === !spaceLink && e.prevented === !allow), 'click guard');
        check(outcome.open === !allow && outcome.active === (allow ? 'Open' : target), 'activation focus');
        check(outcome.hash === (allow && test === 'link' ? '#destination' : ''), 'link default');
        if (test === 'button') check(outcome.supportsCommand, 'command support');
    }
    return { id, engine, version, arm, internal, timing, policy, input, focusable, enabled,
        opened: opened.active, complete: complete.active, end: end.active, moves: moves.map(e => e.active),
        cancelled: all('cancelled').length, clicks: outcome?.clicks, commands: commands.length,
        hash: outcome?.hash, findings };
}

const [root, batch, variant, option] = process.argv.slice(2);
const projected = option === '--projected';
assert.ok(!option || (projected && ['aria', 'shared'].includes(variant)));
assert.ok(variant === undefined || ['aria', 'shared'].includes(variant));
const results = [];
for (const engine of ['chromium', 'firefox']) {
    const ids = endpointProfiles(engine, variant, projected).flatMap(({ timing, policy, inputs }) =>
        inputs.map(input => [timing, policy, input].join('-'))).sort();
    for (const arm of variant ? [variant] : ['runtime', 'policy']) {
        const dir = join(root, [projected ? 'standalone-projected' : 'standalone-endpoints', engine, arm, batch].join('-'));
        assert.deepEqual((await readdir(dir)).filter(f => f.endsWith('.json')).sort(), ids.map(id => id + '.json'));
        const rows = [];
        for (const id of ids) {
            const row = JSON.parse(await readFile(join(dir, id + '.json'), 'utf8'));
            assert.equal(row.id, id);
            assert.equal(row.id, [row.timing, row.policy, row.input].join('-'));
            assert.equal(row.engine, engine);
            assert.equal(row.arm, arm);
            rows.push(review(row));
        }
        results.push(...rows);
        console.error(engine, arm, rows.filter(r => r.findings.length).length, 'of', rows.length, 'with findings');
    }
    assert.equal(new Set(results.filter(row => row.engine === engine).map(row => row.version)).size, 1);
}
assert.equal(new Set(results.map(row => row.internal)).size, 1, 'mixed launcher placements');
console.log(JSON.stringify(results, null, 2));
if (results.some(r => r.findings.length)) process.exitCode = 1;
