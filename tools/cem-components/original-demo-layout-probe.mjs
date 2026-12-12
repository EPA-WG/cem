import assert from 'node:assert/strict';

export function measureOriginalDemoLayout() {
    const root = document.querySelector('cem-gallery-page > [part=content]');
    return [...root.querySelectorAll('.demo-link-group,.demo-form-layout,.demo-form-actions')].map(node => {
        const style = getComputedStyle(node);
        return { kind: node.className, display: style.display, wrap: style.flexWrap,
            rowGap: parseFloat(style.rowGap), columnGap: parseFloat(style.columnGap),
            rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize),
            compactEligible: matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))').matches,
            token: style.getPropertyValue('--cem-gap-group').trim(),
            links: [...node.querySelectorAll('a[href]')].map(link => [link.textContent.trim(), link.getAttribute('href')]) };
    });
}

export function assertOriginalDemoLayout(groups, fixture, density) {
    const kinds = fixture === 'cem-action-gallery' ? ['demo-form-layout', 'demo-form-actions'] : ['demo-link-group'];
    assert.deepEqual(groups.map(group => group.kind), kinds);
    for (const group of groups) {
        assert.equal(group.display, group.kind === 'demo-form-layout' ? 'grid' : 'flex');
        if (group.display === 'flex') assert.equal(group.wrap, 'wrap');
        const expected = density === 'super-compact' || density === 'compact' && group.compactEligible ? .5 : .75;
        assert.equal(group.token, `${expected}rem`);
        assert.ok(Math.abs(group.rowGap / group.rootFont - expected) < .001);
        assert.ok(Math.abs(group.columnGap / group.rootFont - expected) < .001);
        assert.equal(group.links.length, group.kind === 'demo-link-group' ? 2 : 0);
    }
}

export function assertOriginalDemoCandidates(measurement) {
    assert.deepEqual(measurement.targets.filter(target => target.spacingConflicts.length &&
        (target.demoLinkGroup || target.legend === 'Native forms')), [], 'repaired demo utility/form targets must have clear spacing');
}
