import { checkpointNativeCapsule, sameCheckpointNativeValue } from './checkpoint-interactions.js';
import { isCemCredentialControl } from './form-control-capability.js';
import { readSelectionInput, equalStringSequence, selectionAttributes, type SelectionInput } from './native-selection-input.js';
import { renderedNativeAttributeBindings } from './projection.js';
import type { NativeCemValue } from './native-values.js';
import { registerNativeSelectionProvider } from './native-string-capture.js';
import { createCemSurfaceGeometryLease, type CemSurfaceGeometryLease } from './popup-controller.js';
import type {
    CemProducedElementBehavior,
    CemProducedElementBehaviorContext,
} from './cem-elements.js';
import {
    normalizeChoiceOptions,
    type NormalizedChoiceGroup as NormalizedGroup,
    type NormalizedChoiceOption as NormalizedOption,
} from './choice-options.js';

type SelectMode = 'dropdown' | 'single-listbox' | 'multiple-listbox';

interface RenderOption extends Pick<NormalizedOption, 'value' | 'label'> {
    disabled?: boolean;
    children?: NormalizedOption['children'];
    rich?: boolean;
    placeholder?: boolean;
    index: number;
    id?: string;
    selected?: boolean;
    active?: boolean;
}

interface RenderGroup {
    label: string;
    disabled: boolean;
    options: RenderOption[];
}

interface SelectState {
    context?: CemProducedElementBehaviorContext;
    groups: NormalizedGroup[];
    options: NormalizedOption[];
    selection: Set<string>;
    defaultValues: string[];
    activeIndex: number;
    rangeAnchor: number;
    expanded: boolean;
    previewSelection: string[];
    mode: SelectMode;
    radio: boolean; // Derived presentation; the checkpoint's single-selection mode stays unchanged.
    payloadSignature: string;
    authoredValue: string | null;
    authoredSelection?: NativeCemValue;
    preparedSelection?: { input?: SelectionInput; equal: boolean };
    pendingModel?: { model: SelectState; epoch: number };
    inputEpoch: number;
    renderedInputEpoch: number;
    skipSelectionScroll?: boolean;
    valueRequest: string | null;
    initialized: boolean;
    formDisabled: boolean;
    pendingValues?: string[];
    typeahead: string;
    typeaheadAt: number;
    refocus: boolean;
    popupId: string;
    listboxId: string;
    labelId: string;
    connected: boolean;
    connection?: object;
    releaseSelectionProvider?: () => void;
    geometry?: { panel: HTMLElement; lease: CemSurfaceGeometryLease };
    warnedPayloadSignature: string;
    onClick?: EventListener;
    onMouseDown?: EventListener;
    onKeyDown?: EventListener;
    onInput?: EventListener;
    onChange?: EventListener;
    onFocusOut?: EventListener;
    onDocumentPointerDown?: EventListener;
}

const SELECT_STATES = new WeakMap<HTMLElement, SelectState>();
let selectSequence = 0;

/** Retain the consumed native request separately from live selection and defaults.
 * The retained form adapter compares this receipt again before activation. */
export function cemChoiceSelectCheckpoint(instance: HTMLElement) {
    const state = SELECT_STATES.get(instance);
    if (!state?.connected || !state.initialized || state.preparedSelection || state.pendingModel
        || state.pendingValues || state.refocus || state.options.length > 1024) return undefined;
    const consumed = state.authoredSelection;
    let authoredSelection;
    if (consumed || instance.hasAttribute('selected-values')) {
        const bound = renderedNativeAttributeBindings(instance).find(binding => binding.name === 'selected-values')?.value;
        if (!consumed || !bound || !sameCheckpointNativeValue(bound, consumed)
            || state.mode !== 'multiple-listbox' || !instance.hasAttribute('multiple') || instance.hasAttribute('value')
            || state.valueRequest !== instance.getAttribute('value-request') || state.inputEpoch !== state.renderedInputEpoch
            || isCemCredentialControl(instance) || ['file', 'password'].includes(instance.getAttribute('type')?.toLowerCase() ?? '')) return undefined;
        authoredSelection = checkpointNativeCapsule(consumed);
        if (!authoredSelection) return undefined;
    }
    const active = instance.ownerDocument.activeElement;
    return { kind: 'choice-select' as const, selection: [...state.selection], defaultValues: [...state.defaultValues], activeIndex: state.activeIndex,
        rangeAnchor: state.rangeAnchor, expanded: state.expanded, previewSelection: [...state.previewSelection], mode: state.mode,
        authoredValue: state.authoredValue, valueRequest: state.valueRequest, formDisabled: state.formDisabled,
        ...(authoredSelection ? { authoredSelection } : {}),
        typeahead: state.typeahead, typeaheadAt: state.typeaheadAt,
        focusedPart: active === instance ? 'host' : active === instance.querySelector('[part~=control]') ? 'control' : null };
}

