import assert from 'node:assert/strict';

// Read-only fixture evidence. Expected values come from the D1 dimension and
// D2 coupling tables, not generic touch-target recommendations or pixel floors.
export function measureFieldSpacingTheme() {
    const root = document.querySelector('cem-gallery-page > [part=content]');
    const css = getComputedStyle(root);
    const tokens = ['--cem-dim-small', '--cem-dim-medium', '--cem-gap-group',
        '--cem-coupling-zone-min', '--cem-coupling-guard-min', '--cem-coupling-halo'];
    return {
        rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize),
        theme: root.getAttribute('data-theme'), density: root.dataset.cemDensity,
        compactEligible: matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))').matches,
        tokens: Object.fromEntries(tokens.map(name => [name, css.getPropertyValue(name).trim()])),
        groups: [...root.querySelectorAll('.demo-link-group,.property-groups,.property-options')]
            .filter(node => node.checkVisibility({ checkVisibilityCSS: true })).map(node => {
                const style = getComputedStyle(node);
                const kind = node.matches('.demo-link-group') ? 'links' : node.matches('.property-groups') ? 'fields' : 'options';
                const token = kind === 'links' ? '--cem-gap-group' : kind === 'fields' ? '--cem-dim-medium' : '--cem-dim-small';
                return { kind, token, inherited: style.getPropertyValue(token).trim(),
                    display: style.display, wrap: style.flexWrap, direction: style.flexDirection,
                    rowGap: style.rowGap, columnGap: style.columnGap };
            }),
    };
}

export function assertFieldSpacingTheme(sample, density) {
    assert.equal(sample.density, density);
    assert.ok(Number.isFinite(sample.rootFont) && sample.rootFont > 0);
    const pixels = value => {
        const match = value.match(/^(\d+(?:\.\d+)?|\.\d+)(rem|px)$/);
        assert.ok(match, `expected resolved REM/zero-pixel dimension: ${value}`);
        assert.ok(match[2] === 'rem' || Number(match[1]) === 0, `nonzero CEM dimension must remain REM-based: ${value}`);
        assert.equal(Number(match[1]) * 8 % 1, 0, 'CEM dimension follows the one-eighth REM lattice');
        return Number(match[1]) * (match[2] === 'rem' ? sample.rootFont : 1);
    };
    const compact = density === 'compact' && sample.compactEligible;
    const superCompact = density === 'super-compact';
    const expected = {
        '--cem-dim-small': .75, '--cem-dim-medium': 1,
        '--cem-gap-group': compact || superCompact ? .5 : .75,
        '--cem-coupling-zone-min': superCompact ? 0 : compact ? 1.5 : 3,
        '--cem-coupling-guard-min': superCompact ? 0 : .5,
        '--cem-coupling-halo': compact || superCompact ? 0 : .25,
    };
    for (const [token, rem] of Object.entries(expected))
        assert.equal(pixels(sample.tokens[token]), rem * sample.rootFont, `${token}: inherited D1/D2 density contract`);
    assert.ok(sample.groups.some(group => group.kind === 'links'), 'authored utility-link groups are measured');
    for (const group of sample.groups) {
        assert.equal(group.display, 'flex');
        assert.equal(group.direction, group.kind === 'options' ? 'column' : 'row');
        if (group.kind !== 'options') assert.equal(group.wrap, 'wrap');
        for (const gap of [group.rowGap, group.columnGap])
            assert.ok(Math.abs(parseFloat(gap) - pixels(group.inherited)) < .1, `${group.kind}: computed gap consumes ${group.token}`);
    }
}
