// Audit the saved matrix. A complete inventory can still contain failures.
// Missing files, missing combinations and failed calibrations stop the audit.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { densities, profiles, schemes } from './mw-profile-review.mjs';

const root = process.argv[2];
const read = async (...path) => JSON.parse(await readFile(join(root, ...path), 'utf8'));
const followUp = process.argv.includes('--layout-follow-up');
const layouts = {
    editor: ['cem-source-editor.html'],
    headings: ['cem-action-gallery.html', 'cem-select.html', 'cem-textarea.html', 'index.html'],
    navigation: ['cem-menu-keynav.html', 'cem-menu-keynav-rtl.html', 'cem-paginator.html'],
    bundle: ['cem-bundle.html'],
};
const names = [
    'cem-bundle.html', 'index.html', 'cem-menu-keynav.html', 'cem-menu-keynav-rtl.html',
    'cem-action-gallery.html', 'cem-slider-gallery.html', 'cem-slider.html', 'cem-tooltip.html',
    'cem-dialog.html', 'cem-autocomplete.html', 'cem-textarea.html', 'cem-paginator.html',
    'cem-select.html', 'cem-tabs.html', 'cem-tree.html', 'cem-source-editor.html',
    'cem-workspace.html', 'cem-timepicker.html',
];
const modes = schemes.flatMap(scheme => densities.map(density => [scheme, density]));
const expected = profiles.flatMap(([mode]) => modes.map(pair => [mode, ...pair]));
const errors = [];
const report = { browsers: {}, errors };

function checkRender(row, name, engine) {
    assert.equal(row.name, name);
    assert.deepEqual(row.errors, [], name);
    assert.deepEqual(row.requests, [], name);
    assert.ok(row.render.instances > 0 && row.render.tags.length > 0);
    const unexpected = row.render.diagnostics.filter(code => code !== 'cem-element.registry_same_scope_duplicate');
    if (unexpected.length) errors.push({ engine, name, diagnostics: unexpected });
}

function checkProfiles(row, overflow) {
    const { name } = row;
    assert.deepEqual(row.profiles.map(t => [t.mode, t.scheme, t.density]), expected);
    for (const t of row.profiles) {
        assert.equal(t.width, t.mode === 'resize' ? 1280 : 320);
        assert.equal(t.font, t.mode === 'resize' ? '32px' : '16px');
        assert.equal(t.dark, t.scheme.endsWith('dark'));
        if (t.mode === 'spacing') assert.ok(Math.abs(parseFloat(t.spacing) - 1.92) < 0.01);
        assert.equal(t.zone, t.density === 'super-compact' ? '0px' : t.density === 'compact' && t.fine ? '1.5rem' : '3rem');
        assert.ok(Number.isInteger(t.overflow) && t.overflow >= 0);
        if (t.overflow) overflow.push({ name, ...t });
    }
}

function checkEnvironment(batch, env) {
    for (const key of ['engine', 'version', 'platform', 'release', 'features']) {
        assert.deepEqual(batch[key], env[key]);
    }
}

async function controls(engine) {
    const dir = engine + '-checks';
    const env = await read(dir, 'environment.json');
    const native = await read(dir, 'native.json');
    assert.equal(env.engine, engine);
    assert.equal(native.formValue, 'sample');
    assert.deepEqual(native.fragment, { events: [true], revealed: true });
    assert.equal(native.emulated, true);
    const slider = await read(dir, 'cem-slider-gallery.html.json');
    checkRender(slider, 'cem-slider-gallery.html', engine);
    const { menu, values, rectangles, tabToUpper } = slider.controls;
    assert.deepEqual(menu.map(m => m.key), ['Enter', 'Space']);
    for (const { entry, next, returned } of menu) {
        assert.deepEqual(entry, { name: 'Light', role: 'menuitemradio', menu: true });
        assert.deepEqual(next, { name: 'Dark', role: 'menuitemradio', menu: true });
        assert.ok(returned);
    }
    assert.deepEqual(values, [['25','75'], ['75','75'], ['75','80'], ['25','75']]);
    const [a, b] = rectangles;
    assert.ok(tabToUpper && a.y + a.height <= b.y && rectangles.every(r => r.height > 0 && r.width > 0));
    const editor = await read(dir, 'cem-source-editor.html.json');
    checkRender(editor, 'cem-source-editor.html', engine);
    assert.deepEqual(editor.editor, ['auto', 'off', 'auto'].map(highlight => ({
        highlight, checked: [highlight === 'auto', highlight === 'off'], retained: true, text: 'Hello source', errors: [],
    })));
    return { env, native };
}