/** Local edits, including silent setters/reset, invalidate an older parent request. */
export function cemChoiceSelectInputRevision(instance: HTMLElement): number | undefined {
    return SELECT_STATES.get(instance)?.inputEpoch;
}

export const CEM_CHOICE_SELECT_CAPABILITY: CemProducedElementBehavior = {
    formAssociated: true,
    constructed(instance, context) {
        const state = stateFor(instance);
        state.context = context;
        installHostApi(instance, state);
    },
    connected(instance, context) {
        const state = stateFor(instance);
        state.context = context;
        if (state.connected) return;
        state.connected = true; state.connection = {};
        const connection = state.connection;
        state.releaseSelectionProvider = registerNativeSelectionProvider(instance, {
            form: () => state.context?.internals?.form ?? null,
            current: () => state.connected && state.connection === connection && state.initialized
                && state.mode === 'multiple-listbox' && instance.hasAttribute('multiple'),
            read: () => state.options.filter(option => state.selection.has(option.value)).map(option => option.value),
        });

        state.onClick = (event) => handleClick(instance, state, event);
        state.onMouseDown = (event) => {
            if (!(event instanceof MouseEvent) || event.button !== 0 ||
                state.mode !== 'dropdown' || !state.expanded || isDisabled(instance, state)) return;
            const option = event.target instanceof Element ? event.target.closest('[data-option-index]') : null;
            // Options use aria-activedescendant: focus stays on the combobox.
            // Native mousedown would otherwise blur it and close the popup before click.
            if (option && instance.contains(option)) event.preventDefault();
        };
        state.onKeyDown = (event) => handleKeyDown(instance, state, event as KeyboardEvent);
        const radioEvent = (event: Event) => {
            const target = event.target;
            if (!state.radio || !(target instanceof HTMLInputElement)
                || target.type !== 'radio' || target.name !== `${state.listboxId}-radio` || !instance.contains(target)) return;
            // Publish one host-owned input/change pair, with the select's value
            // and form state already committed; hide the internal native pair.
            event.stopImmediatePropagation();
            if (event.type !== 'change' || !target.checked || isDisabled(instance, state)) return;
            const owner = target.closest<HTMLElement>('[data-option-index]');
            const index = Number(owner?.dataset.optionIndex);
            const option = enabledOptionAt(state, index);
            if (!option || state.selection.has(option.value)) return;
            state.activeIndex = index;
            state.selection = new Set([option.value]);
            update(instance, state, true);
        };
        state.onInput = radioEvent;
        state.onChange = radioEvent;
        state.onFocusOut = () => {
            queueMicrotask(() => {
                if (state.expanded && !instance.contains(instance.ownerDocument.activeElement)) {
                    commitPreview(instance, state, true);
                }
            });
        };
        state.onDocumentPointerDown = (event) => {
            if (state.expanded && !instance.contains(event.target as Node | null)) {
                commitPreview(instance, state, true);
                // Pointerdown precedes the outside target's native focus change.
                // The closing render must not pull focus back into this select.
                state.refocus = false;
            }
        };
        instance.addEventListener('click', state.onClick);
        instance.addEventListener('mousedown', state.onMouseDown);
        instance.addEventListener('keydown', state.onKeyDown);
        instance.addEventListener('input', state.onInput, true);
        instance.addEventListener('change', state.onChange, true);
        instance.addEventListener('focusout', state.onFocusOut);
        instance.ownerDocument.addEventListener('pointerdown', state.onDocumentPointerDown, true);
    },
    prepareRender(instance, context) {
        const state = stateFor(instance);
        const native = renderedNativeAttributeBindings(instance).find(binding => binding.name === 'selected-values')?.value;
        if (!native && !instance.hasAttribute('selected-values') && !state.authoredSelection) {
            state.preparedSelection = undefined; return;
        }
        const read = context.readNativeStrings;
        if (!read) throw Error('Native selection input reader is unavailable');
        return (async () => {
            const input = await readSelectionInput(selectionAttributes(instance), native, read);
            const previous = input && state.authoredSelection ? await read(state.authoredSelection, 'selected-values') : undefined;
            state.preparedSelection = { input, equal: !!input && !!previous && equalStringSequence(input.values, previous) };
        })();
    },
    beforeRender(instance, context) {
        const state = stateFor(instance);
        state.context = context;
        const prepared = state.preparedSelection;
        if (prepared) {
            // A valid request is staged until the runtime commits its DOM frame.
            const model: SelectState = { ...state, selection: new Set(state.selection),
                preparedSelection: undefined, pendingModel: undefined, refocus: state.inputEpoch !== state.renderedInputEpoch && state.refocus };
            synchronizeModel(instance, model, prepared);
            model.authoredSelection = prepared.input?.value;
            state.pendingModel = { model, epoch: state.inputEpoch };
            state.preparedSelection = undefined;
            context.setSlices(renderSlices(instance, model), { render: false });
        } else {
            state.pendingModel = undefined;
            synchronizeModel(instance, state);
            context.setSlices(renderSlices(instance, state), { render: false });
            synchronizeForm(instance, state);
        }
    },
    rendered(instance) {
        const state = stateFor(instance);
        const pending = state.pendingModel;
        if (pending && pending.epoch === state.inputEpoch) {
            Object.assign(state, pending.model);
            if (!instance.contains(instance.ownerDocument.activeElement)) state.refocus = false;
        }
        state.pendingModel = undefined;
        state.renderedInputEpoch = state.inputEpoch;
        // The first render and conditional control replacement need a live
        // anchor from the committed DOM, not the preceding render's control.
        synchronizeForm(instance, state);
        const listbox = controlFor(instance);
        if (listbox?.matches('[part~="listbox"]')) {
            // Semantic row count only; declaration CSS owns dimensions and tokens.
            const rows = String(reflectedSize(instance));
            if (listbox.style.getPropertyValue('--_cem-choice-visible-rows') !== rows)
                listbox.style.setProperty('--_cem-choice-visible-rows', rows);
        }
        // Focus may have moved since the edit queued this render. A removed
        // control can leave focus on the document while its replacement mounts.
        if (state.refocus && hasExternalFocus(instance)) state.refocus = false;
        if (state.refocus) {
            state.refocus = false;
            const focus = () => state.radio
                ? controlFor(instance)?.querySelector<HTMLElement>('input[type="radio"]:checked:not(:disabled)')
                    ?? controlFor(instance)?.querySelector<HTMLElement>('input[type="radio"]:not(:disabled)')
                : controlFor(instance);
            const control = focus();
            if (control) control.focus({ preventScroll: true });
            else if (state.radio) {
                const active = instance.ownerDocument.activeElement, owner = controlFor(instance), context = state.context, connection = state.connection;
                // A declarative radio wrapper may still be rendering its native
                // input. Follow its owned item renders, not a guessed frame count.
                const items = [...(owner?.querySelectorAll<HTMLElement>('[data-option-index]') ?? [])];
                void Promise.all(items.map(item => context?.runtime.whenRenderSettled(item))).then(() => {
                    if (state.connected && state.radio && state.connection === connection && controlFor(instance) === owner
                        && instance.ownerDocument.activeElement === active) focus()?.focus({ preventScroll: true });
                }, () => undefined);
            }
        }
        synchronizePopupGeometry(instance, state);
        const skipScroll = state.skipSelectionScroll; state.skipSelectionScroll = false;
        if (!skipScroll && (state.expanded || state.mode !== 'dropdown')) {
            const activeId = activeOptionId(state);
            const option = activeId ? instance.querySelector<HTMLElement>(`#${cssEscape(activeId)}`) : null;
            const viewport = option?.closest<HTMLElement>('[role="listbox"]');
            if (option && viewport) {
                // Reveal the active row without scrolling ancestor containers
                // or the document when an offscreen select renders.
                const bounds = viewport.getBoundingClientRect();
                const row = option.getBoundingClientRect();
                const top = bounds.top + viewport.clientTop;
                const bottom = top + viewport.clientHeight;
                if (row.top < top) viewport.scrollTop += row.top - top;
                else if (row.bottom > bottom) viewport.scrollTop += row.bottom - bottom;
            }
        }
    },
    preserveRenderedAttribute(instance, current, _desired, attribute) {
        return current === stateFor(instance).geometry?.panel && ['style', 'data-placement'].includes(attribute.name);
    },
    disconnected(instance) {
        const state = stateFor(instance);
        if (!state.connected) return;
        state.connected = false; state.connection = undefined;
        state.releaseSelectionProvider?.(); state.releaseSelectionProvider = undefined;
        state.geometry?.lease.release(); state.geometry = undefined;
        if (state.onClick) instance.removeEventListener('click', state.onClick);
        if (state.onMouseDown) instance.removeEventListener('mousedown', state.onMouseDown);
        if (state.onKeyDown) instance.removeEventListener('keydown', state.onKeyDown);
        if (state.onInput) instance.removeEventListener('input', state.onInput, true);
        if (state.onChange) instance.removeEventListener('change', state.onChange, true);
        if (state.onFocusOut) instance.removeEventListener('focusout', state.onFocusOut);
        if (state.onDocumentPointerDown) {
            instance.ownerDocument.removeEventListener('pointerdown', state.onDocumentPointerDown, true);
        }
    },
    formDisabled(instance, disabled) {
        const state = stateFor(instance);
        state.formDisabled = disabled;
        state.context?.requestRender();
    },
    formReset(instance) {
        const state = stateFor(instance);
        state.selection = normalizedSelection(state, state.defaultValues, true);
        state.activeIndex = firstSelectedOrEnabledIndex(state);
        state.expanded = false;
        update(instance, state, false);
    },
    formStateRestore(instance, restored) {
        const state = stateFor(instance);
        const values =
            restored instanceof FormData
                ? restored.getAll(instance.getAttribute('name') ?? '').map(String)
                : restored === null || restored instanceof File
                  ? []
                  : [restored];
        state.selection = normalizedSelection(state, values, false);
        state.activeIndex = firstSelectedOrEnabledIndex(state);
        state.expanded = false;
        update(instance, state, false);
    },
};

