/** Reveal a control inside its own horizontal scrollport without scrolling ancestors. */
export function revealCemInlineControl(control: HTMLElement, list: HTMLElement | null): void {
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const bounds = list.getBoundingClientRect();
    const button = control.getBoundingClientRect();
    const style = getComputedStyle(list);
    const left = bounds.left + list.clientLeft + (parseFloat(style.scrollPaddingLeft) || 0);
    const right = bounds.left + list.clientLeft + list.clientWidth - (parseFloat(style.scrollPaddingRight) || 0);
    const delta = style.direction === 'rtl'
        ? (button.right > right ? button.right - right : Math.min(0, button.left - left))
        : (button.left < left ? button.left - left : Math.max(0, button.right - right));
    if (Math.abs(delta) >= 1) list.scrollBy({ left: delta, behavior: 'instant' });
}
