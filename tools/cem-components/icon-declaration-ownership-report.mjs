// Preserve startup failures separately from settled navigation and the
// intentional, post-settlement same-scope rejection.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const duplicate = [['error', 'cem-element.registry_same_scope_duplicate']];
const expected = {
    link: ['Component playground', '⌂', 'Playground', 104.14, 19],
    button: ['Change theme', '◐', '', 13.97, 16],
};
const usable = c => c.focused && c.visible && c.hit && c.width > 0 && c.height > 0;
function review(row) {
    const { events, layout, arm, engine, id } = row;
    assert.deepEqual(row.errors, []);
    assert.equal(row.sameClass, true);
    const all = type => events.filter(e => e.type === type);
    const one = type => {
        assert.equal(all(type).length, 1, type);
        return all(type)[0];
    };
    const defined = one('defined');
    assert.equal(all('click').length, 0);
    assert.equal(all('control').length, layout.length);
    assert.equal(all('glyph').length, layout.length);
    const phases = ['entry', 'settled', 'boundary', 'reverse', 'challenged', 'forward'].map(one);
    assert.deepEqual(events.filter(e => e.controls), phases);
    const [entry, settled, boundary, reverse, challenged, forward] = phases;
    assert.deepEqual(phases.map(e => e.active), [entry.active, entry.active, 'after', layout[0], layout[0], 'after']);

    const declarations = settled.declarations;
    const owners = [...(arm === 'nested' ? [] : ['page']), ...(arm === 'page' ? [] : layout)];
    assert.deepEqual(declarations.map(d => d.owner), owners);
    const accepted = declarations.filter(d => !d.diagnostics.length);
    assert.equal(accepted.length, 1);
    if (arm !== 'nested') assert.equal(accepted[0].owner, 'page');
    for (const d of declarations) {
        assert.equal(d.src, d.owner === 'page' ? '@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml#cem-icon' :
            '../cem-icon/cem-icon.xhtml#cem-icon');
        if (d !== accepted[0]) assert.deepEqual(d.diagnostics, duplicate);
    }
    const challenge = challenged.declarations.at(-1);
    assert.equal(challenge.owner, 'page');
    assert.ok(!declarations.some(d => d.id === challenge.id));
    assert.deepEqual(challenge.diagnostics, duplicate);
    assert.deepEqual(challenged.declarations.slice(0, -1), declarations);
    assert.deepEqual(challenged.controls, reverse.controls);
    const sizes = {};
    for (const phase of phases.slice(1)) {
        assert.equal(phase.density, 'super-compact');
        assert.deepEqual(phase.diagnostics, []);
        if (phase !== challenged) assert.deepEqual(phase.declarations, declarations);
        assert.deepEqual(phase.controls.map(c => c.name), layout);
        for (const [i, c] of phase.controls.entries()) {
            const [label, image, text, width, height] = expected[c.name];
            assert.deepEqual([c.label, c.glyph, c.text.replace(/\s/g, '')], [label, image, image + text]);
            assert.deepEqual([c.zone, c.minHeight, c.height], ['0px', '0px', height]);
            assert.ok(Math.abs(c.width - width) < 0.1 && c.glyphVisible && c.visible && c.hit);
            assert.equal(c.focused, phase.active === c.name);
            assert.deepEqual({ ...c, focused: false }, { ...settled.controls[i], focused: false });
            assert.equal(c.id, all('control').find(e => e.name === c.name).id);
            assert.equal(c.glyphId, all('glyph').find(e => e.name === c.name).id);
            sizes[c.name] = [c.width, c.height];
        }
    }

    function tabVisits(start, end, shift, count) {
        const slice = events.slice(start ? events.indexOf(start) + 1 : 0, events.indexOf(end));
        const tabs = slice.filter(e => e.type === 'keydown' && e.key === 'Tab');
        const focus = slice.filter(e => e.type === 'focusin');
        assert.equal(tabs.length, count);
        assert.equal(focus.length, count);
        for (const [i, key] of tabs.entries()) {
            const visit = focus[i];
            assert.ok(key.trusted && key.shift === shift && visit.trusted);
            assert.equal(key.target, i ? focus[i - 1].target : start?.active ?? 'body');
            assert.ok(key.at <= visit.at && (!tabs[i + 1] || visit.at <= tabs[i + 1].at));
            assert.equal(visit.control.name, visit.target);
            if (visit.target !== 'after') {
                const c = settled.controls.find(c => c.name === visit.target);
                assert.equal(visit.control.id, c.id);
                if (start) assert.deepEqual(visit.control, { ...c, focused: true });
            }
        }
        return { focus, tabs };
    }
    const { focus, tabs } = tabVisits(null, entry, false, layout.length);
    assert.equal(entry.active, focus.at(-1).target);
    const visits = layout.map((name, i) => {
        const hit = focus[i], c = hit.control;
        const inserted = all('control').find(e => e.name === name).at;
        const glyph = all('glyph').find(e => e.name === name).at;
        if (hit.target !== name) assert.equal(hit.target, 'after');
        const outcome = hit.target !== name ? (inserted > tabs[i].at ? 'absent' : 'skipped') :
            c.width === 0 && c.height === 0 ? 'zero' : !usable(c) ? 'unusable' : c.glyphVisible ? 'ready' : 'text';
        return { name, outcome, inserted, glyph, tab: tabs[i].at, focus: hit.at, target: hit.target };
    });
    tabVisits(settled, boundary, false, settled.active === 'after' ? 0 : 1);
    assert.deepEqual(tabVisits(boundary, reverse, true, layout.length).focus.map(e => e.target), [...layout].reverse());
    assert.deepEqual(tabVisits(challenged, forward, false, layout.length).focus.map(e => e.target), [...layout.slice(1), 'after']);
    const requests = row.resources.slice(0, row.beforeChallenge);
    assert.equal(requests.filter(p => p.endsWith('/cem-icon-button.xhtml')).length, 1);
    const iconRequests = requests.filter(p => p.endsWith('/cem-icon.xhtml')).length;
    assert.ok(iconRequests >= 1);
    return { id, engine, arm, layout, owner: accepted[0].owner, duplicates: declarations.length - 1,
        defined: defined.at, iconRequests, visits, sizes };
}