for (const engine of ['chromium', 'firefox', 'webkit']) {
    const { env, native } = await controls(engine);
    const { version, platform, features } = env;
    const dirs = {
        chromium: ['chromium-profiles'],
        firefox: ['ff0', 'ff1', 'ff2'],
        webkit: ['profiles0', 'wk2', 'wk3', 'wk4', 'wk5'],
    }[engine];
    const pages = [], overflow = [], stress = {};
    const inventoryDir = engine + '-inventory';
    const inventory = await read(inventoryDir, 'cem-paginator-gallery.html.json');
    const inventoryEnv = await read(inventoryDir, 'environment.json');
    checkEnvironment(inventoryEnv, env);
    checkRender(inventory, 'cem-paginator-gallery.html', engine);
    assert.deepEqual(inventory.checks.map(t => [t.mode, t.overflow]),
        [['baseline', 0], ['spacing', 0], ['root200', 0]]);
    checkProfiles(inventory, overflow);
    const links = native.tab[0] === 'a';
    for (const key of ['scope', 'modal', 'popover', 'open', 'closed', 'anchor', 'untilFound', 'beforematch',
        'inert', 'has', 'plaintext', 'internals', 'formData', 'checkVisibility', 'focusVisible', 'forcedColors',
        'worker', 'wasm']) assert.equal(features[key], true, engine + ': ' + key);
    assert.deepEqual(native.tab, links ? ['a', 'button', 'a'] : ['button', 'input', 'button']);
    const reruns = new Map();
    if (followUp) {
        for (const [group, files] of Object.entries(layouts)) {
            const dir = engine + '-' + group;
            const batch = await read(dir, 'environment.json');
            assert.deepEqual(batch.names, files);
            checkEnvironment(batch, env);
            for (const name of files) reruns.set(name, await read(dir, name + '.json'));
        }
    }
    let conditions = 0, headerRoutes = 0, repeatedConditions = 0;
    for (const dir of dirs) {
        const batch = await read(dir, 'environment.json');
        checkEnvironment(batch, env);
        for (const name of batch.names) {
            pages.push(name);
            const row = await read(dir, name + '.json');
            checkRender(row, name, engine);
            assert.deepEqual(row.checks.map(t => [t.mode, t.width, t.root]), [
                ['baseline', 320, '16px'], ['spacing', 320, '16px'], ['root200', 320, '32px'],
            ]);
            for (const t of row.checks) {
                if (t.mode === 'root200') { if (t.overflow) stress[name] = t.overflow; }
                else if (t.overflow) errors.push({ engine, name, default: t });
            }
            if (!name.startsWith('cem-menu-keynav')) {
                const [first, second, back] = row.tab;
                assert.deepEqual([first.name, back.name], Array(2).fill(links ? 'Component playground' : 'Change theme'));
                if (links) assert.equal(second.name, 'Change theme');
                assert.ok((links ? row.tab : [first, back]).every(t => t.focused && t.ring && t.width > 0 && t.height > 0));
                headerRoutes++;
            }
            const repeat = reruns.get(name);
            if (repeat) {
                checkRender(repeat, name, engine);
                assert.deepEqual(repeat.checks, row.checks.map(t => ({ ...t, overflow: 0 })), name);
                assert.deepEqual(repeat.tab?.map(t => t.name), row.tab?.map(t => t.name), name);
                if (repeat.tab) assert.ok(repeat.tab.every((t, i) => !row.tab[i].focused
                    || (t.focused && t.ring && t.width > 0 && t.height > 0)));
                assert.deepEqual(repeat.profiles, row.profiles, name);
                repeatedConditions += repeat.profiles.length;
            } else if (stress[name]) errors.push({ engine, name, overflowAtDoubledRoot: stress[name] });
            checkProfiles(row, overflow);
            conditions += row.profiles.length;
        }
    }
    assert.deepEqual(pages.toSorted(), names.toSorted());
    if (overflow.length) errors.push({ engine, overflow });
    report.browsers[engine] = { version, platform, features, native, headerRoutes, conditions, repeatedConditions, inventoryConditions: inventory.profiles.length, stress };
}

