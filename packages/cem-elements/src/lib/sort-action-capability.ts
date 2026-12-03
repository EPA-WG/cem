import { applicationResources } from './application-resources.js';
import { isDomInstance } from './dom-realm.js';
import type { CemProducedElementBehavior } from './cem-elements.js';

export type CemSortDirection = 'none' | 'ascending' | 'descending';

export interface CemSortDetail {
    direction: CemSortDirection;
    name: string;
    previousDirection: CemSortDirection;
}

interface SortHeaderState {
    connected: boolean;
    onClick?: EventListener;
}

const SORT_HEADER_STATES = new WeakMap<HTMLElement, SortHeaderState>();

export const CEM_SORT_ACTION_CAPABILITY: CemProducedElementBehavior = {
    connected(instance) {
        const state = stateFor(instance);
        if (state.connected) return;
        state.connected = true;
        state.onClick = (event) => handleClick(instance, event);
        instance.addEventListener('click', state.onClick);
    },
    beforeRender(instance, context) {
        const direction = normalizedDirection(instance.getAttribute('direction'));
        const label = instance.getAttribute('label')?.trim() || 'Column';
        context.setSlices(
            {
                actionLabel: `Sort by ${label}`,
                direction,
                indicator: indicatorFor(direction),
            },
            { render: false },
        );
    },
    disconnected(instance) {
        const state = stateFor(instance);
        if (!state.connected) return;
        state.connected = false;
        if (state.onClick) instance.removeEventListener('click', state.onClick);
    },
};

function stateFor(instance: HTMLElement): SortHeaderState {
    let state = SORT_HEADER_STATES.get(instance);
    if (state) return state;
    state = { connected: false };
    SORT_HEADER_STATES.set(instance, state);
    return state;
}

function normalizedDirection(authored: string | null): CemSortDirection {
    return authored === 'ascending' || authored === 'descending' ? authored : 'none';
}

function nextDirection(direction: CemSortDirection): CemSortDirection {
    if (direction === 'none') return 'ascending';
    if (direction === 'ascending') return 'descending';
    return 'none';
}

function indicatorFor(direction: CemSortDirection): string {
    if (direction === 'ascending') return '▲';
    if (direction === 'descending') return '▼';
    return '◇';
}

function handleClick(instance: HTMLElement, event: Event): void {
    if (event.defaultPrevented) return;
    const target = isDomInstance(event.target, 'Element') ? event.target : null;
    const button = target?.closest<HTMLButtonElement>('button[part~=button]') ?? null;
    if (!button || button.disabled || instance.hasAttribute('disabled') || !isDirectButton(instance, button)) return;

    const previousDirection = normalizedDirection(instance.getAttribute('direction'));
    const direction = nextDirection(previousDirection);
    if (direction !== 'none') clearTablePeers(instance);
    if (direction === 'none') instance.removeAttribute('direction');
    else instance.setAttribute('direction', direction);

    const detail: CemSortDetail = {
        direction,
        name: instance.getAttribute('name') ?? '',
        previousDirection,
    };
    dispatchSort(instance, detail);
}

const nativeSortListeners = new WeakMap<HTMLElement, AbortController>();

/** A controlled native table publishes requests only after its view is ready. */
export const CEM_NATIVE_SORT_ACTION_CAPABILITY: CemProducedElementBehavior = {
    rendered(instance) {
        if (nativeSortListeners.has(instance)) return;
        const abort = new AbortController();
        nativeSortListeners.set(instance, abort);
        instance.addEventListener('click', event => {
            if (event.defaultPrevented || !isDomInstance(event.target, 'Element')) return;
            const button = event.target.closest('button[data-cem-sort-key]');
            if (isDomInstance(button, 'HTMLButtonElement')) dispatchNativeSort(instance, button);
        }, { signal: abort.signal });
    },
    disconnected(instance) {
        nativeSortListeners.get(instance)?.abort();
        nativeSortListeners.delete(instance);
    },
};

const NATIVE_SORT_BUTTON = ':scope > thead > tr > th > button[data-cem-sort-key]';
function dispatchNativeSort(instance: HTMLElement, button: HTMLButtonElement): void {
    if (button.type !== 'button' || button.matches(':disabled')) return;
    const table = button.closest('table');
    const name = button.getAttribute('data-cem-sort-key');
    if (!table || !name?.trim() || !ownsTable(instance, table)) return;
    const candidates = [...table.querySelectorAll(NATIVE_SORT_BUTTON)]
        .filter(candidate => candidate.getAttribute('data-cem-sort-key') === name);
    if (candidates.length !== 1 || candidates[0] !== button) return;

    try { if (applicationResources(instance)?.executionEpoch().current() === false) return; }
    catch { return; }
    const previousDirection = normalizedDirection(button.parentElement?.getAttribute('aria-sort') ?? null);
    dispatchSort(button, { name, previousDirection, direction: nextDirection(previousDirection) });
}

function ownsTable(instance: HTMLElement, table: HTMLTableElement): boolean {
    for (let node: HTMLElement | null = table; node; node = node.parentElement) {
        if (node === instance) return true;
        if (node.querySelector(':scope > template[data-cem-island="instance"]')) return false;
    }
    return false;
}

function dispatchSort(target: HTMLElement, detail: CemSortDetail): void {
    target.dispatchEvent(new CustomEvent<CemSortDetail>('cem-sort', {
        bubbles: true,
        composed: true,
        detail,
    }));
}

function isDirectButton(instance: HTMLElement, button: HTMLButtonElement): boolean {
    const owner = button.parentElement;
    return owner?.matches('[part~=root][role=columnheader]') === true && owner.parentElement === instance;
}

function clearTablePeers(instance: HTMLElement): void {
    const table = instance.closest('table, [role=table], [role=grid]');
    if (!table) return;
    for (const owner of table.querySelectorAll<HTMLElement>('[role=columnheader][part~=root]')) {
        const peer = owner.parentElement;
        if (peer && peer !== instance && SORT_HEADER_STATES.has(peer)
            && peer.closest('table, [role=table], [role=grid]') === table) peer.removeAttribute('direction');
    }
}
