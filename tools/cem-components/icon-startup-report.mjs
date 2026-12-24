import assert from 'node:assert/strict';

// Classify the trusted focus event itself. A later sample can already
// contain a button that did not exist when the browser processed Tab.
export function firstTab({ engine, mode, test, result }, id) {
    const { timing, events, samples } = result;
    const { delayMs, trial, profile } = test;
    const check = (a, b) => assert.deepEqual(a, b, id);
    const names = timing.map(([name]) => name);
    const at = Object.fromEntries(timing);
    for (const [i, [, time]] of timing.entries()) {
        assert.ok(Number.isFinite(time) && time >= (timing[i - 1]?.[1] ?? 0), id);
    }
    const frames = delayMs === null ? ['frame', 'frame'] : [];
    check(names.filter(name => name !== 'insert' && name !== 'icon-read'),
        ['start', 'button-source', 'defined', ...frames, 'dispatch', 'tab', 'focus']);
    for (const name of ['insert', 'icon-read']) {
        check(names.filter(n => n === name).length, 1);
        assert.ok(names.indexOf(name) > names.indexOf('button-source'), id);
    }
    // Timers may round to the browser clock's resolution. Retain actual
    // delivery times, including long tasks between dispatch and keydown.
    if (delayMs !== null) assert.ok(at.dispatch - at.defined >= delayMs - 2, id);
    const mark = stage => events.findIndex(e => e[0] === 'stage' && e[1] === stage);
    const route = events.slice(mark('before') + 1, mark('pending'))
        .filter(e => ['keydown', 'first-focus', 'focusin', 'keyup', 'click'].includes(e[0]));
    check(route.map(e => e[0]), ['keydown', 'first-focus', 'focusin', 'keyup']);
    const [down, [, focus], received, up] = route;
    check(down.slice(1, 4), ['before', 'Tab', true]);
    check(received.slice(1), [focus.active, null, true, focus.id, focus.size]);
    check(up.slice(1, 4), [focus.active, 'Tab', true]);
    check([focus.defined, focus.glyphSize], [['cem-icon-button'], null]);
    const skipped = focus.active === 'after';
    check(names.indexOf('insert') > names.indexOf('tab'), skipped);
    check(down.slice(4), [focus.id, focus.size]);
    if (skipped) {
        check([focus.id, focus.size], [null, null]);
    } else {
        check([focus.active, focus.focusVisible, focus.id], ['control', true, samples.ready.id]);
        for (const field of ['visibleText', 'visibleGlyphs', 'size', 'label', 'embedded', 'text']) {
            check(focus[field], samples.pending[field]);
        }
    }
    const sinceDefinition = name => Math.round((at[name] - at.defined) * 10) / 10;
    return {
        engine, mode, profile, trial, delayMs,
        outcome: skipped ? 'skipped' : focus.size.every(n => n > 0) ? 'visible' : 'zero',
        beforeIconRead: names.indexOf('tab') < names.indexOf('icon-read'),
        presentAtSample: !!samples.pending.id,
        definitionFromStart: -sinceDefinition('start'), iconRead: sinceDefinition('icon-read'),
        insertion: sinceDefinition('insert'), dispatch: sinceDefinition('dispatch'),
        tab: sinceDefinition('tab'), focus: sinceDefinition('focus'),
    };
}

// Every pair has the same engine, profile, requested delay and trial.
// Keep the exact times alongside the counts so delivery skew stays visible.
export function compareFirstTabs(observations) {
    const groups = new Map();
    for (let i = 0; i < observations.length; i += 2) {
        const packed = observations[i], candidate = observations[i + 1];
        assert.deepEqual([packed.mode, candidate.mode], ['packed', 'candidate']);
        for (const field of ['engine', 'profile', 'delayMs', 'trial']) assert.equal(packed[field], candidate[field]);
        const key = packed.engine + '-' + (packed.delayMs === null ? '2frames' : packed.delayMs + 'ms');
        if (!groups.has(key)) groups.set(key, {});
        const counts = groups.get(key);
        const pair = packed.outcome + '/' + candidate.outcome;
        counts[pair] = (counts[pair] ?? 0) + 1;
    }
    return Object.fromEntries(groups);
}
