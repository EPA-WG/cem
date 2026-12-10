// Rectangular spacing candidates, not an automatic conformance verdict.
export function measureTargetSpacing({ fixture, allContent = false, popupId = null }) {
    const root = document.querySelector('cem-gallery-page > [part=content]') ?? document.body;
    const selector = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=treeitem],[role=tab],[role=option]' + (fixture.startsWith('cem-source-editor') ? ',[role=textbox][contenteditable]' : '');
    const visible = node => node.checkVisibility({ checkVisibilityCSS: true }) && !node.closest('[inert]') && getComputedStyle(node).pointerEvents !== 'none';
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; };
    const all = [...root.querySelectorAll(selector)].filter(node => allContent || fixture === 'cem-bundle' || node.closest('[slot=demo]'));
    let excluded = 0;
    const targets = all.filter(node => !popupId || document.getElementById(popupId)?.contains(node)).flatMap(node => {
        if (!visible(node) || node.matches(':disabled,[aria-disabled=true]') || node.querySelector(selector)) { excluded++; return []; }
        const areas = [node, ...node.labels ?? []].filter(visible).flatMap(element => [...element.getClientRects()].map(r => ({ x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }))).filter(r => r.width > 0 && r.height > 0);
        if (!areas.length) { excluded++; return []; }
        let host = node.parentElement;
        while (host && !host.localName.startsWith('cem-')) host = host.parentElement;
        const x = Math.min(...areas.map(r => r.x)), y = Math.min(...areas.map(r => r.y));
        const width = Math.max(...areas.map(r => r.x + r.width)) - x, height = Math.max(...areas.map(r => r.y + r.height)) - y;
        const style = getComputedStyle(node);
        return [{ tag: host?.localName ?? node.localName, element: node.localName, part: node.getAttribute('part'),
            name: (node.getAttribute('aria-label') || node.textContent || node.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 100),
            demoLinkGroup: node.localName === 'a' && !!node.closest('.demo-link-group'),
            propertyGroup: node.closest('fieldset')?.querySelector('legend')?.textContent?.trim(),
            labels: [...node.labels ?? []].map(label => label.textContent.trim()),
            legend: node.closest('cem-demo-element')?.getAttribute('legend'), size: host?.getAttribute('size'),
            densityBoundary: node.closest('[data-cem-density]')?.getAttribute('data-cem-density'),
            rect: rect(node), areas, box: { x, y, width, height },
            radius: style.borderRadius, clipPath: style.clipPath,
            zone: style.getPropertyValue('--cem-coupling-zone-min').trim(), guard: style.getPropertyValue('--cem-coupling-guard-min').trim(),
            sizeCandidate: areas.some(r => r.width >= 24 && r.height >= 24) }];
    });
    for (const [index, target] of targets.entries()) {
        target.index = index;
        target.spacingConflicts = [];
        target.spacingClearance = null;
        if (target.sizeCandidate) continue;
        const cx = target.box.x + target.box.width / 2, cy = target.box.y + target.box.height / 2;
        for (const [otherIndex, other] of targets.entries()) {
            if (index === otherIndex) continue;
            const areaClearance = Math.min(...other.areas.map(r => Math.hypot(Math.max(r.x - cx, 0, cx - r.x - r.width), Math.max(r.y - cy, 0, cy - r.y - r.height)) - 12));
            const circleClearance = other.sizeCandidate ? Infinity : Math.hypot(cx - other.box.x - other.box.width / 2, cy - other.box.y - other.box.height / 2) - 24;
            const clearance = Math.min(areaClearance, circleClearance);
            target.spacingClearance = Math.min(target.spacingClearance ?? Infinity, clearance);
            const areaConflict = areaClearance < -0.01;
            const circleConflict = circleClearance < -0.01;
            if (areaConflict || circleConflict) target.spacingConflicts.push(otherIndex);
        }
    }
    return { viewport: innerWidth, pageWidth: document.documentElement.scrollWidth, media: Object.fromEntries(['pointer: fine', 'pointer: coarse', 'hover: hover', 'any-pointer: coarse'].map(query => [query, matchMedia(`(${query})`).matches])),
        rootFontSize: getComputedStyle(document.documentElement).fontSize, excluded, targets };
}
