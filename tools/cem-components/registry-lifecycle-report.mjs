// Audit the frozen comparison. Keep observed failures separate from a
// malformed capture or a regression in an invariant.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const scenarios = ['upgrade', 'rollback', 'ancestry', 'rename', 'receipt',
    'ssr-valid', 'ssr-wrong-path', 'ssr-no-path', 'ssr-no-source',
    'ssr-late-source', 'ssr-late-path', 'ssr-late-move', 'ssr-replaced-parent', 'ssr-replaced-ancestor'];
const inlineOnly = process.argv[3] === '--inline';
if (process.argv[3] && !inlineOnly) throw Error('Unknown lifecycle audit mode');
const workerFallback = new Set();
const duplicate = 'registry_same_scope_duplicate', unavailable = 'registry_unavailable';
const styled = 'rgb(1, 2, 3)';
const findings = { staleStyle: [], retainedVerification: [] };
const controls = { staleLookup: [], blankReplacement: [], staleAdoption: [] };
const sameElementNoRetry = [];
let id, pairs = 0;
function check(value, expected) { assert.deepEqual(value, expected, id); }
function diagnostic(entries, expected) {
    const codes = entries.map(d => d.slice(0, 2));
    if (id.startsWith('firefox-') && codes[0]?.[1] === 'cem.processing_host.worker_startup_fallback') {
        check(codes.shift()[0], 'warning');
        workerFallback.add(id);
    }
    check(codes, expected ? [['error', 'cem-element.' + expected]] : []);
}

function auditSsr(r, scenario, candidate) {
    const replaced = scenario === 'ssr-replaced-ancestor';
    const valid = scenario === 'ssr-valid';
    const adopted = valid || (replaced && !candidate);
    const refusedBeforeRead = {
        'ssr-wrong-path': 'resume_declaration_registry',
        'ssr-no-path': 'resume_resource_authority',
        'ssr-no-source': 'resume_declaration_receipt_missing',
    }[scenario];
    check(r.reads, refusedBeforeRead ? [] : [{ status: 200, credentials: 'omit' }]);
    check([r.retained, r.text, r.marker], [true, 'Ready', !adopted]);
    check([r.defined, r.visible, r.owned], [adopted, adopted, adopted]);
    const refused = 'hydration_native_refused';
    diagnostic(r.host, scenario === 'ssr-no-source' ? refused : undefined);
    if (adopted) {
        diagnostic(r.declaration);
        check(r.verified, true);
        if (!valid) controls.staleAdoption.push(id);
    } else if (replaced) {
        diagnostic(r.declaration, unavailable);
        if (r.verified) findings.retainedVerification.push(id);
    } else {
        diagnostic(r.declaration, scenario === 'ssr-wrong-path' ? 'scope_invalid' : refused);
        check(r.declaration.at(-1)[2].endsWith('cem.ssr.' + (refusedBeforeRead ?? 'resume_stale_declaration')), true);
        check(r.verified, false);
    }
}

