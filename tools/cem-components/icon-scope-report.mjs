// Characterize the current public API. Keep unexpected alias diagnostics
// and failed remounts visible separately from required collision refusals.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const findings = [];
const path = '/node_modules/@epa-wg/cem-components/src/components/';
const duplicate = 'registry_same_scope_duplicate';
const collision = 'browser_tag_collision';
const scenarios = ['concurrent', 'page-first', 'child-first', 'registry-first', 'registry-last', 'relocated-first', 'relocated-last'];
for (const engine of ['chromium', 'firefox']) {
    for (const scenario of scenarios) {
        const key = engine + '-' + scenario;
        const row = JSON.parse(await readFile(join(process.argv[2], key + '.json'), 'utf8'));
        assert.deepEqual([row.engine, row.scenario, row.errors], [engine, scenario, []], key);
        const steps = Object.fromEntries(row.events.map(event => [event.step, event]));
        assert.equal(Object.keys(steps).length, row.events.length);
        for (const event of row.events) assert.ok(event.defined && event.stable, key + ' ' + event.step);
        function check(step, code) {
            const diagnostics = steps[step].diagnostics.map(([severity, value]) => [severity, value]);
            assert.deepEqual(diagnostics, code ? [['error', 'cem-element.' + code]] : [], key + ' ' + step);
        }
        function style(step, owner) {
            const event = steps[step];
            assert.deepEqual([event.styles, event.originalStyle, event.styleOwner],
                [owner ? 1 : 0, !!owner, owner], key + ' ' + step);
        }
        if (scenario === 'concurrent') {
            const accepted = steps.one.diagnostics.length ? 'two' : 'one';
            check(accepted);
            check(accepted === 'one' ? 'two' : 'one', duplicate);
            check('remount');
            assert.deepEqual(row.requests, [path + 'cem-icon/cem-icon.xhtml']);
        } else if (scenario.startsWith('registry-')) {
            const local = scenario === 'registry-first';
            check(local ? 'registry' : 'page');
            check(local ? 'page' : 'registry', collision);
            check('indirect', 'scope_invalid');
            assert.deepEqual(steps.inside.resolvable, [!local, false]);
            assert.ok(steps.inside.visible && steps.inside.glyph === '◐');
        } else if (scenario.startsWith('relocated')) {
            const base = scenario === 'relocated-first' ? '/mirror/' : path;
            for (const step of ['first', 'alias', 'nested']) check(step);
            assert.equal(steps.nested.glyph, '◐');
            assert.equal(new URL(steps.nested.base).pathname, base + 'cem-icon-button/cem-icon-button.xhtml');
            assert.equal(new URL(steps.nested.iconBase).pathname, base + 'cem-icon/cem-icon.xhtml');
            assert.equal(row.requests.at(-1), base + 'cem-icon/cem-icon.xhtml');
        } else {
            const childFirst = scenario === 'child-first';
            check('first');
            check('same-scope', duplicate);
            check('conflict', childFirst ? collision : 'registry_inherited_collision');
            check('alias');
            check('remount');
            for (const step of ['second-alias', 'peer-remount']) {
                if (steps[step].diagnostics[0]?.[1] === 'cem-element.' + collision) {
                    check(step, collision);
                    findings.push({ key, step, diagnostic: steps[step].diagnostics[0] });
                } else check(step, step === 'second-alias' ? duplicate : undefined);
            }
            for (const step of ['consumers', 'owner-removed']) assert.deepEqual(steps[step].glyphs, ['⌂', '◐']);
            style('consumers', 'first');
            style('owner-removed', 'alias');
            style('alias-removed', 'remount');
            style('all-removed');
            style('reconnect', 'first');
            assert.equal(steps['peer-reconnect'].reconnected, true);
            assert.equal(steps['child-disposed'].pageConnected, true);
            style('child-disposed', childFirst ? undefined : 'first');
            assert.equal(steps['child-disposed'].resolvable[0], !childFirst);
            check('after-disposal', 'scope_disposed');
            check('fresh-root', childFirst ? 'scope_disposed' : undefined);
            style('root-disposed');
        }
    }
}
console.log(JSON.stringify({ scenarios, findings }, null, 2));
if (findings.length) process.exitCode = 1;
