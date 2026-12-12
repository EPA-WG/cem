// Only scrollable axes can reveal content. Clipped/oversized axes retain native
// behavior. Use the client box so borders and scrollbars are not visible space.
function scrollportDelta(control: HTMLElement, port: HTMLElement): [number, number] {
    const box = control.getBoundingClientRect(), bounds = port.getBoundingClientRect();
    const style = port.ownerDocument.defaultView!.getComputedStyle(port);
    const scaleX = port.offsetWidth ? bounds.width / port.offsetWidth : 1;
    const scaleY = port.offsetHeight ? bounds.height / port.offsetHeight : 1;
    if (scaleX <= 0 || scaleY <= 0) return [0, 0];
    const left = bounds.left + port.clientLeft * scaleX, top = bounds.top + port.clientTop * scaleY;
    const width = port.clientWidth * scaleX, height = port.clientHeight * scaleY;
    const delta = (start: number, end: number, min: number, size: number) => start < min ? start - min : Math.max(0, end - min - size);
    return [
        /^(auto|scroll|hidden)$/.test(style.overflowX) && port.scrollWidth > port.clientWidth && box.width <= width
            ? delta(box.left, box.right, left, width) / scaleX : 0,
        /^(auto|scroll|hidden)$/.test(style.overflowY) && port.scrollHeight > port.clientHeight && box.height <= height
            ? delta(box.top, box.bottom, top, height) / scaleY : 0,
    ];
}

/** Reveal an already-focused control without changing focus, selection or its inner scroll.
 * Ancestor handling is explicit; plaintext-editor callers retain viewport-only behavior. */
export function revealFocusedControl(control: HTMLElement, revealAncestors = false): void {
    const document = control.ownerDocument;
    if (!control.isConnected || document.activeElement !== control || control.matches(':disabled,[aria-disabled="true"]')) return;
    const viewport = document.defaultView?.visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? document.documentElement.clientWidth;
    const height = viewport?.height ?? document.documentElement.clientHeight;
    const rect = control.getBoundingClientRect();
    // Oversized controls keep native caret scrolling; invisible controls do nothing.
    if (rect.width <= 0 || rect.height <= 0 || rect.width > width || rect.height > height) return;
    const ports: HTMLElement[] = [];
    if (revealAncestors) {
        for (let node: HTMLElement | null = control; node; node = node.parentElement) {
            // Native top-layer boxes escape clipping by more distant DOM ancestors.
            if (node !== control && node !== document.scrollingElement) ports.push(node);
            if (node.matches(':modal,:popover-open,:fullscreen')) break;
        }
    }
    if (rect.left < left || rect.top < top || rect.right > left + width || rect.bottom > top + height
        || ports.some(port => scrollportDelta(control, port).some(delta => delta !== 0))) {
        control.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        // Large controls can span both edges of the scroll-padding inset, so
        // native 'nearest' may leave them outside the actual visual viewport.
        // Correct only the remaining viewport delta, without changing author CSS.
        if (!control.isConnected || document.activeElement !== control) return;
        // Scroll padding may also leave a fitting control clipped in an ancestor.
        // Correct inner ports first, then recompute outer and viewport deltas.
        for (const port of ports) {
            const [dx, dy] = scrollportDelta(control, port);
            if (dx || dy) port.scrollBy({ left: dx, top: dy, behavior: 'instant' });
        }
        const after = control.getBoundingClientRect();
        const dx = after.left < left ? after.left - left : Math.max(0, after.right - left - width);
        const dy = after.top < top ? after.top - top : Math.max(0, after.bottom - top - height);
        if (dx || dy) document.defaultView?.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    }
}
