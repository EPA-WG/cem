// Keep time-sensitive findings separate from settled navigation and do not
// pool artificial resource delays with unmodified loads.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [primary, delayedDropdown, option] = process.argv.slice(2);
assert.ok(!option || option === '--guard');
const guarded = option === '--guard';
const results = [];

function reviewGuard(events, tab, event, check, focused) {
    const before = event('before-admission'), admission = event('admission');
    const available = e => e?.bound && !e.inert && e.enabled && e.named === 'Change theme' &&
        e.button?.visible && e.glyph?.visible && e.hit;
    check(events.filter(e => e.type === 'admission').length === 1 && available(admission),
        'expected one visible, bound trigger admission');
    check(before?.inert && before.active === admission?.active, 'focus changed at admission');
    check(events.slice(0, events.indexOf(admission)).every(e => !e.button ||
        (e.inert && !e.button.visible && !e.hit && e.active !== 'trigger')), 'premature exposure');
    check(events.filter(e => e.type === 'focusin' && e.target === 'trigger').every(available),
        'focus reached an unavailable trigger');

    let earlySkip = null;
    if (event('entry').active === 'field') {
        if (!tab.button) earlySkip = 'absent';
        else if (tab.inert) earlySkip = 'inert';
    }
    if (earlySkip) {
        const field = events.findIndex(e => e.type === 'focusin' && e.target === 'field');
        const ready = events.indexOf(event('ready'));
        check(field >= 0 && field < ready && events.slice(field, ready + 1).every(e =>
            e.type === 'dom' || (e.active === 'field' && !e.open)), 'early skip lost focus or opened menu');
        check(event('recover-menu')?.open, 'fresh Enter after reverse Tab did not open menu');
        check(focused(event('recover-escape')), 'Escape after reverse Tab did not return');
    }
    const keys = events.filter(e => e.type === 'keydown');
    const enters = keys.filter(e => e.key === 'Enter');
    const escapes = keys.filter(e => e.key === 'Escape');
    const clicks = events.filter(e => e.type === 'click');
    const phases = [event(earlySkip ? 'recover' : 'entry'), event('settled')].filter(Boolean);
    check(keys.every(e => e.trusted) && enters.length === phases.length && clicks.length === enters.length &&
        enters.every((e, i) => e.target === 'trigger' && available(e) && focused(phases[i]) &&
            phases[i].at <= e.at && e.at <= clicks[i].at && clicks[i].trusted && clicks[i].target === 'trigger' &&
            available(clicks[i]) && (!phases[i + 1] || clicks[i].at < phases[i + 1].at)),
        'expected one trusted Enter and click per activation');
    check(escapes.length === enters.length && escapes.every((e, i) => e.open && e.at > enters[i].at),
        'expected one Escape per open menu');
    return { earlySkip, admission: admission?.at, admissionFocus: admission?.active,
        admissionSize: admission && [admission.button.width, admission.button.height],
        escapeFocus: escapes.map(e => e.active),
        recoveryOpened: event('recover-menu')?.open, recoveryReturned: earlySkip ? focused(event('recover-escape')) : undefined,
        enters: enters.length, clicks: clicks.length };
}

