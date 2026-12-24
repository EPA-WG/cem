// Keep time-sensitive findings separate from settled navigation and do not
// pool artificial resource delays with unmodified loads.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [primary, delayedDropdown] = process.argv.slice(2);
const results = [];

function review({ id, mode, trace, errors, held }) {
    assert.deepEqual(errors, [], id);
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
    const failures = [];
    const check = (ok, issue) => { if (!ok) failures.push(issue); };
    const focused = e => e?.active === 'trigger' && e.enabled && e.named === 'Change theme' && e.focusVisible;
    const click = events.find(e => e.type === 'click' && e.at < ready.at);
    const opened = event('entry-menu')?.open;
    check(tabs[1].target === 'index', 'first Tab missed Playground');
    if (entry.active !== 'trigger') {
        failures.push('second Tab reached ' + entry.active);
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
    const settledClick = events.find(e => e.type === 'click' && e.at > settled.at);
    const settledOK = focused(settled) && settled.hit && settledClick?.trusted && settledClick.target === 'trigger' &&
        event('settled-menu')?.open && focused(event('settled-escape')) &&
        event('forward')?.active === 'field' && focused(event('reverse'));
    check(settledOK, 'settled keyboard sequence failed');
    const gate = { switch: 'child', icon: 'glyph', dropdown: 'popup' }[mode];
    if (gate) {
        assert.ok(held.length && event('release').at <= inserted(gate), id);
        if (mode === 'dropdown') assert.ok(click?.at <= event('release').at, id);
    } else assert.equal(held.length, 0, id);
    return {
        id, mode, firstPaint, contentPaint, visible: visible.at, firstHit: hit.at,
        dom: Object.fromEntries(['host', 'index', 'child', 'reset', 'button', 'popup', 'glyph'].map(k => [k, inserted(k)])),
        labelToHit: hit.at - visible.at, zeroAtFirstLabel: visible.host.width === 0,
        priceReadyWidth: event('price-ready')?.host.width, secondTab: tabs[1].at, entry: entry.active,
        widthAtFocus: events.find(e => e.type === 'focusin' && e.target === 'trigger' && e.at <= entry.at)?.button.width,
        clickWidth: click?.button.width, clickAfterPopupMs: click && click.at - inserted('popup'), opened,
        settledOK, finalSize: [settled.button.width, settled.button.height], failures,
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
        results.push(review(raw));
    }
}
console.log(JSON.stringify(results, null, 2));
const failures = results.filter(row => row.failures.length);
if (failures.length) {
    console.error(failures.length, 'of', results.length, 'startup traces with findings');
    process.exitCode = 1;
}
