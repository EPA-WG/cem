// Run the shared scenarios against the fixture. Keep the historical
// controls in their original directories.
import { collectRegistryComparison } from './registry-browser.mjs';
import { fixtureResponses } from './registry-loader-fixture.mjs';

const group = process.argv[4];
if (!['alias', 'admission', 'remount'].includes(group)) throw Error('Choose alias, admission or remount');
const aliasCases = ['story', 'inline-parent', 'inline-child', 'icon-parent', 'icon-child',
    'named', 'boundaries', 'move', 'peer-move', 'cross-named', 'cross-page'];
const { story, run } = await import('./registry-alias-cases.mjs');
const suite = group === 'alias' ? {
    cases: aliasCases.map(scenario => ({ scenario, lib: '/node_modules/@epa-wg/cem-elements/dist/lib/' })),
    key: (engine, mode, test) => [engine, mode, test.scenario].join('-'),
    inspect: run, story,
} : await import('./registry-' + group + '-review.mjs');
await collectRegistryComparison({ ...suite, candidate: fixtureResponses });
