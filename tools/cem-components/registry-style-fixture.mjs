// Extend only the served ownership module of the SSR commit fixture.
import { ancestryResponses } from './registry-ancestry-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';

export function filteredResponses(loader, styles) {
    const responses = ancestryResponses(loader, styles, '--ssr-commit');
    const name = 'declaration-style-ownership.js';
    responses[name] = edit(responses[name],
        'observer.observe(document, { childList: true, subtree: true });',
        `observer.observe(document, {
                childList: true, subtree: true, attributes: true,
                attributeFilter: ['data-cem-registry', 'data-cem-ssr-registry'],
            });`);
    return responses;
}
