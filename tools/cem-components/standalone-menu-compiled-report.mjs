// Compare complete documents, preserving every attempt, including failures
// where a key reached the launcher instead of the intended menu item.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { compiledCases } from './standalone-menu-compiled-cases.mjs';

const [root, fixtureBatch, comparisonBatch, option] = process.argv.slice(2);
assert.ok(option === undefined || option === '--links' || option === '--shared');
const includeLinks = !!option;
const arms = option === '--shared' ? ['shared', 'links'] : includeLinks ? ['links', 'aria'] : ['aria', 'runtime'];
const labels = ['First', 'Middle', 'Last'];
const pointer = input => input === 'mouse' || input === 'touch';

function review(row, arm) {
    assert.deepEqual(row.errors, [], row.id);
    assert.equal(!!row.held, row.delayed);
    for (const tag of ['cem-dropdown', 'cem-menu', 'cem-menu-item']) {
        assert.ok(row.resources.includes(`/packages/cem-components/src/components/${tag}/${tag}.xhtml`));
    }
    assert.ok(row.resources.some(path => path.endsWith('/cem_ql_bg.wasm')));
    assert.deepEqual(row.modules.map(path => path.split('/').pop()).sort(), arm === 'shared' ?
        ['composite-menu-capability.js', 'native-popup-binding.js', 'surface-references.js'] : arm !== 'runtime' ?
        ['composite-menu-capability.js', 'native-popup-binding.js', 'popup-capability.js', 'surface-references.js'] : []);
    const starts = row.events.flatMap((e, i) => e.type === 'before' ? [i] : []);
    assert.equal(starts.length, row.attempts.length);
    assert.equal(row.events.filter(e => e.type === 'click').length, row.clicks.length);
    assert.ok(!row.events.some(e => ['error', 'cem-interaction-error'].includes(e.type)));
    let cursor = 0;
    const eligible = row.items.flatMap((type, i) => type === 'native' ? [] : [i]);
    const attempts = row.attempts.map(([opening, move, activation], i) => {
        const events = row.events.slice(starts[i], starts[i + 1]);
        const all = type => events.filter(e => e.type === type);
        const mark = type => events.find(e => e.type === type);
        const entered = mark('entered'), target = mark('target'), activated = mark('activated'), end = mark('end');
        const count = all('click').length;
        const clicks = row.clicks.slice(cursor, cursor + count);
        cursor += count;
        const reverse = opening === 'ArrowUp';
        // A later group must not change the endpoint selected at the first
        // synchronization. Measure the available controls before focus moves.
        const boundary = mark('delivering') ?? mark('cancelled');
        const group = includeLinks && row.delayed ? boundary?.group : undefined;
        if (includeLinks && row.delayed) {
            assert.ok(group?.length && group.every(label => eligible.includes(labels.indexOf(label))), row.id);
        }
        const first = group ? labels.indexOf(group.at(reverse ? -1 : 0)) : eligible.at(reverse ? -1 : 0);
        const start = eligible.indexOf(first);
        const index = eligible[(start + (move === 'ArrowUp' ? -1 : move ? 1 : 0) + eligible.length) % eligible.length];
        const intended = labels[index], kind = row.items[index];
        const issues = [];
        const check = (condition, issue) => { if (!condition) issues.push(issue); };
        check(mark('before').active === 'Open' && !mark('before').open, 'launcher before entry');
        if (!pointer(opening)) {
            const key = opening === 'Space' ? ' ' : opening;
            const down = all('keydown').find(e => e.target === 'Open');
            check(down?.key === key && down.trusted && down.prevented === opening.startsWith('Arrow'), 'opening key');
        }
        check(entered.open && entered.expanded === 'true' && entered.role === 'menu', 'open menu');
        check(entered.active === labels[first], 'entry');
        check(all('beforetoggle').filter(e => e.trusted).map(e => e.state).join() === 'open,closed', 'native transitions');
        const launch = clicks.filter(e => e.target === 'Open');
        check(launch.length === Number(!opening.startsWith('Arrow')) &&
            launch.every(e => e.trusted && !e.prevented), 'launcher activation');
        if (row.delayed) {
            const opened = mark('opened');
            check(opened.open && opened.active === 'Options' && opened.tabindex === '-1' &&
                !opened.items.length, 'empty container');
            if (arm !== 'runtime') check(all('deferred').length === 1 && all('delivering').length === 1 &&
                !all('cancelled').length, 'deferred delivery');
        }
        if (includeLinks) {
            const entryFocus = events.slice(0, events.indexOf(entered)).filter(e =>
                e.type === 'focusin' && labels.includes(e.target));
            check(entryFocus.length === 1 && entryFocus[0].target === labels[first] && entryFocus[0].open,
                'single focus transfer');
            if (row.delayed) check(boundary?.active === 'Options' && boundary.target === labels[first] &&
                boundary.type === 'delivering' && boundary.at <= entryFocus[0]?.at, 'transfer boundary');
            else check(!boundary && !all('deferred').length, 'unexpected deferred entry');
            // Disabled anchors must stay unavailable through the activation attempt.
            for (const snapshot of [target, activated, end]) {
                check(row.items.every((type, j) => type !== 'unavailable' ||
                    (snapshot.items[j]?.href === null && snapshot.items[j].aria === 'true' &&
                        snapshot.items[j].hostDisabled)), 'disabled link changed');
            }
        }
        assert.equal(entered.items.length, row.items.length);
        entered.items.forEach((item, j) => {
            const type = row.items[j];
            const link = ['link', 'unavailable'].includes(type);
            check(item.label === labels[j] && item.tag === (link ? 'a' : 'button') &&
                item.role === 'menuitem' && item.tabindex === '-1' &&
                item.href === (type === 'link' ? '#destination' : null) &&
                item.hostDisabled === ['native', 'unavailable'].includes(type) &&
                item.disabled === (type === 'native') &&
                item.hostAria === ({ aria: 'true', explicit: 'false' }[type] ?? null) &&
                item.aria === (['aria', 'unavailable'].includes(type) ? 'true' : null), 'item ' + j);
            check(item.height > 0 && item.rowHeight === (row.density === 'normal' ? '3rem' : '1lh'), 'geometry');
        });
        if (move) check(target.active === intended && all('keydown').some(e =>
            e.target === labels[first] && e.key === move && e.trusted && e.prevented), 'arrow movement');

        const allow = !!activation && ['button', 'explicit', 'link'].includes(kind);
        const reached = target.open && target.active === intended;
        const itemClicks = clicks.filter(e => e.target !== 'Open');
        if (activation) {
            check(reached, 'activation target missed');
            if (pointer(activation)) check(mark('hit')?.hit, 'pointer missed');
            else check(all('keydown').some(e => e.target === intended && e.trusted &&
                e.key === (activation === 'Space' ? ' ' : activation) && e.prevented === !allow), 'activation key');
        }
        check(itemClicks.length === Number(allow || pointer(activation)) &&
            itemClicks.every(e => e.target === intended && e.trusted && e.prevented === !allow), 'item click');
        check(all('item-click').length === Number(allow) && all('cem-popup-dismiss').length === Number(allow) &&
            all('command').length === Number(allow && kind !== 'link') &&
            all('command').every(e => e.command === 'choose') &&
            activated.hash === (allow && kind === 'link' ? '#destination' : ''), 'activation effect');
        check(activated.open === !allow && activated.active === (allow ? 'Open' : target.active), 'activation focus');
        check(!end.open && end.expanded === 'false' && end.active === 'Open', 'dismissal');
        return { opening, move, activation, group, endpoint: row.items[first], expected: labels[first],
            active: entered.active, target: target.active, kind, reached, end: end.active,
            cancelled: all('cancelled').length, commands: all('command').length, hash: activated.hash,
            geometry: entered.items.map(item => item.height), issues };
    });
    assert.equal(cursor, row.clicks.length);
    // Deduplicate repeated snapshots of a host's recorded diagnostic.
    const diagnostics = [...new Set(row.events.flatMap(e => (e.diagnostics ?? []).map(d =>
        [d.label, d.code, d.message].join(' | '))))];
    return { id: row.id, engine: row.engine, version: row.version, arm, diagnostics, attempts };
}