/** Geometry is transient; selection, visibility and focus stay with this capability. */
function synchronizePopupGeometry(instance: HTMLElement, state: SelectState): void {
    const panel = state.connected && state.expanded && state.mode === 'dropdown' && !state.radio
        ? instance.querySelector<HTMLElement>('[part~="popup"]') : null;
    if (state.geometry?.panel !== panel) {
        state.geometry?.lease.release(); state.geometry = undefined;
        if (panel) {
            const lease = createCemSurfaceGeometryLease(instance, panel, () => {
                if (state.connected && instance.isConnected && state.geometry?.panel === panel)
                    synchronizePopupGeometry(instance, state);
            });
            state.geometry = { panel, lease };
        }
    }
    if (state.geometry && !state.geometry.lease.fit(controlFor(instance) ?? undefined, undefined, 'block-end start', true))
        state.geometry.lease.reset();
}

function stateFor(instance: HTMLElement): SelectState {
    let state = SELECT_STATES.get(instance);
    if (state) return state;
    selectSequence += 1;
    state = {
        groups: [],
        options: [],
        selection: new Set(),
        defaultValues: [],
        activeIndex: -1,
        rangeAnchor: -1,
        expanded: false,
        previewSelection: [],
        mode: 'dropdown',
        radio: false,
        payloadSignature: '',
        authoredValue: null,
        inputEpoch: 0,
        renderedInputEpoch: 0,
        valueRequest: null,
        initialized: false,
        formDisabled: false,
        typeahead: '',
        typeaheadAt: 0,
        refocus: false,
        popupId: `cem-select-${selectSequence}-popup`,
        listboxId: `cem-select-${selectSequence}-listbox`,
        labelId: `cem-select-${selectSequence}-label`,
        connected: false,
        warnedPayloadSignature: '',
    };
    SELECT_STATES.set(instance, state);
    return state;
}

