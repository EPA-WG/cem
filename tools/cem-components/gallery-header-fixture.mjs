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

// Move only the authored trigger line, leaving dependency order, popup body,
// storage, interaction names, the trailing slot and native navigation intact.
export function dropdownBeforeTrigger(source) {
    const lines = source.split('\n');
    const trigger = lines.findIndex(line => line.trimStart().startsWith('{cem-icon-button @part=trigger '));
    const slot = lines.findIndex(line => line.trim() === '{slot}');
    assert.ok(trigger > 0 && slot > trigger + 2);
    assert.ok(lines[trigger].endsWith('}'));
    assert.ok(lines[trigger + 1].trimStart().startsWith('{cem-dropdown @part=menu @trigger-for="@theme-trigger" '));
    assert.equal(lines[slot - 1].trim(), '}');
    const [button] = lines.splice(trigger, 1);
    lines.splice(slot - 1, 0, button);
    return lines.join('\n');
}

// Borrow only the slider page's dropdown declaration. Keep the nested
// Theme declaration so normal same-scope duplicate rejection still runs.
export function pageDropdown(source) {
    const theme = '{cem-element @tag=cem-theme-switch ';
    assert.equal(source.split(theme).length, 2);
    assert.ok(!source.includes('{cem-element @tag=cem-dropdown '));
    const declaration = '{cem-element @tag=cem-dropdown @capability=popup @src="@epa-wg/cem-components/components/cem-dropdown/cem-dropdown.xhtml#cem-dropdown"}';
    return source.replace(theme, declaration + '\n\n' + theme);
}
