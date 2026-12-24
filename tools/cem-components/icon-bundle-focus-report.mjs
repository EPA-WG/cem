// Compare a fresh, uninstrumented route with the two diagnostic controls
// and the authored trace. Optional additional authored runs stay separate.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// The historical mode still requires the original Firefox miss. The
// adopted page must pass without any response substitutions in either run.
const adopted = process.argv[2] === '--adopted';
const dirs = process.argv.slice(adopted ? 3 : 2);
if (adopted) assert.equal(dirs.length, 2, 'Expected plain and authored trace directories');
else assert.ok(dirs.length >= 4, 'Expected baseline, authored, without-autofocus and inert-payload directories');
const variants = [undefined, 'authored', 'without-autofocus', 'inert-payload'];
const results = [];
let id;
const check = (a, b) => assert.deepEqual(a, b, id);
const diagnostic = [['error', 'cem-element.registry_same_scope_duplicate']];
const header = ['link', 'theme', 'link'];
const dialog = ['task', 'shell', 'task'];
const route = focus => focus.map(item => {
    if (item.target === 'link') return 'link';
    if (item.target === 'button') return 'theme';
    return item.element.match(/>Open bundled (task|shell)</)?.[1];
});

function auditTrace({ trace, focus, engine }) {
    const { events, order, walk, open, closed, variant } = trace;
    const boundary = events.findIndex(e => e.type === 'settled');
    assert.ok(boundary > 0, id);
    const early = events.slice(0, boundary), later = events.slice(boundary + 1);
    const startup = early.filter(e => e.type === 'focusin');
    const drafts = early.filter(e => e.type === 'draft');
    const final = drafts.at(-1).target;
    const exposed = drafts.find(e => e.target.dialog === null && e.target.connected);
    const autofocus = variant !== 'without-autofocus';
    check([events[boundary].active.name, events[boundary].scroll], ['body', 0]);
    check([final.connected, final.dialog, final.autofocus], [true, false, autofocus]);
    if (adopted || variant === 'inert-payload') check(exposed, undefined);
    if (adopted) {
        check(drafts.length, 1);
        check([drafts[0].defined, final.parent, final.label], [true, 'div', 'Draft']);
        check([open.name, open.label, closed.name], ['draft', 'Draft', 'task']);
    }
    // Removing autofocus isolates the attribute only if the direct input
    // was still exposed to the document before Firefox upgraded the host.
    if (variant === 'without-autofocus' && engine === 'firefox') assert.ok(exposed, id);
    if (exposed) {
        check([exposed.defined, exposed.target.parent, exposed.target.autofocus], [false, 'cem-dialog', autofocus]);
        const removed = drafts.find(e => e.target.id === exposed.target.id && !e.target.connected);
        check([removed?.active.name, removed?.target.parent], ['body', 'cem-payload:payload']);
        assert.notEqual(exposed.target.id, final.id, id);
        if (startup.length) {
            check(startup.length, 1);
            check(startup[0].target, exposed.target);
            check([autofocus, startup[0].active.id], [true, exposed.target.id]);
            assert.ok(exposed.time <= startup[0].time && startup[0].time <= removed.time, id);
        }
    } else check(startup, []);
    check(route(focus), startup.length ? dialog : header);
    check(order.slice(0, 2).map(n => n.label), ['Component playground', 'Change theme']);
    check(order.slice(0, 2).map(n => n.name), ['link', 'theme']);
    check(order.slice(9, 11).map(n => n.name), ['task', 'shell']);
    for (const n of order.slice(0, 11)) {
        check([n.tabIndex, n.visible, n.hit], [0, true, true]);
        assert.ok(n.width > 0 && n.height > 0, id);
    }
    for (const n of order.slice(0, 2)) check([n.density, n.zone], ['super-compact', '0px']);
    const origin = startup.length ? [9, 10, 9] : [0, 1, 0];
    const backward = startup.length ? order.slice(0, 9).reverse() : [];
    const forward = order.slice(1, 10);
    check(walk.map(n => n.id), [...backward, ...forward].map(n => n.id));
    check(walk.map(n => n.key), [...backward.map(() => 'Shift+Tab'), ...forward.map(() => 'Tab')]);
    for (const n of [...walk, open, closed]) check([n.hit, n.focusVisible], [true, true]);
    check([open.id, open.dialog, open.autofocus, closed.id], [final.id, true, autofocus, order[9].id]);
    check(events.filter(e => e.trusted === false), []);
    const keys = later.filter(e => e.type === 'keydown' && e.key !== 'Shift');
    check(keys.map(e => (e.shift ? 'Shift+' : '') + e.key),
        ['Tab', 'Tab', 'Shift+Tab', ...walk.map(n => n.key), 'Enter', 'Escape']);
    check(keys[0].target.name, 'body');
    check(later.filter(e => e.type === 'click').map(e => e.target.id), [order[9].id]);
    check(later.filter(e => e.type === 'focusin').map(e => e.target.id),
        [...origin.map(i => order[i].id), ...walk.map(n => n.id), open.id, closed.id]);
    return { exposed: !!exposed, earlyFocus: !!startup.length, reverseSteps: backward.length };
}

