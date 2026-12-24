// Playwright response only. Reuse the independent fixture's verified
// acquisition and render the literal until the real glyph exists.
import { independentResponses } from './icon-independent-fixture.mjs';

function unicode(source) {
    return source.replace(/<template id="cem-icon-button" type="text\/cem-ml" requires="[^"]+">[\s\S]*?<\/template>/g, template => {
        const css = `
        :scope > :where([part~=control]) > [part~=literal] {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            font-size: var(--cem-icon-size);
            block-size: var(--cem-icon-size);
            line-height: 1;
        }
        :scope:where([size=small]) > :where([part~=control]) > [part~=literal] {
            font-size: var(--cem-icon-size-small);
            block-size: var(--cem-icon-size-small);
        }
        :scope:where([size=large]) > :where([part~=control]) > [part~=literal] {
            font-size: var(--cem-icon-size-large);
            block-size: var(--cem-icon-size-large);
        }
        :scope > :where([part~=control]) > [part~=literal] > span {
            font-size: inherit;
            line-height: inherit;
            position: relative;
            top: -0.0625em;
        }
        cem-icon:has(> [part~=content]) + [part~=literal],
        cem-icon:not(:has(> [part~=content])) {
            display: none;
        }`;
        const literal = '{cem:if @test="seq:count(datadom.attributes.image) > 0 &amp;&amp; str:length(str:trim($imageValue)) > 0 &amp;&amp; str:length($imageValue) &lt; 3" |' +
            '{span @part=literal @aria-hidden=true |{span | {$imageValue}}}}';
        const slot = '{slot | {$label}}';
        const style = '{style @type="text/css" |```';
        if (template.split(slot).length !== 3 || !template.includes(style)) throw Error('unexpected standalone template');
        // Keep the fallback within its own declaration stylesheet import budget.
        return template.replace(style, style + css + '```}' + style).replaceAll(slot, literal + slot);
    });
}

export function unicodeResponses(loader, styles) {
    return independentResponses(loader, styles, unicode);
}
