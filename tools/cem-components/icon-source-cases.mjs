// Only the two provider tags participate. Each automatic requester is one level up.
export const icon = 'cem-icon', button = 'cem-icon-button', nav = 'cem-nav';
export const parent = tag => tag === icon ? button : nav;
export const folder = '/node_modules/@epa-wg/cem-components/';
export const bundle = folder + 'dist/components.xhtml';
export const source = (tag, directory = folder + 'src/components') => directory + '/' + tag + '/' + tag + '.xhtml';

export const malformed = ['missing', 'ambiguous', 'wrong-owner', 'wrong-wrapper', 'wrong-type', 'wrong-fragment'];
export const cases = [];
for (const tag of [icon, button]) {
    for (const mirrored of ['explicit', 'automatic']) {
        for (const first of ['explicit', 'automatic']) {
            cases.push({ group: 'mirror', tag, mirrored, first });
        }
    }
    for (const fault of malformed) cases.push({ group: 'target', tag, fault });
}
for (const first of ['explicit', 'automatic']) cases.push({ group: 'edge', tag: button, first });

// The ceiling contains only these exact GET paths. A cached declaration
// still has to satisfy the rights of the current requesting application.
export const grants = {
    missing: null,
    direct: [button],
    intermediate: [nav],
    downstream: [nav, button],
    cached: [button],
    borrowed: [nav, button],
    late: [bundle],
    revoked: [nav, button, icon],
    allowed: [nav, button, icon],
    'allowed-borrowed': [nav, button, icon],
    'allowed-late': [bundle, icon],
};
for (const scenario of Object.keys(grants)) cases.push({ group: 'authority', scenario });

export function key(engine, mode, test) {
    return [engine, test.group, test.tag, test.mirrored, test.first, test.fault, test.scenario].filter(Boolean).join('-');
}
