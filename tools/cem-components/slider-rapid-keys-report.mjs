// Audit complete native key sequences. Keep pre-consumption observations
// distinct from keys delivered to an already focused item.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [plain, guarded, option] = process.argv.slice(2);
const reopenUp = option === '--reopen-up';
const control = option === '--after-consumption';
assert.ok(!option || control || reopenUp);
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
    const keys = focus.filter(e => e.type === 'keydown' && e.key !== 'Shift');
    const prefix = direct ? ['Tab', 'Tab'] : ['Tab', 'Tab', 'Shift+Tab'];
    const sequence = keys.map(e => (e.shift ? 'Shift+' : '') + e.key);
    check(focus.every(e => e.trusted !== false), 'untrusted input');
    const scheduled = focus.flatMap((e, i) => e.type === 'scheduled' ? [i] : []);
    const fired = focus.filter(e => e.type === 'timer').map(e => e.ticket);
    check(scheduled.length === 10 && scheduled.join() === fired.sort((a, b) => a - b).join(), 'incomplete timer evidence');
    const common = { id, guarded: row.guarded, route, size: [ready.button.width, ready.button.height] };
    if (reopenUp) {
        const burst = ['Enter', 'Escape', 'ArrowUp', 'Escape'];
        assert.deepEqual(sequence, [...prefix, 'ArrowUp', 'Escape', ...burst, ...burst, 'Tab', 'Shift+Tab'], id);
        const openings = reviewReopening(row, keys.slice(prefix.length), mark, check);
        return { ...common, openings, failures };
    }
    for (const mode of ['arrow', 'escape']) {
        const closed = mark(mode + '-closed');
        check(closed && !closed.open && closed.active === 'trigger' && closed.focusVisible, mode + ' dismissal');
    }
    const arrow = ['arrow', 'arrow-reopen'];
    const escape = ['escape', 'escape-reopen', 'escape-control'];
    const phases = row.rapid === 'arrow' ? arrow.concat(escape) : escape.concat(arrow);
    const expected = phases.flatMap(phase => phase.startsWith('arrow') ?
        ['Enter', 'ArrowDown', 'Escape'] : ['Enter', 'Escape']);
    assert.deepEqual(sequence, [...prefix, ...expected, 'Tab', 'Shift+Tab'], id);
    const starts = keys.filter(e => e.key === 'Enter').map(e => focus.indexOf(e));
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
    return { ...common, openings, failures };
}

// Keep the initial Enter opening separate from the ArrowUp opening.
// The latter must reach the same last button as a standalone ArrowUp,
// including while callbacks from the earlier open and close are firing.
function reviewReopening(row, keys, mark, check) {
    const { focus } = row;
    const baseline = keys[0];
    const phases = ['baseline', row.reopenUp, row.reopenUp === 'rapid' ? 'processed' : 'rapid'];
    return phases.map((phase, i) => {
        const verify = (ok, issue) => check(ok, phase + ' ' + issue);
        const up = keys[4 * i], dismiss = keys[4 * i + 1];
        const upIndex = focus.indexOf(up);
        const events = focus.slice(upIndex, focus.indexOf(keys[4 * i + 2]));
        const all = type => events.filter(e => e.type === type);
        const [before] = all('before-request'), [after] = all('after-request');
        const [open, close] = all('beforetoggle');
        const moves = all('focusin').filter(e => e.target !== up.trigger);
        const [move] = moves;
        const settled = mark(phase + '-up'), closed = mark(phase + '-closed');
        verify(up.target === baseline.trigger && up.active === up.target && up.prevented && !up.open &&
            up.panel === baseline.panel && up.count === 6 && up.last === baseline.last, 'ready trigger');
        verify(all('beforetoggle').length === 2 && open.state === 'open' && close.state === 'closed' &&
            open.target === up.panel && close.target === up.panel && !all('click').length,
            'native arrow opening or close');
        verify(all('before-request').length === 1 && all('after-request').length === 1 &&
            events.indexOf(before) < events.indexOf(after) && !after.pending && events.indexOf(after) < events.indexOf(open) &&
            all('lookup').length === 1 && !all('consuming').length && !all('requested').length,
            'pending flag or repeated entry');
        verify(moves.length === 1 && move.open && move.target === baseline.last && move.label === 'System' &&
            move.related === up.trigger && dismiss.target === move.target && !dismiss.prevented &&
            all('keyup').some(e => e.key === 'Escape' && !e.open && e.active === up.trigger) &&
            settled?.active === 'System' && settled.open && closed?.active === 'trigger' && !closed.open &&
            closed.focusVisible, 'expected one move to System and return to trigger');
        const older = all('timer').filter(e => e.ticket < upIndex);
        verify(older.every(e => e.open && e.active === up.last && !e.pending && e.at <= settled?.at),
            'previous timer displaced focus or missed the observation window');
        const result = { phase, pendingAtArrow: before?.pending, earlierTimers: older.length,
            path: moves.map(e => e.label) };
        if (!i) {
            verify(!before?.pending, 'unexpected initial request');
            return result;
        }

        const enter = keys[4 * i - 2], escape = keys[4 * i - 1];
        const prior = focus.slice(focus.indexOf(enter), upIndex);
        const calls = type => prior.filter(e => e.type === type);
        const priorMoves = calls('focusin').filter(e => e.open);
        const early = !calls('consuming').length;
        verify(enter.target === up.trigger && enter.panel === up.panel && enter.count === 6 && enter.last === up.last && !enter.open &&
            !enter.prevented && calls('click').length === 1 && calls('click')[0].target === up.trigger &&
            calls('requested').length === 1 && calls('requested')[0].pending &&
            calls('beforetoggle').map(e => e.state).join() === 'open,closed' && escape.open && !escape.prevented &&
            calls('keyup').some(e => e.key === 'Escape' && !e.open && e.active === up.trigger), 'Enter or Escape');
        verify(calls('scheduled').length === 2 && calls('scheduled')[1].pending === early &&
            before?.pending === early && calls('consumed').length === Number(!early) &&
            calls('lookup').length === Number(!early), 'prior request lifetime');
        if (early) verify(phase === 'rapid' && !priorMoves.length && escape.target === up.trigger, 'early dismissal');
        else verify(priorMoves.length === 1 && priorMoves[0].target === up.first && priorMoves[0].label === 'Light' &&
            escape.target === up.first && calls('consumed')[0]?.at <= escape.at, 'processed comparison');
        return { ...result, early, enterToEscape: +(escape.at - enter.at).toFixed(1),
            escapeToUp: +(up.at - escape.at).toFixed(1) };
    });
}

