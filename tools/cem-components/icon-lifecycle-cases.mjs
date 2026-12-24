export const groups = {
    shared: ['keep', 'first', 'second', 'both'],
    stale: ['reinsert', 'source', 'queued'],
    graph: ['self', 'pair', 'opposite', 'limit', 'valid'],
    rollback: ['icon', 'button', 'navigation', 'shared'],
};
export const cases = Object.entries(groups).flatMap(([group, names]) => names.map(name => ({ group, name })));
export const key = (engine, mode, test) => [engine, test.group, test.name].join('-');
