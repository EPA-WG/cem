import { button, bundle, folder, icon, source } from './icon-source-cases.mjs';

export const iconPath = source(icon);
export const fallbackPath = folder + 'cem-icon/cem-icon.xhtml';
export const cases = [];
for (const [profile, kind, path] of [
    ['command', 'command', source(button)],
    ['bundle', 'command', bundle],
    ['label', 'label', source(button)],
    ['projected', 'projected', bundle],
    ['link', 'link', source(button)],
    ['forced', 'label', bundle],
]) {
    const policies = ['normal', 'slow', 'missing', 'allowed', 'denied'];
    if (kind === 'command') policies.push('early');
    for (const policy of policies) {
        cases.push({ profile, kind, path, policy, iconPath });
    }
}
export const key = (engine, mode, { profile, policy, delayMs, trial }) =>
    [engine, mode, profile, policy, ...(trial ? [delayMs === null ? 'f2' : delayMs + 'ms', 'r' + trial] : [])].join('-');