for (const directory of [plain, guarded]) {
    for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= 8; i++) {
        const id = 'early-' + pointer + '-' + i;
        const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        assert.ok(row.id === id && row.pointer === pointer && row.guarded === (directory === guarded) &&
            row.sharedEntry && row.matched && !row.held.length && Boolean(row.afterConsumption) === control, id);
        if (reopenUp) assert.equal(row.reopenUp, i % 2 ? 'rapid' : 'processed', id);
        else assert.equal(row.rapid, i % 2 ? 'arrow' : 'escape', id);
        assert.deepEqual(row.entryModules.map(path => path.split('/').at(-1)).sort(),
            ['composite-menu-capability.js', 'native-popup-binding.js', 'surface-references.js'], id);
        version ??= row.version;
        assert.equal(row.version, version);
        results.push(review(row));
    }
}
console.log(JSON.stringify({ version, control, ...(reopenUp && { reopenUp }), results }, null, 2));
for (const arm of [false, true]) {
    const rows = results.filter(r => r.guarded === arm);
    const openings = rows.flatMap(r => r.openings);
    const failures = rows.filter(r => r.failures.length);
    console.error(arm ? 'guarded' : 'plain', {
        absent: rows.filter(r => r.route === 'absent').length,
        inert: rows.filter(r => r.route === 'inert').length,
        direct: rows.filter(r => r.route === 'direct').length,
        ...(reopenUp ? {
            early: openings.filter(e => e.early).length,
            pendingAtArrow: openings.filter(e => e.pendingAtArrow).length,
            priorCallbacks: openings.reduce((n, e) => n + e.earlierTimers, 0),
        } : {
            beforeArrow: openings.filter(e => e.phase.startsWith('arrow') && e.before).length,
            beforeEscape: openings.filter(e => e.phase !== 'escape-control' && e.phase.startsWith('escape') && e.before).length,
            pendingAtClick: openings.filter(e => e.pendingAtClick).length,
        }),
        findings: failures.length,
    });
    if (reopenUp && !openings.some(e => e.early && e.earlierTimers)) {
        console.error('Missing early dismissal with a previous timer firing after ArrowUp');
        process.exitCode = 1;
    }
    if (!reopenUp && !control && !['arrow', 'arrow-reopen', 'escape', 'escape-reopen'].every(phase =>
        openings.some(e => e.phase === phase && e.before))) {
        console.error('Missing pre-processing coverage on first activation or reopening');
        process.exitCode = 1;
    }
    if (failures.length) process.exitCode = 1;
}