function auditInline({ registrations: reg, snapshots: s, trace }, scenario, candidate, size) {
    const rollback = scenario === 'rollback';
    const change = ['ancestry', 'rename', 'receipt'].includes(scenario);
    const state = (defined, visible, styles) => ({
        defined, logical: true, local: true, owns: true, visible, outside: false, styles,
    });
    const define = { phase: 'define', depth: 1, ...state(false, true, 0) };
    const connect = { phase: 'connect', depth: 1, ...state(true, true, 0) };
    check(trace, rollback ? [define] : [define, connect]);
    function registration(name, owns, code) {
        check(reg[name].owns, owns);
        diagnostic(reg[name].diagnostics, code);
    }
    if (rollback) {
        const empty = { defined: false, logical: false, local: false, owns: false,
            visible: false, outside: false, styles: 0 };
        check(s.failed, empty);
        registration('first', false, 'browser_define_failed');
        registration('sameElement', false, 'browser_define_failed');
        check(s.sameElement, empty);
        check(reg.sameElement.started, true);
        sameElementNoRetry.push(id);
        registration('retry', true);
    } else registration('first', true);
    if (scenario === 'upgrade') registration('reentrant', false, duplicate);
    registration('duplicate', false, duplicate);
    registration('replacement', true);
    if (change) {
        registration('reconnect', true, candidate ? unavailable : undefined);
        check(reg.reconnect.started, !candidate);
        registration('peer', !candidate, candidate ? (scenario === 'ancestry' ? 'browser_tag_collision' : duplicate) : undefined);
        // The original's diagnostic history survives a successful return.
        check(reg.restored.started, true);
        registration('restored', true, candidate ? unavailable : undefined);
        if (!candidate) controls.staleLookup.push(id);
    }
    assert.ok(size.length === 2 && size.every(n => n > 0), id);
    const checkSize = actual => assert.ok(actual.length === 2 &&
        actual.every((n, i) => Math.abs(n - size[i]) < 0.1), id);
    for (const step of ['initial', ...(change ? ['changed', 'claimed', 'restored'] : []), 'handoff']) {
        const snapshot = s[step];
        const invalid = candidate && ['changed', 'claimed'].includes(step);
        const handoff = step === 'handoff';
        const visible = !invalid && (!handoff || candidate);
        const { first, fresh, sibling, immediate, beforeInsert, stable, originalStyle, handedOff, owner, ...rest } = snapshot;
        check(rest, state(true, visible, invalid ? 0 : 1));
        check([immediate, stable], [visible, true]);
        check([first.text, first.zone, fresh.zone, sibling.zone], ['Ready', '0px', '0px', '0px']);
        checkSize(first.size);
        check(first.color === styled, !invalid);
        diagnostic(first.diagnostics, candidate && scenario === 'ancestry' && step !== 'initial' ? unavailable : undefined);
        check(sibling.text, undefined);
        diagnostic(sibling.diagnostics, unavailable);
        diagnostic(fresh.diagnostics, visible ? undefined : unavailable);
        if (visible) {
            check([fresh.text, fresh.color], ['Ready', styled]);
            checkSize(fresh.size);
        } else check([fresh.text, fresh.color], [undefined, null]);
        if (invalid) {
            check(owner, null);
            if (beforeInsert.attached || beforeInsert.count || beforeInsert.color === styled) {
                check(beforeInsert, { count: 1, attached: true, color: styled });
                findings.staleStyle.push(id + '/' + step);
            }
        } else {
            check([beforeInsert.count, beforeInsert.color], [1, styled]);
            if (candidate || !handoff || !change) check(owner, handoff ? 'replacement' : 'active');
            if (step === 'initial' || scenario !== 'ancestry') check(originalStyle, true);
        }
        if (handoff) {
            check(handedOff, true);
            if (!visible) controls.blankReplacement.push(id);
        }
    }
    // A packed peer accepted during the change still holds that stylesheet.
    check(s.end, state(true, false, Number(change && !candidate)));
}

for (const engine of ['chromium', 'firefox']) {
    for (const scenario of scenarios) {
        if (inlineOnly && scenario.startsWith('ssr-')) continue;
        let control;
        for (const mode of ['packed', 'candidate']) {
            id = [engine, mode, scenario].join('-');
            const row = JSON.parse(await readFile(join(process.argv[2], id + '.json'), 'utf8'));
            check([row.engine, row.test, row.mode, row.errors], [engine, { scenario }, mode, []]);
            control ??= row;
            check(row.version, control.version);
            if (scenario.startsWith('ssr-')) auditSsr(row.result, scenario, mode === 'candidate');
            else auditInline(row.result, scenario, mode === 'candidate', control.result.snapshots.initial.first.size);
        }
        pairs++;
    }
}
console.log(JSON.stringify({ pairs, controls, findings, sameElementNoRetry, workerFallback: [...workerFallback] }, null, 2));
if (Object.values(findings).some(list => list.length)) process.exitCode = 1;