const dimensions = new Map();
if (adopted) {
    for (const dir of dirs) for (const folder of ['playgrounds', 'dist']) {
        id = join(dir, 'installed/node_modules/@epa-wg/cem-components', folder, 'cem-bundle.html');
        const markup = await readFile(id, 'utf8');
        assert.match(markup, /<cem-dialog [^>]*trigger="Open bundled task"[^>]*>\s*<template>\s*<input autofocus aria-label="Draft">\s*<\/template>\s*<\/cem-dialog>/, id);
    }
}
for (const engine of ['chromium', 'firefox']) for (const delivery of ['source', 'packed']) {
    let baseline, controls;
    for (const [i, dir] of dirs.entries()) {
        id = join(dir, engine + '-' + delivery + '-cem-bundle.html.json');
        const row = JSON.parse(await readFile(id, 'utf8'));
        baseline ??= row;
        check([row.engine, row.delivery, row.version, row.errors, row.blocked], [engine, delivery, baseline.version, [], []]);
        check(row.trace?.variant, i < variants.length ? variants[i] : 'authored');
        check(row.initialFocus.startsWith('<body'), true);
        check(row.requests.toSorted(), baseline.requests.toSorted());
        check(row.declarations, baseline.declarations);
        for (const [tag, count] of [['cem-icon', 16], ['cem-icon-button', 4]]) {
            const nodes = row.declarations.filter(n => n.tag === tag);
            check(nodes.length, count);
            check(nodes.filter(n => !n.diagnostics.length).map(n => n.src), ['@epa-wg/cem-components/components.xhtml#' + tag]);
            for (const n of nodes) if (n.diagnostics.length) check(n.diagnostics, diagnostic);
        }
        for (const n of row.focus) check([n.hit, n.focusVisible], [true, true]);
        if (adopted) {
            check(route(row.focus), header);
            for (const n of row.focus) {
                const link = n.target === 'link';
                check([n.density, n.zone, n.minHeight], ['super-compact', '0px', '0px']);
                check(n.height, link ? 19 : 16);
                assert.ok(Math.abs(n.width - (link ? 104.12 : 13.97)) < 0.1, id);
            }
        }
        if (i === 0) {
            if (!adopted) check(route(row.focus), engine === 'firefox' ? dialog : header);
            continue;
        }
        const evidence = auditTrace(row);
        if (i === 1) check(route(row.focus), route(baseline.focus));
        const sizes = row.trace.order.slice(0, 11).map(n => [n.name, n.width, n.height, n.density, n.zone]);
        if (adopted) {
            if (!dimensions.has(engine)) dimensions.set(engine, sizes);
            check(sizes, dimensions.get(engine));
            for (const n of baseline.focus) {
                const control = sizes[n.target === 'link' ? 0 : 1];
                check([n.width, n.height], control.slice(1, 3));
            }
        }
        controls ??= sizes;
        check(sizes, controls);
        results.push({ dir, engine, delivery, route: route(row.focus), ...evidence });
    }
}
console.log(JSON.stringify(results, null, 2));