const [chromium, firefox] = process.argv.slice(2);
assert.ok(chromium && firefox);
const results = [], versions = {};
for (const [engine, directory] of Object.entries({ chromium, firefox })) {
    const sizes = {};
    for (const layout of [['link'], ['button'], ['link', 'button'], ['button', 'link']]) {
        for (const arm of ['nested', 'page', 'both']) for (let iteration = 1; iteration <= 3; iteration++) {
            const id = [layout.join('-'), iteration, arm].join('-');
            const row = JSON.parse(await readFile(join(directory, id + '.json'), 'utf8'));
            versions[engine] ??= row.version;
            assert.deepEqual([row.id, row.engine, row.version, row.arm, row.layout, row.iteration],
                [id, engine, versions[engine], arm, layout, iteration]);
            assert.ok(Number.isInteger(row.beforeChallenge) && row.beforeChallenge <= row.resources.length);
            const result = review(row);
            for (const [name, size] of Object.entries(result.sizes)) {
                sizes[name] ??= size;
                assert.deepEqual(size, sizes[name]);
            }
            results.push(result);
        }
    }
}
const summary = {};
for (const [name, rows] of Object.entries(Object.groupBy(results, r => r.arm + '-' + r.layout.length))) {
    const visits = rows.flatMap(r => r.visits);
    summary[name] = { loads: rows.length, duplicates: rows.reduce((n, r) => n + r.duplicates, 0),
        visits: visits.length, outcomes: Object.fromEntries(Object.entries(Object.groupBy(visits, v => v.outcome))
            .map(([outcome, matches]) => [outcome, matches.length])) };
}
console.log(JSON.stringify({ versions, summary, results }, null, 2));
if (results.some(r => r.duplicates || r.visits.some(v => !['ready', 'text'].includes(v.outcome)))) process.exitCode = 1;
