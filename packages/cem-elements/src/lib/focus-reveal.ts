/** Reveal an already-focused control without changing focus, selection or its inner scroll. */
export function revealFocusedControl(control: HTMLElement): void {
    const document = control.ownerDocument;
    if (!control.isConnected || document.activeElement !== control || control.matches(':disabled,[aria-disabled="true"]')) return;
    const viewport = document.defaultView?.visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? document.documentElement.clientWidth;
    const height = viewport?.height ?? document.documentElement.clientHeight;
    const rect = control.getBoundingClientRect();
    // Oversized controls keep native caret scrolling; invisible controls do nothing.
    if (rect.width <= 0 || rect.height <= 0 || rect.width > width || rect.height > height) return;
    if (rect.left < left || rect.top < top || rect.right > left + width || rect.bottom > top + height) {
        control.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        // Large controls can span both edges of the scroll-padding inset, so
        // native 'nearest' may leave them outside the actual visual viewport.
        // Correct only the remaining viewport delta, without changing author CSS.
        if (!control.isConnected || document.activeElement !== control) return;
        const after = control.getBoundingClientRect();
        const dx = after.left < left ? after.left - left : Math.max(0, after.right - left - width);
        const dy = after.top < top ? after.top - top : Math.max(0, after.bottom - top - height);
        if (dx || dy) document.defaultView?.scrollBy({ left: dx, top: dy, behavior: 'instant' });
    }
}
