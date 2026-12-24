// Audit a matched isolation run. Preserve baseline failures even when the
// comparison with explicit owner evidence clears a particular assertion.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const duplicate = 'registry_same_scope_duplicate';
const collision = 'browser_tag_collision';
const unavailable = 'registry_unavailable';
const findings = [];
const workerFallback = [];
let documents = 0;
for (const engine of ['chromium', 'firefox']) {
    for (const scenario of ['story', 'inline-parent', 'inline-child', 'icon-parent', 'icon-child',
        'named', 'boundaries', 'move', 'peer-move', 'cross-named', 'cross-page']) {
        let baseline;
        for (const mode of ['packed', 'trace', 'proof', 'bounded']) {
            const key = [engine, mode, scenario].join('-');
            const row = JSON.parse(await readFile(join(process.argv[2], key + '.json'), 'utf8'));
            assert.deepEqual([row.engine, row.mode, row.scenario, row.errors], [engine, mode, scenario, []], key);
            documents++;
            const control = mode === 'packed' || mode === 'trace';
            if (mode === 'packed') baseline = row.result;
            if (mode === 'trace') assert.deepEqual(row.result, baseline, key);
            if (scenario === 'story') {
                assert.equal(row.result.passed, !control, key);
                if (control) assert.match(row.result.message, /expected cem-element\.registry_same_scope_duplicate, received cem-element\.browser_tag_collision/);
                if (mode === 'packed') findings.push([key, row.result.message]);
                continue;
            }
            const events = row.result.events;
            const steps = Object.fromEntries(events.map(e => [e.step, e]));
            assert.equal(Object.keys(steps).length, events.length);
            for (const event of events) assert.ok(event.stable, key + ' ' + event.step);
            function check(step, code) {
                const actual = steps[step].diagnostics.map(([severity, name]) => [severity, name]);
                if (engine === 'firefox' && steps[step] === events[0] && actual[0]?.[0] === 'warning') {
                    assert.deepEqual(actual.shift(), ['warning', 'cem.processing_host.worker_startup_fallback'], key);
                    workerFallback.push(key);
                }
                assert.deepEqual(actual, code ? [['error', 'cem-element.' + code]] : [], key + ' ' + step);
            }
            function style(step, owner) {
                const event = steps[step];
                assert.deepEqual([event.styles, event.original, event.owner], [owner ? 1 : 0, !!owner, owner], key + ' ' + step);
            }
            function host(step, visible = true) {
                check(step, visible ? undefined : unavailable);
                assert.equal(steps[step].visible, visible, key);
                assert.equal(steps[step].content, visible ? scenario.startsWith('icon-') ? '◐' : 'Ready' : null, key);
            }
            if (scenario === 'named') {
                check('first');
                assert.equal(steps.reconnected.reconnected, true, key);
                host('before');
                check('replacement');
                style('replacement', 'replacement');
                host('after', false);
                host('after-reconnect');
                if (mode === 'packed') findings.push([key, 'new host unavailable after named remount']);
            } else if (scenario === 'boundaries') {
                check('named');
                for (const step of ['outside', 'sibling', 'moved']) check(step, collision);
                host('inside');
                host('outside-host', false);
                host('moved-host', false);
                check('named-remount');
                style('named-remount', 'named-remount');
                host('replacement-host', false);
            } else if (scenario.startsWith('cross-')) {
                check('first');
                check('same-runtime', collision);
                check('cross-runtime');
                host('inside');
                host('outside', scenario === 'cross-page');
                const changed = scenario === 'cross-page' && mode === 'proof';
                check('replacement', changed ? undefined : collision);
                if (mode === 'packed') findings.push([key, 'first cross-runtime alias admitted across registry boundary']);
                if (changed) findings.push([key, 'wider comparison admitted replacement after named alias']);
            } else if (scenario === 'move' || scenario === 'peer-move') {
                check('first');
                check('alias');
                const peer = scenario === 'peer-move';
                check('while-moved', peer && mode === 'proof' ? duplicate : collision);
                if (!peer) host('moved-host', false);
                check(peer ? 'after-removal' : 'after-return', control ? collision : undefined);
                host(peer ? 'after' : 'returned-host');
            } else {
                check('first');
                check('local-duplicate', duplicate);
                check('alias');
                check('live-duplicate', control ? collision : duplicate);
                check('incompatible', control ? collision : duplicate);
                check('replacement', control ? collision : undefined);
                host('before');
                style('before', 'first');
                style('handoff', control ? undefined : 'replacement');
                host('after');
                style('after', control ? undefined : 'replacement');
                style('removed');
                assert.ok(steps.reconnected.reconnected);
                style('reconnected', 'alias');
                check('local-remount');
                style('child-disposed', scenario.endsWith('-child') ? undefined : 'local-remount');
                check('disposed', 'scope_disposed');
                style('parent-disposed');
                if (mode === 'packed') findings.push([key, 'wrong duplicate diagnostic and identical remount refused']);
                else {
                    const hits = row.trace.filter(event => event.bounded);
                    assert.equal(hits.length, 3, key);
                    for (const hit of hits) assert.deepEqual([hit.previous, hit.original, hit.incoming, hit.live, hit.peer],
                        ['missing', 'none', 'none', 'none', 'none'], key);
                }
            }
        }
    }
}
console.log(JSON.stringify({ documents, findings, workerFallback }, null, 2));
if (findings.length) process.exitCode = 1;
