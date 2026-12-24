export const cases = Object.entries({
    owners: ['shared', 'early', 'late', 'borrowed', 'independent', 'replacement', 'detached'],
    boundary: ['ancestor', 'receipt', 'move', 'shared', 'application', 'revoked', 'dispose'],
    pending: ['ancestor', 'receipt', 'dispose'],
}).flatMap(([group, names]) => names.map(name => ({ group, name })));
export const key = (engine, mode, test) => [engine, test.group, test.name].join('-');