function review({ id, mode, trace, errors, held }) {
    if (!guarded) assert.deepEqual(errors, [], id);
    const { events, paint, visibility } = trace;
    assert.ok(visibility.length && visibility.every(e => e.name === 'visible'), id);
    assert.equal(trace.density, 'super-compact');
    assert.equal(trace.zone, '0px');
    assert.equal(trace.minHeight, '0px');
    const event = type => events.find(e => e.type === type);
    const inserted = key => events.find(e => e.changes?.[key])?.at;
    const frame = test => events.find(e => e.type === 'frame' && test(e));
    const visible = frame(e => e.header?.visible && e.label?.visible);
    const hit = frame(e => e.hit);
    const entry = event('entry'), ready = event('ready'), settled = event('settled');
    assert.equal(entry.width, 320);
    const firstPaint = paint.find(e => e.name === 'first-paint')?.startTime;
    const contentPaint = paint.find(e => e.name === 'first-contentful-paint')?.startTime;
    assert.ok(firstPaint <= contentPaint && visible && hit, id);
    assert.ok(inserted('host') <= inserted('child') && inserted('child') <= inserted('button') &&
        inserted('button') <= inserted('glyph') && inserted('popup') !== undefined, id);
    const tabs = events.filter(e => e.type === 'keydown' && e.key === 'Tab' && e.at <= entry.at);
    assert.equal(tabs.length, 2, id);
    assert.ok(tabs.every(e => e.trusted && !e.shift), id);
    const failures = [...errors];
    const check = (ok, issue) => { if (!ok) failures.push(issue); };
    const focused = e => e?.active === 'trigger' && e.enabled && e.named === 'Change theme' && e.focusVisible;
    const click = events.find(e => e.type === 'click' && e.at < ready.at);
    const opened = event('entry-menu')?.open;
    const guard = guarded ? reviewGuard(events, tabs[1], event, check, focused) : {};
    check(tabs[1].target === 'index', 'first Tab missed Playground');
    if (entry.active !== 'trigger') {
        if (!guard.earlySkip) failures.push('second Tab reached ' + entry.active);
        if (entry.active === 'field') {
            check(ready.active === 'field', 'focus moved during startup');
            check(focused(event('recover')), 'reverse Tab failed to recover');
        }
    } else {
        check(focused(entry), 'missing name, keyboard focus or enabled state');
        check(entry.button.visible && entry.hit, 'focused trigger has no visible hit area');
        check(click?.trusted && click.target === 'trigger', 'missing trusted click');
        check(opened, 'Enter did not open menu');
        if (opened) check(focused(event('entry-escape')), 'Escape did not return');
    }
    const settledClick = settled && events.find(e => e.type === 'click' && e.at > settled.at);
    const settledOK = !settled ? null : focused(settled) && settled.hit && settledClick?.trusted && settledClick.target === 'trigger' &&
        event('settled-menu')?.open && focused(event('settled-escape')) &&
        event('forward')?.active === 'field' && focused(event('reverse'));
    check(settledOK, settled ? 'settled keyboard sequence failed' : 'settled keyboard sequence not run');
    const gate = { switch: 'child', icon: 'glyph', dropdown: 'popup' }[mode];
    if (gate) {
        assert.ok(held.length && event('release').at <= inserted(gate), id);
        if (guarded) {
            check(guard.earlySkip === (mode === 'switch' ? 'absent' : 'inert'), 'unexpected delayed Tab destination');
            check(entry.at <= event('release').at && event('release').at <= guard.admission, 'unexpected release order');
            if (mode === 'dropdown') check(entry.glyph && !entry.bound, 'expected glyph before popup binding');
        } else if (mode === 'dropdown') assert.ok(click?.at <= event('release').at, id);
    } else assert.equal(held.length, 0, id);
    return {
        id, mode, firstPaint, contentPaint, visible: visible.at, firstHit: hit.at,
        dom: Object.fromEntries(['host', 'index', 'child', 'reset', 'button', 'popup', 'glyph'].map(k => [k, inserted(k)])),
        labelToHit: hit.at - visible.at, zeroAtFirstLabel: visible.host.width === 0,
        priceReadyWidth: event('price-ready')?.host.width, secondTab: tabs[1].at, entry: entry.active,
        widthAtFocus: events.find(e => e.type === 'focusin' && e.target === 'trigger' && e.at <= entry.at)?.button.width,
        clickWidth: click?.button.width, clickAfterPopupMs: click && click.at - inserted('popup'), opened,
        ...guard, settledOK, finalSize: settled ? [settled.button.width, settled.button.height] : null, failures,
    };
}

for (const mode of ['early', 'created', 'inset', 'switch', 'icon', 'dropdown']) {
    const directory = mode === 'dropdown' ? delayedDropdown : primary;
    const repeats = ['early', 'created', 'inset'].includes(mode) ? 3 : 1;
    for (const pointer of ['mouse', 'touch']) for (let i = 1; i <= repeats; i++) {
        const id = [mode, pointer, i].join('-');
        const raw = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
        assert.equal(raw.id, id);
        assert.equal(raw.mode, mode);
        assert.equal(raw.pointer, pointer);
        assert.equal(Boolean(raw.guarded), guarded, id);
        results.push(review(raw));
    }
}
console.log(JSON.stringify(results, null, 2));
if (guarded) for (const reason of ['absent', 'inert']) {
    console.error(results.filter(row => row.earlySkip === reason).length, 'early Tab skips with button', reason);
}
const failures = results.filter(row => row.failures.length);
if (failures.length) {
    console.error(failures.length, 'of', results.length, 'startup traces with findings');
    process.exitCode = 1;
}
