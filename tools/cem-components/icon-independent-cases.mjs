import { cases as loading } from './icon-loading-cases.mjs';

export const cases = loading.filter(t => ['label', 'projected'].includes(t.kind));
for (const test of cases.filter(t => t.policy === 'slow')) cases.push({ ...test, policy: 'held' });
for (const profile of ['label', 'projected']) {
    const test = cases.find(t => t.profile === profile);
    for (const policy of ['early', 'preloaded', 'refused']) cases.push({ ...test, policy });
}

for (const [profile, kind] of [['distinct', 'label'], ['precedence', 'projected']]) {
    const sample = cases.find(t => t.profile === kind);
    for (const policy of ['normal', 'held', 'missing', 'denied']) cases.push({ ...sample, profile, policy });
}
