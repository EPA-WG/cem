// Audit the SSR comparison separately from the still-open inline style cases.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [directory, run] = process.argv.slice(2);
const scenarios = ['valid', 'wrong-path', 'no-path', 'no-source', 'late-source', 'late-path',
    'late-move', 'replaced-parent', 'replaced-ancestor', 'before-read', 'during-verify',
    'at-registration', 'rollback', 'replaced-declaration'];
const ancestorChanges = ['before-read', 'replaced-ancestor', 'during-verify', 'at-registration'];
const variants = ['packed', 'control', 'late', 'ancestry', 'commit'];
const results = {};
const noRead = {
    'wrong-path': 'resume_declaration_registry',
    'no-path': 'resume_resource_authority',
    'no-source': 'resume_declaration_receipt_missing',
};
const refused = 'hydration_native_refused';
let id;
function check(actual, expected) { assert.deepEqual(actual, expected, id); }
function diagnostics(entries, code, reason) {
    check(entries.map(d => d.slice(0, 2)), code ? [['error', 'cem-element.' + code]] : []);
    if (reason) check(entries[0][2].endsWith('cem.ssr.' + reason), true);
}

function expectedEvents(name, variant) {
    if (noRead[name]) return [];
    const valid = name === 'valid', rollback = name === 'rollback';
    const changed = ancestorChanges.includes(name);
    if (variant === 'packed' || variant === 'control') {
        if (!valid && !rollback && !changed) return ['read', 'verify'];
        const steps = ['read', 'verify', 'write', 'register'];
        if (valid || rollback || variant === 'packed') steps.push('define');
        return steps;
    }
    if (name === 'before-read') return [];
    if (name === 'during-verify') return ['read', 'verify'];
    if (name === 'at-registration') return ['read', 'verify', 'register'];
    if (!valid && !rollback) return ['read'];
    const steps = ['read', 'verify', 'register'];
    if (variant === 'ancestry') steps.push('write');
    steps.push('define');
    if (variant === 'ancestry' && rollback) steps.push('removed');
    if (variant !== 'ancestry' && valid) steps.push('write');
    return steps;
}

function audit(r, name, variant) {
    const valid = name === 'valid', rollback = name === 'rollback';
    const changed = ancestorChanges.includes(name);
    const defined = valid || (variant === 'packed' && changed);
    const adopted = defined && variant !== 'late';
    const retained = (variant === 'control' && changed) ||
        (rollback && ['packed', 'control'].includes(variant));
    const events = expectedEvents(name, variant);
    check(r.events, events);
    check(r.reads, events.length ? [{ status: 200, credentials: 'omit' }] : []);
    check([r.defined, r.visible, r.owned, r.verified], [defined, defined, defined, defined || retained]);
    check([r.retained, r.text, r.marker], [true, 'Ready', !adopted]);
    if (defined) diagnostics(r.declaration);
    else if (rollback) diagnostics(r.declaration, 'browser_define_failed');
    else if (name === 'at-registration' || (variant === 'control' && changed)) {
        diagnostics(r.declaration, 'registry_unavailable');
    } else {
        diagnostics(r.declaration, name === 'wrong-path' ? 'scope_invalid' : refused,
            noRead[name] ?? 'resume_stale_declaration');
    }
    if (name === 'replaced-declaration') {
        check([r.substitute.owned, r.substitute.verified], [false, false]);
        diagnostics(r.substitute.diagnostics, refused, 'resume_declaration_receipt_missing');
    } else check(r.substitute, undefined);
    if (name === 'no-source' || name === 'replaced-declaration') {
        diagnostics(r.host, refused, 'resume_declaration_receipt_missing');
    } else if (valid && !adopted) diagnostics(r.host, refused, 'resume_declaration_resource');
    else diagnostics(r.host);

    const totals = results[variant] ??= { validAdoptions: 0, staleAdoptions: 0, refusals: 0,
        writesOnRefusal: 0, retainedOnRefusal: 0, validFailures: 0 };
    if (valid && adopted) totals.validAdoptions++;
    if (!valid && adopted) totals.staleAdoptions++;
    if (valid && !adopted) totals.validFailures++;
    if (!r.defined) {
        totals.refusals++;
        if (r.events.includes('write')) totals.writesOnRefusal++;
        if (r.verified) totals.retainedOnRefusal++;
    }
}

for (const engine of ['chromium', 'firefox']) {
    for (const name of scenarios) {
        const scenario = 'ssr-' + name;
        let packed;
        for (const variant of variants) {
            id = [engine, variant, scenario].join('-');
            const mode = variant === 'packed' ? 'packed' : 'candidate';
            const file = [engine, mode, scenario].join('-') + '.json';
            const read = async (group, path) => JSON.parse(await readFile(join(directory,
                'registry-ssr-' + group + '-' + run, path), 'utf8'));
            const row = await read(variant === 'packed' ? 'commit' : variant, file);
            check([row.engine, row.mode, row.test, row.errors], [engine, mode, { scenario }, []]);
            if (variant === 'packed') {
                packed = row;
                check(await read('ancestry', file), packed);
            }
            check(row.version, packed.version);
            audit(row.result, name, variant);
        }
    }
}
console.log(JSON.stringify(results, null, 2));
