import assert from 'node:assert/strict';

const names = ['low', 'normal', 'high'];

export function verifyLocalReceipt(local, host, ids, previous, value, marked = value) {
    assert.equal(local.op, 'local-markers');
    assert.equal(local.host, host);
    assert.equal(local.value, value);
    assert.deepEqual(local.ids, ids);
    assert.equal(local.rowIds.length, names.length);
    assert.ok(local.rowIds.every(Boolean) && new Set(local.rowIds).size === names.length);
    const markers = value => [
        { 'aria-activedescendant': local.rowIds[names.indexOf(value)] },
        ...names.map(name => ({ 'aria-selected': String(name === value), 'data-active': String(name === value) }))
    ];
    assert.deepEqual(local.before, markers(previous));
    assert.deepEqual(local.after, markers(marked));
    const expected = [];
    // Rows first, then the list's active descendant. Reject redundant writes too.
    for (const i of [1, 2, 3, 0]) {
        for (const [name, from] of Object.entries(local.before[i])) {
            const to = local.after[i][name];
            if (from !== to) expected.push({ id: local.ids[i], name, from, to });
        }
    }
    assert.deepEqual(local.writes, expected);
}
