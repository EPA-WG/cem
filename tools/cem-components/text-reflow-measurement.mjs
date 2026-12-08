// Browser-side geometric evidence; candidates require contextual review.
export function measureTextReflow({ mode, fixture }) {
    const viewport = document.documentElement.clientWidth;
    const visible = node => node.checkVisibility({ checkVisibilityCSS: true }) && !node.closest('[inert]');
    const elements = [...document.body.querySelectorAll('*')].filter(node => node instanceof HTMLElement && visible(node));
    const content = document.querySelector('cem-gallery-page > [part=content]') ?? document.body;
    const category = node => node.closest('pre,code,[part=source],cem-source-editor') ? 'source/code' : node.closest('[slot=demo]') || fixture === 'cem-bundle' && content.contains(node) ? 'example' : 'documentation';
    const describe = node => ({ tag: node.localName, part: node.getAttribute('part'), class: node.className,
        text: (node.getAttribute('aria-label') || node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100),
        legend: node.closest('cem-demo-element')?.getAttribute('legend'), category: category(node) });
    const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; };
    const outside = elements.filter(node => { const r = node.getBoundingClientRect(); return r.width > 0 && (r.right > viewport + 1 || r.left < -1); });
    // Report the smallest overflowing owners, without counting their ancestors again.
    const outsideSet = new Set(outside);
    const edgeOwners = outside.filter(node => ![...node.children].some(child => outsideSet.has(child)));
    const scrollRegions = elements.filter(node => {
        const s = getComputedStyle(node); return /auto|scroll/.test(s.overflowX) && node.scrollWidth > node.clientWidth + 1;
    }).map(node => ({ ...describe(node), rect: rect(node), clientWidth: node.clientWidth, scrollWidth: node.scrollWidth }));
    // Recognize the explicit visually-hidden recipe, not arbitrary small or
    // clipped text. Keep it in separate evidence instead of calling it visible.
    const visuallyHiddenOwner = node => {
        for (let ancestor = node; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
            const s = getComputedStyle(ancestor), r = ancestor.getBoundingClientRect();
            if (s.position === 'absolute' && r.width <= 1 && r.height <= 1
                && s.overflowX === 'hidden' && s.overflowY === 'hidden'
                && s.clipPath === 'inset(50%)') return ancestor;
            if (ancestor.matches(':modal,:popover-open')) break;
        }
        return null;
    };
    const clipped = [], textEdges = [], visuallyHiddenText = [], scrollReachableText = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const text = walker.currentNode, owner = text.parentElement;
        if (!text.textContent.trim() || !owner || !visible(owner) || owner.closest('script,style,template')) continue;
        const hiddenOwner = visuallyHiddenOwner(owner);
        if (hiddenOwner) {
            visuallyHiddenText.push({ ...describe(owner), hiddenOwner: describe(hiddenOwner), rect: rect(hiddenOwner) });
            continue;
        }
        const range = document.createRange(); range.selectNodeContents(text);
        const boxes = [...range.getClientRects()].filter(r => r.width && r.height);
        const outsideViewport = rows => rows.some(r => r.right > viewport + 1 || r.left < -1);
        let visibleBoxes = boxes;
        for (let ancestor = owner; ancestor && ancestor !== document.body; ancestor = ancestor.parentElement) {
            const s = getComputedStyle(ancestor), r = ancestor.getBoundingClientRect();
            const x = /hidden|clip/.test(s.overflowX), y = /hidden|clip/.test(s.overflowY);
            if ((x || y) && visibleBoxes.some(b => x && (b.left < r.left - 1 || b.right > r.right + 1) || y && (b.top < r.top - 1 || b.bottom > r.bottom + 1))) {
                clipped.push({ ...describe(owner), text: text.textContent.trim().slice(0, 100), clipOwner: describe(ancestor), rect: rect(ancestor), overflow: [s.overflowX, s.overflowY] }); break;
            }
            // Native top-layer surfaces escape clipping by DOM ancestors. Their
            // own overflow still applies to descendants and must be measured.
            if (ancestor.matches(':modal,:popover-open')) break;
            // Content outside an intervening scrollport is reachable by scrolling,
            // not permanently clipped by a more distant gallery/container edge.
            const scrollX = /auto|scroll/.test(s.overflowX), scrollY = /auto|scroll/.test(s.overflowY);
            if (scrollX || scrollY) visibleBoxes = visibleBoxes.map(b => ({
                left: scrollX ? Math.max(b.left, r.left) : b.left,
                right: scrollX ? Math.min(b.right, r.right) : b.right,
                top: scrollY ? Math.max(b.top, r.top) : b.top,
                bottom: scrollY ? Math.min(b.bottom, r.bottom) : b.bottom,
            })).filter(b => b.right > b.left && b.bottom > b.top);

        }
        const description = { ...describe(owner), text: text.textContent.trim().slice(0, 100), rect: rect(owner) };
        if (outsideViewport(visibleBoxes)) textEdges.push(description);
        else if (outsideViewport(boxes)) scrollReachableText.push(description);
    }
    const categories = ['example', 'documentation', 'source/code'];
    const counts = rows => Object.fromEntries(categories.map(value => [value, rows.filter(row => row.category === value).length]));
    const sample = rows => categories.flatMap(value => rows.filter(row => row.category === value).slice(0, 60));
    const describedEdges = edgeOwners.map(node => ({ ...describe(node), rect: rect(node) }));
    const inputs = elements.filter(node => node.matches('input:not([type=hidden]),textarea,select,button,a[href],[contenteditable]'));
    const fonts = window.reflowProbeFonts ?? [];
    const fontMismatches = fonts.filter(({ node, font }) => !node.isConnected || Math.abs(parseFloat(getComputedStyle(node).fontSize) - font * 2) > .05).length;
    const probe = content.querySelector('p') ?? content;
    const ps = getComputedStyle(probe), fontSize = parseFloat(ps.fontSize);
    return { viewport, pageWidth: document.documentElement.scrollWidth,
        contentWidth: content.getBoundingClientRect().width, rootFontSize: getComputedStyle(document.documentElement).fontSize,
        media: { fine: matchMedia('(pointer: fine)').matches, coarse: matchMedia('(pointer: coarse)').matches },
        fontChecks: fonts.length, fontMismatches,
        spacingSample: { fontSize, lineHeight: parseFloat(ps.lineHeight), letterSpacing: parseFloat(ps.letterSpacing) || 0, wordSpacing: parseFloat(ps.wordSpacing) || 0, paragraphAfter: parseFloat(ps.marginBlockEnd) || 0 },
        visibleControls: inputs.length, edgeOwnerCount: edgeOwners.length, edgeOwnersByCategory: counts(describedEdges), edgeOwners: sample(describedEdges),
        textEdgeCount: textEdges.length, textEdgesByCategory: counts(textEdges), textEdges: sample(textEdges),
        scrollReachableTextCount: scrollReachableText.length, scrollReachableText: sample(scrollReachableText),
        visuallyHiddenTextCount: visuallyHiddenText.length, visuallyHiddenText: sample(visuallyHiddenText),
        clippedTextCount: clipped.length, clippedTextByCategory: counts(clipped), clippedText: sample(clipped), scrollRegions };
}