const diagnostic = await read('select.json');
assert.equal(new Set(diagnostic.map(t => [t.browser, t.hasTouch, t.route].join('/'))).size, 16);
const keyboard = diagnostic.filter(t => t.route === 'keyboard');
assert.equal(diagnostic.length, 16);
assert.equal(keyboard.length, 4);
assert.ok(keyboard.every(t => t.focusedAfterEntry && t.selectedFirst));
report.nativeMisses = diagnostic.filter(t => !t.selectedFirst);
const keyEnv = await read('keyboard', 'environment.json');
assert.equal(keyEnv.engine, 'firefox');
assert.equal(keyEnv.version, report.browsers.firefox.version);
const keyResults = { conditions: 0, changedIndex: [] };
for (const name of ['cem-paginator.html', 'cem-paginator-gallery.html']) {
    const row = await read('keyboard', name + '.json');
    checkRender(row, name, 'firefox');
    if (followUp) {
        const after = await read('final-keyboard', name + '.json');
        checkRender(after, name, 'firefox');
        assert.deepEqual(after.keyboard, row.keyboard);
        assert.deepEqual(after.checks.map(t => t.overflow), [0, 0, 0]);
    }
    assert.deepEqual(row.keyboard.map(t => [t.width, t.scheme, t.density]),
        [320, 1280].flatMap(width => modes.map(pair => [width, ...pair])));
    for (const t of row.keyboard) {
        assert.ok(t.media);
        assert.deepEqual(t.focus, [true, true]);
        assert.deepEqual(t.values.map(v => v.slice(0, 2)), [['25', '25'], ['10', '10'], ['25', '25']]);
        if (Number(t.values[0][2]) !== Number(t.values[2][2])) keyResults.changedIndex.push({ name, ...t });
        keyResults.conditions++;
    }
}
report.keyboard = keyResults;
const paginator = { conditions: 0, passed: 0, failed: 0, retained25: 0 };
for (const width of [320, 1280]) {
    const dir = 'paginator-' + width;
    const rows = await read(dir, 'observations.json');
    const failures = rows.filter(t => t.outcome === 'failed');
    assert.deepEqual(await read(dir, 'failures.json'), failures);
    for (const fixture of ['cem-paginator', 'cem-paginator-gallery']) {
        const samples = rows.filter(t => t.fixture === fixture);
        assert.deepEqual(samples.map(t => [t.theme === 'native' ? 'native/' + t.colorScheme : t.theme, t.density]), modes);
    }
    assert.equal(rows.length, 2 * modes.length);
    for (const t of rows) {
        assert.ok(t.width === width && t.browser === 'firefox' && t.hasTouch && !t.geometryOnly);
        assert.equal(t.version, report.browsers.firefox.version);
        assert.ok(['passed', 'failed'].includes(t.outcome));
        paginator.conditions++;
        paginator[t.outcome]++;
        if (t.outcome === 'failed' && t.failure.error.includes('Expected: "10"\nReceived: "25"')) {
            const keys = t.failure.events.filter(e => e.type === 'keydown' && e.tag === 'select').map(e => e.key);
            assert.deepEqual(keys.slice(-2), ['Home', 'Enter']);
            paginator.retained25++;
        }
    }
}
report.paginator = paginator;
if (paginator.failed) errors.push({ paginatorFailures: paginator.failed });
console.log(JSON.stringify(report, null, 2));
if (errors.length || report.nativeMisses.length) process.exitCode = 1;