function synchronizeModel(instance: HTMLElement, state: SelectState, prepared?: SelectState['preparedSelection']): void {
    const snapshot = state.context?.snapshot();
    if (!snapshot) return;
    const authoredValue = instance.getAttribute('value');
    const valueRequest = instance.getAttribute('value-request');
    const typed = prepared?.input;
    const freshTyped = !!typed && (!state.authoredSelection || !prepared?.equal);
    const valueRequested = Boolean(valueRequest && valueRequest !== state.valueRequest && (typed || authoredValue !== null));
    state.valueRequest = valueRequest;
    const signature = JSON.stringify(snapshot.payload.nodes);
    const payloadChanged = signature !== state.payloadSignature;

    if (payloadChanged) {
        const normalized = normalizeChoiceOptions(snapshot.payload.nodes, state.context?.payloadContract ?? null);
        state.groups = normalized.groups;
        state.options = normalized.options;
        state.defaultValues = state.options.filter((option) => option.defaultSelected).map((option) => option.value);
        state.payloadSignature = signature;
        if (normalized.issue && state.warnedPayloadSignature !== signature) {
            state.warnedPayloadSignature = signature;
            instance.ownerDocument.defaultView?.console.warn(`[cem-select] ${normalized.issue}`);
        }
    }

    const mode = selectMode(instance);
    const threshold = Number(instance.getAttribute('radio-threshold'));
    const radio = mode === 'dropdown' && Number.isSafeInteger(threshold) && threshold > 0
        && state.options.filter(option => !option.placeholder).length <= threshold;
    const modeChanged = mode !== state.mode || radio !== state.radio;
    if (modeChanged) {
        state.refocus = state.initialized && instance.contains(instance.ownerDocument.activeElement);
        state.expanded = false;
        state.previewSelection = [];
    }
    state.mode = mode;
    state.radio = radio;
    state.skipSelectionScroll = !!typed && !freshTyped && !valueRequested && !payloadChanged && !modeChanged
        && state.inputEpoch === state.renderedInputEpoch;
    const authoredValueChanged = authoredValue !== state.authoredValue;
    state.authoredValue = authoredValue;
    if (!state.initialized || payloadChanged || modeChanged || authoredValueChanged || valueRequested || freshTyped) {
        const requested = (typed && (freshTyped || valueRequested) ? typed.values
            : valueRequested && authoredValue !== null ? [authoredValue] : state.pendingValues)
            ?? (authoredValue !== null && (!state.initialized || authoredValueChanged)
                ? [authoredValue] : state.initialized ? [...state.selection] : state.defaultValues);
        state.pendingValues = undefined;
        if (valueRequested) { state.expanded = false; state.previewSelection = []; }
        const selection = normalizedSelection(state, requested, !state.initialized);
        const acknowledgement = !!typed && freshTyped && !valueRequested && state.initialized && !modeChanged
            && selection.size === state.selection.size && [...selection].every(value => state.selection.has(value));
        if (acknowledgement && state.inputEpoch === state.renderedInputEpoch) state.skipSelectionScroll = true;
        state.selection = selection;
        if (!acknowledgement) {
            state.activeIndex = firstSelectedOrEnabledIndex(state);
            state.rangeAnchor = state.activeIndex;
        }
        state.initialized = true;
    }

    if (isDisabled(instance, state)) state.expanded = false;
}

