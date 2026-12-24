// Change only the served button template. Keep the actual nested declaration,
// request authority, upgrade order and native button/link branches intact.
import assert from 'node:assert/strict';

export function headerFallback(source) {
    const style = '{style @type="text/css" |```';
    assert.equal(source.split(style).length, 2);
    assert.equal(source.split('gap: var(--cem-dim-x-small);').length, 2);
    // Match the canonical row gap and Unicode metrics without reserving a
    // larger target. The literal and the real glyph switch in the same style pass.
    const css = `
        cem-icon[part~=leading]:not(:has(> [part~=content])),
        cem-icon:has(> [part~=content]) + [part~=literal] { display: none; }
        :scope > :where([part~=control]) > [part~=literal] {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            font-size: var(--cem-icon-size);
            block-size: var(--cem-icon-size);
            line-height: 1;
        }
        :scope > :where([part~=control]) > [part~=literal] > span {
            font-size: inherit;
            line-height: inherit;
            position: relative;
            top: -0.0625em;
        }`;
    let branches = 0;
    const result = source.replace(style, style + css + '```}' + style)
        // Only Playground has two visible flex children. Other controls
        // retain a single visible icon host or its temporary substitute.
        .replace('gap: var(--cem-dim-x-small);', 'gap: calc(var(--cem-icon-size) / 4);')
        .replace(/\{cem-icon @size=[\s\S]*?\{slot\}\}/g, icon => {
            const link = branches++ === 0;
            const test = link ? '(datadom.attributes.part ?? "") == "index" &amp;&amp; $imageValue == "⌂"'
                : '(datadom.attributes.part ?? "") == "trigger" &amp;&amp; $imageValue == "◐"';
            const leading = icon.replace('{cem-icon ', '{cem-icon @part=leading ');
            const content = link ? leading.replace('{slot}', '') + '{slot}'
                : leading + '{span @part=literal @aria-hidden=true |{span | {$imageValue}}}';
            return "{cem:choose |{cem:when @test='" + test + "' |" + content + '}{cem:otherwise |' + icon + '}}';
        });
    assert.equal(branches, 2);
    return result;
}
