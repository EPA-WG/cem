// Audit complete native key sequences. Keep pre-consumption observations
// distinct from keys delivered to an already focused item.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [plain, guarded, option] = process.argv.slice(2);
assert.ok(!option || option === '--after-consumption');
const control = !!option;
const results = [];
let version;

function review(row) {
    const { focus, trace, id } = row;
    const failures = [...row.errors];
    const check = (ok, issue) => { if (!ok) failures.push(issue); };
    const mark = type => trace.events.find(e => e.type === type);
    const tab = trace.events.filter(e => e.type === 'keydown' && e.key === 'Tab')[1];
    const ready = mark('ready');
    const direct = mark('entry').active === 'trigger';
    const route = direct ? 'direct' : !tab.button ? 'absent' : tab.inert ? 'inert' : 'other';
    check(tab.target === 'index' && ready.bound && ready.hit && !ready.inert && ready.glyph?.visible, 'trigger readiness');
    if (direct) check(tab.bound && tab.hit && !tab.inert && tab.glyph?.visible && ready.active === 'trigger', 'early trigger');
    else check(route !== 'other' && mark('entry').active === 'field' && ready.active === 'field' &&
        mark('recover')?.active === 'trigger', 'skipped trigger or recovery');
    check(trace.events.filter(e => e.type === 'admission').length === Number(row.guarded), 'guard admission');
    check(ready.width === 320 && trace.density === 'super-compact' && trace.zone === '0px' && trace.minHeight === '0px', 'density or sizing');
    check(mark('forward')?.active === 'field' && mark('reverse')?.active === 'trigger', 'final navigation');
    for (const mode of ['arrow', 'escape']) {
        const closed = mark(mode + '-closed');
        check(closed && !closed.open && closed.active === 'trigger' && closed.focusVisible, mode + ' dismissal');
    }

    const arrow = ['arrow', 'arrow-reopen'];
    const escape = ['escape', 'escape-reopen', 'escape-control'];
    const phases = row.rapid === 'arrow' ? arrow.concat(escape) : escape.concat(arrow);
    const keys = focus.filter(e => e.type === 'keydown' && e.key !== 'Shift');
    const expected = phases.flatMap(phase => phase.startsWith('arrow') ?
        ['Enter', 'ArrowDown', 'Escape'] : ['Enter', 'Escape']);
    const sequence = keys.map(e => (e.shift ? 'Shift+' : '') + e.key);
    const prefix = direct ? ['Tab', 'Tab'] : ['Tab', 'Tab', 'Shift+Tab'];
    assert.deepEqual(sequence, [...prefix, ...expected, 'Tab', 'Shift+Tab'], id);
    check(focus.every(e => e.trusted !== false), 'untrusted input');
    const starts = keys.filter(e => e.key === 'Enter').map(e => focus.indexOf(e));
    const scheduled = focus.flatMap((e, i) => e.type === 'scheduled' ? [i] : []);
    const fired = focus.filter(e => e.type === 'timer').map(e => e.ticket);
    check(scheduled.length === 10 && scheduled.join() === fired.sort((a, b) => a - b).join(), 'incomplete timer evidence');
    const openings = starts.map((start, i) => {
        const phase = phases[i];
        const events = focus.slice(start, starts[i + 1]);
        const all = type => events.filter(e => e.type === type);
        const one = type => events.find(e => e.type === type);
        const [enter, next] = all('keydown');
        const isArrow = next.key === 'ArrowDown';
        const held = phase === 'escape-control';
        const [open, close] = all('beforetoggle');
        const click = one('click');
        const prior = one('before-click-request');
        const request = one('requested');
        const consumption = one('consuming');
        const before = !consumption || events.indexOf(next) < events.indexOf(consumption);
        const receiver = next.target === next.trigger ? 'trigger' : next.target === next.box ? 'container' : next.label;
        const moves = all('focusin').filter(e => e.open && e.target !== e.box);
        const path = moves.map(e => e.label);
        const boxes = all('focusin').filter(e => e.target === e.box);
        const verify = (ok, issue) => check(ok, phase + ' ' + issue);
        verify(enter.trigger === focus[starts[0]].trigger && enter.panel === focus[starts[0]].panel &&
            next.target === next.active && next.panel === enter.panel && next.trigger === enter.trigger, 'identity');
        verify(boxes.length <= 1 && boxes.every(e => !e.count && e.open && e.tabindex === '-1') &&
            moves.every(e => e.target === (e.label === 'Light' ? e.first : e.second)), 'focus path');
        verify(enter.target === enter.trigger && !enter.open && !enter.prevented && all('click').length === 1 &&
            click.target === enter.trigger && request?.pending && prior && all('requested').length === 1 &&
            events.indexOf(prior) < events.indexOf(request) && events.indexOf(request) < events.indexOf(open),
            'expected one native request');
        verify(all('beforetoggle').length === 2 && open.state === 'open' && close.state === 'closed' &&
            open.source === enter.trigger && open.target === enter.panel && close.target === enter.panel &&
            next.open && events.indexOf(next) < events.indexOf(close), 'native transitions');
        verify(all('keyup').some(e => e.key === 'Escape' && !e.open && e.active === enter.trigger),
            'Escape return focus');
        verify(!events.slice(events.indexOf(close)).some(e => ['delivering', 'consuming'].includes(e.type) ||
            (e.type === 'focusin' && [e.first, e.second, e.box].includes(e.target))),
            'late delivery');
        if (control && !held) verify(!before && next.count === 6 && next.target === next.first, 'incomplete processing control');
        if (before) verify(receiver === 'trigger', 'unexpected recipient before processing');
        const arrowEntry = isArrow && receiver === 'trigger';
        const after = one('after-request');
        if (arrowEntry) verify(one('before-request')?.pending === before && after?.pending === false &&
            events.indexOf(after) > events.indexOf(next) && !consumption, 'arrow request replacement');
        const earlyClose = !isArrow && before;
        verify(all('scheduled').length === 2 && all('scheduled')[0].pending &&
            all('scheduled')[1].pending === earlyClose, 'native pending state');
        verify(all('consuming').length === Number(!before) && all('consumed').length === Number(!before) &&
            all('lookup').length === Number(!earlyClose), 'duplicate or missing processing');
        verify(!all('cancelled').length || !isArrow && !held, 'unexpected cancellation');
        if (isArrow) {
            verify(next.prevented && ['trigger', 'Light'].includes(receiver), 'ArrowDown handling');
            const target = arrowEntry ? 'Light' : 'Dark';
            verify(path.join() === (arrowEntry ? 'Light' : 'Light,Dark') && mark(phase)?.active === target &&
                mark(phase).open && close?.active === moves.at(-1)?.target, 'item movement');
        } else {
            verify(!next.prevented, 'Escape intercepted');
            if (earlyClose) verify(!path.length && close?.active === enter.trigger, 'focus after early dismissal');
            else verify(path.length <= 1 && (!path.length || path[0] === 'Light'), 'unexpected item movement');
            if (held) verify(path.join() === 'Light' && mark(phase)?.active === 'Light' && mark(phase).open,
                'final reopening');
        }
        const old = all('timer').filter(e => e.ticket < start && e.open);
        const preceding = events[events.indexOf(consumption) - 1];
        const gap = +(next.at - enter.at).toFixed(1);
        return { phase, before, receiver, gap, buttons: next.count, path, viaBox: boxes.length === 1,
            pendingAtClick: prior?.pending, pendingAtClose: all('scheduled')[1]?.pending,
            earlierTimers: old.length, previousTimerBeforeConsumption: old.includes(preceding) };
    });
    return { id, guarded: row.guarded, route, size: [ready.button.width, ready.button.height], openings, failures };
}