function selectMode(instance: HTMLElement): SelectMode {
    if (instance.hasAttribute('multiple')) return 'multiple-listbox';
    return reflectedSize(instance) > 1 ? 'single-listbox' : 'dropdown';
}

function reflectedSize(instance: HTMLElement): number {
    const parsed = Number.parseInt(instance.getAttribute('size') ?? '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : instance.hasAttribute('multiple') ? 4 : 1;
}

function normalizedSelection(state: SelectState, values: readonly string[], applyFallback: boolean): Set<string> {
    const enabled = new Set(state.options.filter((option) => !option.disabled).map((option) => option.value));
    const selected = new Set(values.filter((value) => enabled.has(value)));
    if (state.mode !== 'multiple-listbox' && selected.size > 1) {
        return new Set([selected.values().next().value as string]);
    }
    if (selected.size === 0 && applyFallback && state.mode !== 'multiple-listbox') {
        const first = state.options.find((option) => !option.disabled);
        if (first) selected.add(first.value);
    }
    return selected;
}

function renderSlices(instance: HTMLElement, state: SelectState): Record<string, unknown> {
    let index = 0;
    const groups: RenderGroup[] = state.groups.map((group) => ({
        label: group.label,
        disabled: group.disabled,
        options: group.options.map((option) => {
            const rendered: RenderOption = {
                value: option.value,
                label: option.label,
                // Plain choices render their label. Keep their original nodes
                // in the canonical payload, without duplicating a parsed tree
                // in every rendered slice and checkpoint data island.
                ...(option.rich ? { rich: true, children: option.children } : {}),
                ...(option.placeholder ? { placeholder: true } : {}),
                index,
                ...(state.radio ? {
                    ...(option.disabled ? { disabled: true } : {}),
                    ...(state.selection.has(option.value) ? { selected: true } : {}),
                } : { disabled: option.disabled, selected: state.selection.has(option.value),
                    id: `${state.listboxId}-option-${index}`, active: index === state.activeIndex }),
            };
            index += 1;
            return rendered;
        }).filter(option => !state.radio || !option.placeholder),
    }));
    const selected = state.options.find((option) => state.selection.has(option.value));
    return {
        groups,
        value: selected?.value ?? '',
        radio: state.radio,
        listboxId: state.listboxId,
        labelId: state.labelId,
        behaviorDisabled: state.formDisabled,
        ...(!state.radio ? {
            selectedValues: state.options.filter((option) => state.selection.has(option.value)).map((option) => option.value),
            displayLabel: selected?.label || instance.getAttribute('placeholder') || 'Choose',
            selectedChildren: selected?.rich ? selected.children : [],
            selectedRich: selected?.rich ?? false,
            activeOptionId: activeOptionId(state),
            expanded: state.expanded,
            mode: state.mode,
            popupId: state.popupId,
            visibleRows: reflectedSize(instance),
        } : {}),
    };
}

function activeOptionId(state: SelectState): string {
    return state.activeIndex >= 0 ? `${state.listboxId}-option-${state.activeIndex}` : '';
}

function handleClick(instance: HTMLElement, state: SelectState, event: Event): void {
    if (isDisabled(instance, state)) return;
    if (state.radio) return;
    const target = event.target instanceof Element ? event.target : null;
    const option = target?.closest<HTMLElement>('[data-option-index]');
    if (option && instance.contains(option)) {
        const index = Number.parseInt(option.dataset.optionIndex ?? '', 10);
        const selectedOption = enabledOptionAt(state, index);
        if (!selectedOption) return;
        const previousSelection = selectionSignature(state);
        state.activeIndex = index;
        if (state.mode === 'multiple-listbox') {
            toggleIndex(state, index, event instanceof MouseEvent && event.shiftKey);
            update(instance, state, selectionSignature(state) !== previousSelection);
        } else {
            state.selection = new Set([selectedOption.value]);
            state.expanded = false;
            update(instance, state, selectionSignature(state) !== previousSelection);
        }
        return;
    }
    if (target && controlFor(instance)?.contains(target) && state.mode === 'dropdown') {
        if (state.expanded) commitPreview(instance, state, true);
        else openDropdown(instance, state);
    }
}

function handleKeyDown(instance: HTMLElement, state: SelectState, event: KeyboardEvent): void {
    if (state.radio) return; // Native radio grouping owns arrows and Space.
    if (isDisabled(instance, state) || !controlFor(instance)?.contains(event.target as Node)) return;
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== ' ') {
        event.preventDefault();
        typeahead(instance, state, event.key);
        return;
    }

    if (state.mode === 'dropdown') {
        handleDropdownKey(instance, state, event);
        return;
    }
    handleListboxKey(instance, state, event);
}

