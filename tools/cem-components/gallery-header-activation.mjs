// Keep the original attachment and settled Tab routes as geometry references.
// Opening is an observed outcome. A trusted click alone does not count.
import assert from 'node:assert/strict';

export const activationRoutes = {
    'early-enter': 'theme', 'early-space': 'theme',
    'settled-enter': 'settled', 'settled-space': 'settled',
};

export const dropdownRoutes = ['pair', ...Object.keys(activationRoutes), 'settled'];

export function auditActivation({ events, route }) {
    const early = activationRoutes[route] === 'theme';
    const key = route.endsWith('space') ? 'Space' : 'Enter';
    const of = type => events.filter(e => e.type === type);
    const one = type => {
        const matches = of(type);
        assert.equal(matches.length, 1, type);
        return matches[0];
    };
    const focus = of('focusin');
    const down = of('keydown'), up = of('keyup');
    const press = down[2], release = up[2], escape = down[3];
    const click = one('click'), before = one('beforeEscape'), after = one('afterEscape');
    const settled = one('settled'), end = one('end');
    for (const group of [down, up]) {
        assert.deepEqual(group.map(e => e.code), ['Tab', 'Tab', key, 'Escape']);
        assert.equal(group[2].key, key === 'Enter' ? key : ' ');
        assert.ok(group.every(e => !e.shift));
    }
    const inOrder = list => list.every((e, i) => !i || events.indexOf(e) > events.indexOf(list[i - 1]));
    assert.ok(inOrder(early ? [release, settled, before] : [settled, down[0]]));
    of('dispatch').forEach((event, i) => assert.ok(inOrder([event, down[i]])));
    assert.ok(inOrder([down[0], focus[0], up[0], down[1], focus[1], up[1], press,
        ...(key === 'Enter' ? [click, release] : [release, click]), before, escape, up[3], after, end]));
    assert.ok(events.filter(e => /^(focus|key|click|beforetoggle|toggle)/.test(e.type)).every(e => e.trusted));
    const trigger = end.theme.id;
    assert.ok(end.menu.id);
    for (const e of events.filter(e => e.menu)) {
        if (e.menu.id) assert.equal(e.menu.id, end.menu.id);
        if (e.menu.targeted) assert.ok(e.menu.id);
        if (e.theme?.bound) assert.ok(e.menu.targeted);
    }
    for (const name of ['link', 'theme']) {
        const changes = of('dom').filter(e => e.key === name);
        assert.ok(changes[0].icon && changes.every(e => e.node === end[name].id && e.icon === changes[0].icon));
        assert.ok(events.every(e => !e[name] || e[name].id === end[name].id));
    }
    for (const e of [focus[1], press, click]) {
        assert.equal(e.target, 'theme');
        assert.equal(e.targetId, trigger);
        assert.equal(e.active, 'theme');
        assert.ok(e.theme.focused && e.theme.ring);
    }
    for (const e of [settled, before, after, end]) {
        assert.ok(e.theme.bound && e.menu.targeted);
        assert.equal(e.menu.items, 6);
    }
    assert.ok(!click.menu.open && !press.menu.open);
    assert.equal(!!press.theme.literal, early, 'activation missed the requested render phase');
    const opened = before.menu.open;
    for (const type of ['beforetoggle', 'toggle']) {
        const changes = of(type);
        assert.deepEqual(changes.map(e => e.state), opened ? ['open', 'closed'] : []);
        for (const event of changes) {
            assert.equal(event.targetId, end.menu.id);
            const open = event.state === 'open';
            assert.equal(event.menu.open, type === 'toggle' ? open : !open);
        }
        if (opened) assert.ok(inOrder([click, changes[0], before, escape, changes[1], after]));
    }
    assert.deepEqual(focus.map(e => e.target), opened ? ['link', 'theme', 'Light', 'theme'] : ['link', 'theme']);
    if (opened) {
        assert.ok(focus[2].menu.open && focus[2].menu.inside && before.menu.inside);
        assert.ok(escape.menu.open && escape.menu.inside);
        assert.equal(before.menu.activeId, focus[2].targetId);
        assert.equal(escape.targetId, focus[2].targetId);
        assert.ok(inOrder([click, focus[2], before, escape, focus[3], after]));
        assert.equal(focus[3].targetId, trigger);
    } else {
        assert.ok(!events.some(e => e.menu?.open || e.menu?.inside));
        assert.equal(escape.targetId, trigger);
    }
    for (const e of [after, end]) {
        assert.equal(e.menu.activeId, trigger);
        assert.ok(!e.menu.open && e.theme.focused && e.theme.ring);
    }
    const firstBound = events.find(e => e.theme?.bound);
    const elapsed = (a, b) => Math.round((b.at - a.at) * 10) / 10;
    return {
        key, early, literalAtPress: !!press.theme.literal, literalAtClick: !!click.theme.literal,
        boundAtFocus: focus[1].theme.bound, boundAtPress: press.theme.bound,
        boundAtRelease: release.theme.bound, boundAtClick: click.theme.bound,
        targetAtClick: click.menu.targeted, popupAtClick: !!click.menu.id, itemsAtClick: click.menu.items,
        tabToPress: elapsed(up[1], press), pressToClick: elapsed(press, click),
        clickToFirstBoundSample: elapsed(click, firstBound),
        opened, clickToLight: opened ? elapsed(click, focus[2]) : null,
        escapeToTheme: opened ? elapsed(escape, focus[3]) : null,
    };
}
