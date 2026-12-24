import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chooserProjection } from './priority-chooser-writes.mjs';

export async function recordedHigh(path) {
    const fixture = JSON.parse(await readFile(new URL('./priority-high-entry.json', import.meta.url), 'utf8'));
    if (path === 'recorded') return fixture;
    const bytes = await readFile(path);
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest, 'edc819bbdc53f4c211355f3a250e067d261fad7bff5443223fe038f781c0435a');
    const row = JSON.parse(bytes).rows[5];
    const events = [...row.setup.events, ...row.trace];
    const index = events.findIndex(e => e.op === 'chooser-read' && e.rev === 4 && e.origin === 1);
    const read = events[index], before = events[index + 1], after = events[index + 2];
    assert.ok(read.fresh && read.eligible && !read.skip && read.raw === 'high' && read.value === 'low');
    assert.ok(before.valueRequested && before.valueRequest === '1' && after.local === 'high');
    const chain = chooserProjection(events, before);
    const stamp = events.slice(0, index).findLast(e => e.host === 'chooser' && e.name === 'value-request');
    assert.ok(stamp.to === read.request && stamp.renderToken === chain[3].renderToken);
    const extracted = { digest, chain: [...chain, stamp], value: read.raw, request: read.request };
    assert.deepEqual(extracted, fixture);
    return extracted;
}

// Override just the two inputs of one synchronous model read. Do not
// mutate host attributes, schedule a render or replace the selection.
export function highEntryModule(source, scalarClick = false) {
    const signature = 'function synchronizeModel(instance, state, prepared) {';
    const inputs = "    const authoredValue = instance.getAttribute('value');\n    const valueRequest = instance.getAttribute('value-request');";
    assert.equal(source.split(signature).length, 2);
    assert.equal(source.split(inputs).length, 2);
    const scalar = scalarClick ? "globalThis.priorityDeferredValue?.(instance, state.authoredValue) ?? instance.getAttribute('value')" :
        "instance.getAttribute('value')";
    return source.replace(signature, `globalThis.priorityReadHigh = (host, record) =>
    synchronizeModel(host, SELECT_STATES.get(host), undefined, record);
function synchronizeModel(instance, state, prepared, replay) {`)
        .replace(inputs, `    const authoredValue = replay ? replay.value : ${scalar};
    const valueRequest = replay ? replay.request : instance.getAttribute('value-request');`);
}