function handleDropdownKey(instance: HTMLElement, state: SelectState, event: KeyboardEvent): void {
    if (event.key === 'Escape' && state.expanded) {
        event.preventDefault();
        state.selection = normalizedSelection(state, state.previewSelection, false);
        state.expanded = false;
        update(instance, state, false);
        return;
    }
    if (event.key === 'Tab' && state.expanded) {
        commitPreview(instance, state, true);
        return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (state.expanded) commitPreview(instance, state, true);
        else openDropdown(instance, state);
        return;
    }
    const movement = movementForKey(event.key);
    if (movement === null) return;
    event.preventDefault();
    if (!state.expanded) openDropdown(instance, state);
    moveActive(state, movement);
    update(instance, state, false);
}

function handleListboxKey(instance: HTMLElement, state: SelectState, event: KeyboardEvent): void {
    if (state.mode === 'multiple-listbox' && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        const previousSelection = selectionSignature(state);
        state.selection = new Set(state.options.filter((option) => !option.disabled).map((option) => option.value));
        update(instance, state, selectionSignature(state) !== previousSelection);
        return;
    }
    if (state.mode === 'multiple-listbox' && event.key === ' ') {
        event.preventDefault();
        const previousSelection = selectionSignature(state);
        toggleIndex(state, state.activeIndex, event.shiftKey);
        update(instance, state, selectionSignature(state) !== previousSelection);
        return;
    }
    const movement = movementForKey(event.key);
    if (movement === null) return;
    event.preventDefault();
    const previousSelection = selectionSignature(state);
    moveActive(state, movement);
    if (state.mode === 'multiple-listbox') {
        if (event.shiftKey) selectRange(state, state.activeIndex);
        update(instance, state, event.shiftKey && selectionSignature(state) !== previousSelection);
    } else {
        const activeOption = enabledOptionAt(state, state.activeIndex);
        if (!activeOption) return;
        state.selection = new Set([activeOption.value]);
        state.rangeAnchor = state.activeIndex;
        update(instance, state, selectionSignature(state) !== previousSelection);
    }
}

function movementForKey(key: string): number | 'first' | 'last' | null {
    if (key === 'ArrowDown') return 1;
    if (key === 'ArrowUp') return -1;
    if (key === 'PageDown') return 10;
    if (key === 'PageUp') return -10;
    if (key === 'Home') return 'first';
    if (key === 'End') return 'last';
    return null;
}

function moveActive(state: SelectState, movement: number | 'first' | 'last'): void {
    if (state.options.length === 0) return;
    const direction = movement === 'first' ? 1 : movement === 'last' ? -1 : Math.sign(movement);
    let index =
        movement === 'first'
            ? 0
            : movement === 'last'
              ? state.options.length - 1
              : Math.max(0, Math.min(state.options.length - 1, state.activeIndex + movement));
    while (index >= 0 && index < state.options.length && !isEnabledIndex(state, index)) index += direction;
    if (isEnabledIndex(state, index)) state.activeIndex = index;
}

function openDropdown(instance: HTMLElement, state: SelectState): void {
    state.previewSelection = [...state.selection];
    state.activeIndex = firstSelectedOrEnabledIndex(state);
    state.expanded = true;
    update(instance, state, false);
}

function commitPreview(instance: HTMLElement, state: SelectState, emit: boolean): void {
    const previousSelection = selectionSignature(state);
    const activeOption = enabledOptionAt(state, state.activeIndex);
    if (activeOption) state.selection = new Set([activeOption.value]);
    state.expanded = false;
    update(instance, state, emit && selectionSignature(state) !== previousSelection);
}

function toggleIndex(state: SelectState, index: number, range: boolean): void {
    const option = enabledOptionAt(state, index);
    if (!option) return;
    if (range) {
        selectRange(state, index);
        return;
    }
    const value = option.value;
    if (state.selection.has(value)) state.selection.delete(value);
    else state.selection.add(value);
    state.rangeAnchor = index;
}