for (const directory of [plain, guarded]) {
    for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= 8; i++) {
        const id = 'early-' + pointer + '-' + i;
        const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        assert.ok(row.id === id && row.pointer === pointer && row.guarded === (directory === guarded) &&
            row.sharedEntry && row.matched && !row.held.length && Boolean(row.afterConsumption) === control, id);
        assert.equal(row.rapid, i % 2 ? 'arrow' : 'escape', id);
        assert.deepEqual(row.entryModules.map(path => path.split('/').at(-1)).sort(),
            ['composite-menu-capability.js', 'native-popup-binding.js', 'surface-references.js'], id);
        version ??= row.version;
        assert.equal(row.version, version);
        results.push(review(row));
    }
}
console.log(JSON.stringify({ version, control, results }, null, 2));
for (const arm of [false, true]) {
    const rows = results.filter(r => r.guarded === arm);
    const openings = rows.flatMap(r => r.openings);
    const failures = rows.filter(r => r.failures.length);
    console.error(arm ? 'guarded' : 'plain', {
        absent: rows.filter(r => r.route === 'absent').length,
        inert: rows.filter(r => r.route === 'inert').length,
        direct: rows.filter(r => r.route === 'direct').length,
        beforeArrow: openings.filter(e => e.phase.startsWith('arrow') && e.before).length,
        beforeEscape: openings.filter(e => e.phase !== 'escape-control' && e.phase.startsWith('escape') && e.before).length,
        pendingAtClick: openings.filter(e => e.pendingAtClick).length,
        findings: failures.length,
    });
    if (!control && !['arrow', 'arrow-reopen', 'escape', 'escape-reopen'].every(phase =>
        openings.some(e => e.phase === phase && e.before))) {
        console.error('Missing pre-processing coverage on first activation or reopening');
        process.exitCode = 1;
    }
    if (failures.length) process.exitCode = 1;
}