const results = [];
for (const engine of ['chromium', 'firefox']) {
    const profiles = compiledCases(engine, includeLinks);
    for (const [arm, batch] of [[arms[0], fixtureBatch], [arms[1], comparisonBatch]]) {
        const dir = join(root, 'standalone-compiled-' + engine + '-' + batch);
        assert.deepEqual((await readdir(dir)).filter(f => f.endsWith('.json')).sort(),
            profiles.map(p => p.id + '.json').sort());
        for (const profile of profiles) {
            const row = JSON.parse(await readFile(join(dir, profile.id + '.json'), 'utf8'));
            assert.equal(row.engine, engine);
            if (includeLinks) assert.equal(row.arm, arm);
            for (const [key, value] of Object.entries(profile)) assert.deepEqual(row[key], value);
            const result = review(row, arm);
            if (arm === arms[1]) {
                const original = results.find(r => r.engine === engine && r.id === row.id);
                assert.equal(original.version, row.version);
                result.sameGeometry = original.attempts.every((a, i) =>
                    a.geometry.join() === result.attempts[i].geometry.join());
                result.sameDiagnostics = original.diagnostics.join() === result.diagnostics.join();
            }
            results.push(result);
        }
    }
}
console.log(JSON.stringify(results, null, 2));
for (const arm of arms) {
    const docs = results.filter(r => r.arm === arm);
    const attempts = docs.flatMap(r => r.attempts);
    const failures = attempts.filter(a => a.issues.length);
    const diagnostics = docs.filter(d => d.diagnostics.length);
    console.error(arm, failures.length, 'of', attempts.length, 'attempts with findings,',
        diagnostics.length, 'of', docs.length, 'documents with diagnostics');
    if (failures.length || diagnostics.length ||
        docs.some(d => d.sameGeometry === false || d.sameDiagnostics === false)) process.exitCode = 1;
}