function selectRange(state: SelectState, index: number): void {
    const anchor = isEnabledIndex(state, state.rangeAnchor) ? state.rangeAnchor : index;
    const [start, end] = anchor <= index ? [anchor, index] : [index, anchor];
    for (let current = start; current <= end; current += 1) {
        const option = enabledOptionAt(state, current);
        if (option) state.selection.add(option.value);
    }
}

function typeahead(instance: HTMLElement, state: SelectState, key: string): void {
    const now = Date.now();
    state.typeahead = now - state.typeaheadAt > 700 ? key : `${state.typeahead}${key}`;
    state.typeaheadAt = now;
    const query = state.typeahead.toLocaleLowerCase();
    const start = Math.max(0, state.activeIndex + 1);
    const ordered = [...state.options.slice(start), ...state.options.slice(0, start)];
    const match = ordered.find((option) => !option.disabled && option.label.toLocaleLowerCase().startsWith(query));
    if (!match) return;
    const previousSelection = selectionSignature(state);
    if (state.mode === 'dropdown') {
        if (!state.expanded) {
            state.previewSelection = [...state.selection];
            state.expanded = true;
        }
    } else if (state.mode === 'single-listbox') {
        state.selection = new Set([match.value]);
    }
    state.activeIndex = state.options.indexOf(match);
    update(
        instance,
        state,
        state.mode === 'single-listbox' && selectionSignature(state) !== previousSelection
    );
}

function firstSelectedOrEnabledIndex(state: SelectState): number {
    const selected = state.options.findIndex((option) => state.selection.has(option.value) && !option.disabled);
    return selected >= 0 ? selected : state.options.findIndex((option) => !option.disabled);
}

function isEnabledIndex(state: SelectState, index: number): boolean {
    return enabledOptionAt(state, index) !== null;
}

function selectionSignature(state: SelectState): string {
    return JSON.stringify(
        state.options.filter((option) => state.selection.has(option.value)).map((option) => option.value)
    );
}

function enabledOptionAt(state: SelectState, index: number): NormalizedOption | null {
    const option = index >= 0 && index < state.options.length ? state.options[index] : undefined;
    return option && !option.disabled ? option : null;
}

function update(instance: HTMLElement, state: SelectState, emit: boolean): void {
    state.inputEpoch++;
    state.pendingModel = undefined;
    state.skipSelectionScroll = false;
    state.refocus = !state.radio && instance.contains(instance.ownerDocument.activeElement);
    state.context?.setSlices(renderSlices(instance, state));
    synchronizeForm(instance, state);
    if (emit) {
        instance.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
        instance.dispatchEvent(new Event('change', { bubbles: true }));
    }
}

function synchronizeForm(instance: HTMLElement, state: SelectState): void {
    const internals = state.context?.internals;
    if (!internals) return;
    const disabled = isDisabled(instance, state);
    const name = instance.getAttribute('name') ?? '';
    const values = state.options.filter((option) => state.selection.has(option.value)).map((option) => option.value);
    if (disabled || !name) {
        internals.setFormValue(null);
    } else if (state.mode === 'multiple-listbox') {
        const data = new FormData();
        for (const value of values) data.append(name, value);
        internals.setFormValue(data, data);
    } else {
        const value = values[0] ?? '';
        internals.setFormValue(value, value);
    }

    const missing = instance.hasAttribute('required')
        && (values.length === 0 || (state.mode !== 'multiple-listbox' && values[0] === ''));
    if (disabled || !missing) {
        internals.setValidity({});
        return;
    }
    const anchor = validationAnchorFor(instance);
    internals.setValidity(
        { valueMissing: true },
        requiredValidationMessage(instance.ownerDocument, state.mode === 'multiple-listbox'),
        anchor ?? undefined
    );
}

function requiredValidationMessage(document: Document, multiple: boolean): string {
    const select = document.createElement('select');
    select.required = true;
    select.multiple = multiple;
    const option = document.createElement('option');
    option.value = '';
    option.selected = !multiple;
    select.append(option);
    return select.validationMessage || 'Please select an item in the list.';
}

function isDisabled(instance: HTMLElement, state: SelectState): boolean {
    return instance.hasAttribute('disabled') || state.formDisabled;
}

function hasExternalFocus(instance: HTMLElement): boolean {
    const doc = instance.ownerDocument;
    const active = doc.activeElement;
    return !!active?.isConnected && active !== doc.body && active !== doc.documentElement && !instance.contains(active);
}

function controlFor(instance: HTMLElement): HTMLElement | null {
    return instance.querySelector<HTMLElement>(':scope > [part~="control"], :scope > [part~="root"] > [part~="control"]');
}

