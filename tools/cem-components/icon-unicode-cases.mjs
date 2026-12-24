import { button, bundle, source } from './icon-source-cases.mjs';
import { iconPath } from './icon-loading-cases.mjs';

export const cases = [];
function add(profile, image, path, policies, options = {}) {
    for (const policy of policies) {
        cases.push({ profile, image, path, policy, kind: 'command', iconPath, ...options });
    }
}
const direct = source(button);
const core = ['normal', 'held', 'missing', 'denied'];
for (const [profile, glyph, path] of [['command', '◐', direct], ['bundle', '★', bundle]]) {
    add(profile, glyph, path, [...core, 'slow', 'early', 'allowed', 'preloaded', 'refused']);
}
add('astral', '🔍', direct, core);
add('variation', '☀\uFE0E', bundle, core);
add('small', '★', direct, core, { size: 'small' });
add('large', '◐', bundle, core, { size: 'large' });
add('forced', '◐', bundle, core);
add('link', '↗', direct, ['normal', 'held', 'missing'], { kind: 'link' });
// No icon-only fallback has been selected for these inputs.
for (const [profile, value] of Object.entries({
    omitted: null, empty: '', spaces: '  ', url: './icon.svg', font: 'fa-star', ligature: 'home', long: '★★★',
})) add(profile, value, direct, ['missing'], { excluded: true });
