import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const key = row => JSON.stringify([row.width, row.hasTouch, row.theme, row.colorScheme, row.density]);
const summary = { startupCases: 0, blockedInertPayloads: 0, configurations: 0, states: 0, baselineTargets: 0, headerControlComparisons: 0 };
for (const engine of ['chromium', 'firefox']) {
    const startup = await read(`theme-inert-payload-final-${engine}/observations.json`);
    assert.equal(startup.length, 20);
    const seen = new Set();
    for (const row of startup) {
        const id = JSON.stringify([row.resource, row.width, row.hasTouch]);
        assert.ok(!seen.has(id)); seen.add(id);
        assert.equal(row.engine, engine);
        assert.equal(row.assertInertPopup, true); assert.equal(row.eagerPopup, false);
        assert.equal(row.density, 'super-compact'); assert.equal(row.outcome, 'passed');
        assert.equal(row.themeAfter, 'cem-theme-dark'); assert.equal(row.triggerFocused, true);
        assert.equal(row.navigationDeclarationRequests, 0);
        assert.match(row.navigation, /\/cem-accordion\.html$/);
        assert.ok(Math.abs(row.pending.link.y - row.frames.at(-1).linkY) < .1);
        if (row.resource === 'cem-dropdown.xhtml') {
            assert.equal(row.resourceRequested, true); assert.equal(row.holdFrames, 12);
            assert.equal(row.pending.dropdowns.length, 1);
            const popup = row.pending.dropdowns[0];
            assert.equal(popup.open, 'false'); assert.equal(popup.popup, false);
            assert.equal(popup.liveMenus, 0); assert.equal(popup.inertChoices, 6);
            summary.blockedInertPayloads++;
        }
        summary.startupCases++;
    }
    const before = new Map((await read(`index-review-fragments-composed-${engine === 'firefox' ? 'native-firefox' : engine}/observations.json`)).map(row => [key(row), row]));
    const after = await read(`index-review-fragments-inert-${engine}/observations.json`);
    assert.equal(after.length, 84);
    const configurations = new Set();
    for (const row of after) {
        const id = key(row), previous = before.get(id);
        assert.ok(previous); assert.ok(!configurations.has(id)); configurations.add(id);
        assert.equal(row.headerThemeInput, 'native-pointer');
        assert.deepEqual(row.states.map(state => state.spacing), [false, true]);
        for (const [i, state] of row.states.entries()) {
            const original = previous.states[i];
            assert.equal(state.chrome.visibility, 'visible'); assert.equal(state.chrome.controls.length, 2);
            for (const [j, control] of state.chrome.controls.entries()) {
                assert.ok(control.hit);
                for (const dimension of ['width', 'height'])
                    assert.ok(Math.abs(control.box[dimension] - original.chrome.controls[j].box[dimension]) < .15, `header ${id} ${dimension}`);
                summary.headerControlComparisons++;
            }
            assert.equal(state.measured.targets.length, original.measured.targets.length);
            for (const [j, target] of state.measured.targets.entries()) {
                const old = original.measured.targets[j];
                assert.equal(target.name, old.name); assert.equal(target.zone, old.zone);
                assert.deepEqual(target.spacingConflicts, old.spacingConflicts);
                for (const dimension of ['width', 'height'])
                    assert.ok(Math.abs(target.box[dimension] - old.box[dimension]) < .15);
                if (!i) summary.baselineTargets++;
            }
            assert.ok(state.fragments.links.every(link => link.hits.every(hit => hit.href === link.href)));
            summary.states++;
        }
        summary.configurations++;
    }
}
const negative = await read('theme-inert-payload-negative/observations.json');
assert.equal(negative.length, 1);
assert.equal(negative[0].eagerPopup, true); assert.equal(negative[0].outcome, 'failed');
assert.match(negative[0].error, /pending menu must stay outside the live DOM/);
assert.equal(negative[0].pending.dropdowns[0].liveMenus, 1);
summary.eagerPayloadRejected = true;
summary.allStartupStabilityAccepted = false; // Narrow normal-density toolbar remains separate.
await writeFile(resolve(base, 'theme-inert-popup-verification.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(summary);