function validationAnchorFor(instance: HTMLElement): HTMLElement | undefined {
    const control = controlFor(instance);
    if (!control) return undefined;
    // Preserve authored focus surfaces (including tabindex=-1); a wrapper
    // such as fieldset delegates native validation to its first usable child.
    return [control, ...control.querySelectorAll<HTMLElement>('*')].find(element => {
        if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml'
            || !(element.tabIndex >= 0 || element.hasAttribute('tabindex') || element.isContentEditable)
            || element.matches(':disabled') || element.closest('[hidden],[inert]')
            || !element.isConnected || element.getClientRects().length === 0) return false;
        const visibility = element.ownerDocument.defaultView?.getComputedStyle(element).visibility;
        return visibility !== 'hidden' && visibility !== 'collapse';
    });
}

function installHostApi(instance: HTMLElement, state: SelectState): void {
    const reflectBoolean = (name: string) => ({
        configurable: true,
        enumerable: true,
        get: () => instance.hasAttribute(name),
        set: (value: boolean) => instance.toggleAttribute(name, Boolean(value)),
    });
    const reflectString = (name: string) => ({
        configurable: true,
        enumerable: true,
        get: () => instance.getAttribute(name) ?? '',
        set: (value: unknown) => instance.setAttribute(name, String(value)),
    });

    Object.defineProperties(instance, {
        value: {
            configurable: true,
            enumerable: true,
            get: () => state.options.find((option) => state.selection.has(option.value))?.value ?? '',
            set: (value: unknown) => setSelectedValues(instance, state, [String(value)], false),
        },
        selectedValues: {
            configurable: true,
            enumerable: true,
            get: () => state.options.filter((option) => state.selection.has(option.value)).map((option) => option.value),
            set: (values: unknown) =>
                setSelectedValues(instance, state, Array.isArray(values) ? values.map(String) : [String(values)], false),
        },
        selectedIndex: {
            configurable: true,
            enumerable: true,
            get: () => state.options.findIndex((option) => state.selection.has(option.value)),
            set: (value: unknown) => {
                const index = Number(value);
                const option = Number.isInteger(index) && index >= 0 ? state.options[index] : undefined;
                setSelectedValues(instance, state, option ? [option.value] : [], false);
            },
        },
        type: {
            configurable: true,
            enumerable: true,
            get: () => (instance.hasAttribute('multiple') ? 'select-multiple' : 'select-one'),
        },
        form: { configurable: true, enumerable: true, get: () => state.context?.internals?.form ?? null },
        validity: { configurable: true, enumerable: true, get: () => state.context?.internals?.validity },
        validationMessage: {
            configurable: true,
            enumerable: true,
            get: () => state.context?.internals?.validationMessage ?? '',
        },
        willValidate: {
            configurable: true,
            enumerable: true,
            get: () => state.context?.internals?.willValidate ?? false,
        },
        labels: { configurable: true, enumerable: true, get: () => labelsFor(instance) },
        disabled: reflectBoolean('disabled'),
        multiple: reflectBoolean('multiple'),
        required: reflectBoolean('required'),
        name: reflectString('name'),
        autocomplete: reflectString('autocomplete'),
        size: {
            configurable: true,
            enumerable: true,
            get: () => reflectedSize(instance),
            set: (value: unknown) => instance.setAttribute('size', String(Math.max(0, Number(value) || 0))),
        },
        setSelectedValues: {
            configurable: true,
            value: (values: readonly unknown[]) => setSelectedValues(instance, state, values.map(String), false),
        },
        checkValidity: {
            configurable: true,
            value: () => state.context?.internals?.checkValidity() ?? true,
        },
        reportValidity: {
            configurable: true,
            value: () => { synchronizeForm(instance, state); return state.context?.internals?.reportValidity() ?? true; },
        },
    });
}

function setSelectedValues(instance: HTMLElement, state: SelectState, values: string[], emit: boolean): void {
    if (!state.initialized) {
        state.pendingValues = values;
        return;
    }
    state.selection = normalizedSelection(state, values, false);
    state.activeIndex = firstSelectedOrEnabledIndex(state);
    state.expanded = false;
    update(instance, state, emit);
}

function labelsFor(instance: HTMLElement): HTMLLabelElement[] {
    const labels: HTMLLabelElement[] = [];
    const parent = instance.closest('label');
    if (parent instanceof HTMLLabelElement) labels.push(parent);
    if (instance.id) {
        for (const label of instance.ownerDocument.querySelectorAll<HTMLLabelElement>('label[for]')) {
            if (label.htmlFor === instance.id && !labels.includes(label)) labels.push(label);
        }
    }
    return labels;
}

function cssEscape(value: string): string {
    return globalThis.CSS?.escape ? globalThis.CSS.escape(value) : value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}
