import { installCemElementRuntime } from '../dist/index.js';
import {
    defineCemDemoElement,
    setCemDemoSsrRegistryVerifier,
} from '../../cem-demo-element/dist/cem-demo-element.js';

// Resolve image slices under an exact gallery grant. Links have a separate
// URL resolution path and never serve as image authority.
const imageGrants = new Set([
    'wc-square.svg', 'angular.svg', 'semantic-ui.svg', 'open-wc.svg',
    'flutter.svg', 'refine.svg', 'bootstrap.svg', 'vue.svg', 'lit.svg',
    'redux.svg', 'svelte.svg', 'solid.svg', 'nextjs.svg', 'react.svg',
    'README.md',
].map(name => new URL('./framework-logos/' + name, import.meta.url).href));
imageGrants.add('https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg');

const runtime = installCemElementRuntime(window, {
    resolveScopedModuleUrl({ authoredSpecifier, currentContext, referrer }) {
        const base = referrer?.kind === 'url'
            ? new URL(referrer.value, currentContext.baseUrl)
            : referrer?.context.baseUrl ?? currentContext.baseUrl;
        const url = new URL(authoredSpecifier, base);
        if (referrer?.kind === 'url' && referrer.value === '#hex-grid-image' && !imageGrants.has(url.href)) {
            throw new Error('The hex-grid host has no image grant for ' + url.href);
        }
        return url.href;
    },
});
setCemDemoSsrRegistryVerifier(document, runtime.verifyCemDemoSsrRegistry.bind(runtime));
defineCemDemoElement(window.customElements);
