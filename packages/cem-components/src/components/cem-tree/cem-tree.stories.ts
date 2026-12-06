import { expect } from 'storybook/test';
import preview, { loadCemDeclaration, nextRenderFrame, whenCemRendered, createCemStoryRuntime, cemComponentDeclarationSource, mountCemView, cemWorkflowDeclarationSource } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-tree.xhtml?raw';
const meta = preview.meta({ component: 'cem-tree', title: 'CEM Components/cem-tree', loaders: [async () => { await loadCemDeclaration('cem-tree', declarationSource); return {}; }] });

export const SeparateDisclosure = meta.story({
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted pointer and native Enter activation.' } } },
    render: () => '<cem-tree label="Project navigation" selection="single" separate-toggle selected-values="source" expanded-values="project folder"><cem-tree-item value="project" label="My project" icon="◇" kind="project"><cem-tree-item value="folder" label="Content" icon="▱" kind="folder"><cem-tree-item value="source" label="Article" icon="▤" kind="resource"></cem-tree-item></cem-tree-item></cem-tree-item></cem-tree>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-tree'); await whenCemRendered(host);
        const node = (value: string) => requiredElement<HTMLButtonElement>(host, `[data-tree-value="${value}"]`);
        const source = node('source'), project = node('project');
        const events: unknown[] = [];
        host.addEventListener('cem-tree-activate', event => events.push(['activate', (event as CustomEvent).detail]));
        host.addEventListener('cem-tree-toggle', event => events.push(['toggle', (event as CustomEvent).detail]));
        const marker = requiredElement<HTMLElement>(project, '[part=marker]');
        const icon = requiredElement<HTMLElement>(project, '[part=icon]');
        expect(marker.parentElement).toBe(icon.parentElement);
        expect(marker.parentElement?.getAttribute('part')).toBe('leading');
        expect(Math.abs(marker.getBoundingClientRect().right - icon.getBoundingClientRect().left)).toBeLessThan(0.1);
        expect(project.dataset.kind).toBe('project');
        expect(project.querySelector('[part=icon]')?.textContent).toBe('◇');
        await userEvent.click(requiredElement<HTMLElement>(project, '[part=marker]')); await whenCemRendered(host);
        expect(events).toEqual([['toggle', { value: 'project', expanded: false }]]);
        expect(host.getAttribute('selected-values')).toBe('source');
        expect(source.getAttribute('aria-selected')).toBe('true');
        expect(host.querySelector('[data-tree-value=source]')).toBe(source);
        expect(project.getAttribute('aria-expanded')).toBe('false');
        await userEvent.click(requiredElement<HTMLElement>(project, '[part=label]')); await whenCemRendered(host);
        expect(events.at(-1)).toEqual(['activate', { value: 'project' }]);
        expect(project.getAttribute('aria-expanded')).toBe('false');
        project.focus(); await userEvent.keyboard('{ArrowRight}'); await whenCemRendered(host);
        expect(project.getAttribute('aria-expanded')).toBe('true');
        expect(host.querySelector('[data-tree-value=source]')).toBe(source);
        expect(source.getAttribute('aria-selected')).toBe('true');
        await userEvent.keyboard('{Enter}'); await whenCemRendered(host);
        expect(events.at(-1)).toEqual(['activate', { value: 'project' }]);
        expect(project.getAttribute('aria-expanded')).toBe('true');
        expect(host.querySelector('button button')).toBeNull();
    },
});

export const SuperCompactLines = meta.story({
    render: () => '<cem-tree data-cem-density="super-compact" separate-toggle expanded-values="first" label="Paragraph-like rows"><cem-tree-item value="first" label="First resource" icon="▤" kind="resource"><cem-tree-item value="child" label="Nested resource" icon="▤" kind="resource"></cem-tree-item></cem-tree-item><cem-tree-item value="second" label="Second resource" icon="▤" kind="resource"></cem-tree-item><cem-tree-item value="third" label="Third resource" icon="▤" kind="resource"></cem-tree-item></cem-tree>',
    play: async ({ canvasElement }) => {
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-tree'); await whenCemRendered(host);
        const rows = [...host.querySelectorAll<HTMLButtonElement>('[role=treeitem]')];
        const style = getComputedStyle(rows[0]);
        const root = requiredElement<HTMLElement>(host, '[part=root]');
        const child = requiredElement<HTMLElement>(host, '[data-tree-value=child]');
        const horizontalGeometry = (inset: number, gap: number, indent: number) => {
            const parentLabel = requiredElement(rows[0], '[part=label]').getBoundingClientRect();
            const childLabel = requiredElement(child, '[part=label]').getBoundingClientRect();
            expect(Math.abs(rows[0].getBoundingClientRect().left - root.getBoundingClientRect().left - inset)).toBeLessThan(0.1);
            expect(Math.abs(Number.parseFloat(getComputedStyle(rows[0]).columnGap) - gap)).toBeLessThan(0.1);
            expect(Math.abs(childLabel.left - parentLabel.left - indent)).toBeLessThan(0.1);
        };
        const font = Number.parseFloat(style.fontSize);
        horizontalGeometry(font * 0.25, font * 0.25, font * 1.4);
        const line = Number.parseFloat(style.lineHeight);
        expect(style.getPropertyValue('--cem-coupling-zone-min').trim()).toBe('0px');
        expect(style.getPropertyValue('--cem-control-height').trim()).toBe('0px');
        expect(style.getPropertyValue('--cem-control-padding-y').trim()).toBe('0px');
        expect(style.getPropertyValue('--cem-data-row-height').trim()).toBe('1lh');
        expect(style.paddingBlockStart).toBe('0px');
        expect(style.paddingInlineStart).toBe('0px');
        expect(style.borderTopWidth).toBe('0px');
        expect(Math.abs(rows[0].getBoundingClientRect().height - line)).toBeLessThan(0.1);
        expect(Math.abs(rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().bottom)).toBeLessThan(0.1);
        expect(getComputedStyle(requiredElement(rows[0], '[part=icon]')).fontSize).toBe(style.fontSize);
        const first = rows[0];
        host.style.setProperty('--cem-typography-ui-font-size', '20px'); await nextRenderFrame();
        expect(host.querySelector('[role=treeitem]')).toBe(first);
        expect(Number.parseFloat(getComputedStyle(first).fontSize)).toBe(20);
        horizontalGeometry(5, 5, 28);
        host.style.setProperty('--cem-data-tree-padding-inline', '9px');
        host.style.setProperty('--cem-data-tree-column-gap', '11px');
        host.style.setProperty('--cem-data-tree-indent', '37px');
        await nextRenderFrame();
        horizontalGeometry(9, 11, 37);
        expect(first.getBoundingClientRect().height).toBeGreaterThanOrEqual(Number.parseFloat(getComputedStyle(first).lineHeight));
        host.style.setProperty('--cem-coupling-zone-min', '48px'); await nextRenderFrame();
        const marker = requiredElement<HTMLElement>(first, '[part=marker]');
        const markerRect = marker.getBoundingClientRect(), labelRect = requiredElement(first, '[part=label]').getBoundingClientRect();
        expect(markerRect.width).toBeGreaterThanOrEqual(48);
        expect(markerRect.height).toBeGreaterThanOrEqual(48);
        expect(getComputedStyle(marker).fontSize).toBe(getComputedStyle(first).fontSize);
        expect(labelRect.left).toBeGreaterThanOrEqual(markerRect.right);
        expect(getComputedStyle(requiredElement(first, '[part=icon]')).fontSize).toBe(getComputedStyle(first).fontSize);
    },
});

export const InheritedOrdinaryGeometry = meta.story({
    render: () => '<cem-tree label="Inherited geometry" expanded-values="parent"><cem-tree-item value="parent" label="Parent"><cem-tree-item value="child" label="Child" kind="configuration"></cem-tree-item></cem-tree-item></cem-tree>',
    play: async ({ canvasElement }) => {
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-tree'); await whenCemRendered(host);
        host.style.cssText = '--cem-gap-related:17px;--cem-control-padding-x:19px;--cem-control-padding-y:7px;--cem-coupling-zone-min:61px;--cem-icon-button-icon-size:23px';
        const row = requiredElement(host, '[role=treeitem]');
        expect(getComputedStyle(requiredElement(host, '[part=root]')).rowGap).toBe('17px');
        // Canonical normal/dense tree rows use half the inherited control
        // padding; the public factor can restore full padding (as sparse does).
        expect(getComputedStyle(row).paddingInlineStart).toBe('9.5px');
        expect(getComputedStyle(row).paddingBlockStart).toBe('3.5px');
        host.style.setProperty('--cem-data-tree-padding-factor', '1');
        expect(getComputedStyle(row).paddingInlineStart).toBe('19px');
        expect(getComputedStyle(row).paddingBlockStart).toBe('7px');
        expect(getComputedStyle(row).minBlockSize).toBe('61px');
        expect(getComputedStyle(requiredElement(host, '[role=group]')).marginInlineStart).toBe('19px');
        expect(getComputedStyle(requiredElement(row, '[part=marker]')).inlineSize).toBe('23px');
        const probe = document.createElement('span'); probe.style.color = 'var(--cem-resource-file-color)'; canvasElement.append(probe);
        expect(getComputedStyle(requiredElement(host, '[data-tree-value=child] [part=label]')).color).toBe(getComputedStyle(probe).color); probe.remove();
    },
});
interface TestCemTree extends HTMLElement {
    expandedValues: string[];
    selectedValues: string[];
}

interface TreeParts {
    host: TestCemTree;
    owner: HTMLElement;
    nodes: HTMLButtonElement[];
    groups: HTMLElement[];
}

async function projectNavigationContract(canvasElement: HTMLElement, fallback: boolean) {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    const { runtime, scope, declare } = createCemStoryRuntime(canvasElement, fallback);
    const sources: HTMLElement[] = [];
    const suffix = crypto.randomUUID();
    // Test-local identities load the production declarations without borrowing another runtime.
    const names = ['cem-action', 'cem-list', 'cem-tree', 'cem-tabs', 'cem-textarea', 'cem-dialog', 'cem-stack', 'cem-alert', 'cem-surface'];
    const rename = (source: string) => names.reduce((text, name) => text.replaceAll(`{${name} `, `{${name}-${suffix} `).replaceAll(`{${name} |`, `{${name}-${suffix} |`), source);
    for (const name of names) sources.push(await declare(rename(await cemComponentDeclarationSource(name)), `${name}-${suffix}`));
    const tag = `project-navigation-${suffix}`;
    sources.push(await declare(rename(await cemWorkflowDeclarationSource('project-navigation')), tag));
    const records: Record<string, string> = { alpha: 'Alpha saved', beta: 'Beta saved' };
    let state = { selected: 'alpha', draft: records.alpha, saved: records.alpha, dirty: false, pending: '', saving: false, failed: false, status: 'ready' };
    let finishSave: ((success: boolean) => void) | undefined;
    const commit = (selected: string) => { state = { ...state, selected, draft: records[selected], saved: records[selected], dirty: false, pending: '', saving: false, failed: false }; publish(); };
    const navigate = (value: string | null) => {
        if (!value || !(value in records) || state.pending || value === state.selected) return;
        if (state.dirty) { state = { ...state, pending: value }; publish(); } else commit(value);
    };
    const cancel = () => { if (state.saving) return; state = { ...state, pending: '', failed: false }; publish(); };
    const view = mountCemView(runtime, { root: canvasElement.querySelector('section') as HTMLElement, tag, state,
        commands: {
            navigate: ({ value }) => navigate(value), 'open-alpha': () => navigate('alpha'), 'open-beta': () => navigate('beta'),
            edit: ({ value }) => { if (value === null) return; state = { ...state, draft: value, dirty: value !== state.saved }; publish(); },
            cancel,
            discard: () => { if (!state.saving && state.pending) commit(state.pending); },
            save: () => {
                if (state.saving || !state.pending) return;
                state = { ...state, saving: true, failed: false }; publish();
                return new Promise<void>(resolve => { finishSave = success => {
                    if (success) { records[state.selected] = state.draft; commit(state.pending); }
                    else { state = { ...state, saving: false, failed: true }; publish(); }
                    resolve();
                }; });
            },
        },
    });
    function publish() { view.update(state); }
    const element = <T extends HTMLElement = HTMLElement>(selector: string) => requiredElement<T>(view.element, selector);
    const treeNode = (value: string) => element<HTMLButtonElement>(`[data-tree-value="${value}"]`);
    const action = (name: string) => element<HTMLButtonElement>(`[host-command="${name}"] > button`);
    const settled = () => view.whenSettled();
    const click = async (target: HTMLElement) => { await userEvent.click(target); await settled(); };
    try {
        await settled();
        const beta = treeNode('beta');
        await click(treeNode('project')); expect(state.selected).toBe('alpha');
        await click(treeNode('project'));
        treeNode('alpha').focus(); await userEvent.keyboard('{ArrowDown}'); await settled();
        expect(document.activeElement).toBe(beta); expect(state.selected).toBe('alpha');
        await userEvent.keyboard('{Enter}'); await settled(); expect(state.selected).toBe('beta');
        expect({ retained: treeNode('beta') === beta, connected: beta.isConnected,
            hostSelected: element(`[host-command=navigate]`).getAttribute('selected-values'),
            selected: treeNode('beta').getAttribute('aria-selected') }).toEqual({ retained: true, connected: true, hostSelected: 'beta', selected: 'true' });
        await click(action('open-alpha')); expect(state.selected).toBe('alpha');
        const editor = element<HTMLTextAreaElement>('textarea');
        await userEvent.fill(editor, 'Unsaved source'); await settled();
        editor.setSelectionRange(2, 7);
        const caret = [editor.selectionStart, editor.selectionEnd];
        const tabs = [...view.element.querySelectorAll<HTMLButtonElement>('[role=tab]')];
        await click(tabs[1]); await click(tabs[0]);
        expect(element('textarea')).toBe(editor); expect(editor.value).toBe('Unsaved source');
        expect([editor.selectionStart, editor.selectionEnd]).toEqual(caret);
        await click(beta);
        let dialog = element<HTMLDialogElement>('dialog');
        await waitFor(() => dialog.matches(':modal'), 'prepared decision'); expect(dialog).toHaveAccessibleName('Save changes before opening another resource?');
        expect(state.selected).toBe('alpha'); expect(beta.getAttribute('aria-selected')).toBe('false');
        await click(action('cancel'));
        expect(state.pending).toBe(''); expect(dialog.isConnected).toBe(false);
        expect(state.selected).toBe('alpha'); expect(editor.value).toBe('Unsaved source');
        await waitFor(() => document.activeElement === beta, 'cancel focus return');
        await click(beta); dialog = element<HTMLDialogElement>('dialog');
        await waitFor(() => dialog.matches(':modal'), 'prepared decision');
        await userEvent.keyboard('{Escape}'); await settled();
        expect(state.pending).toBe(''); expect(document.activeElement).toBe(beta);
        await click(beta); dialog = element<HTMLDialogElement>('dialog');
        await waitFor(() => dialog.matches(':modal'), 'prepared decision');
        await click(action('save')); expect(dialog.open).toBe(true); expect(state.saving).toBe(true);
        await userEvent.keyboard('{Escape}'); await settled(); expect(dialog.open).toBe(true);
        finishSave?.(false); await settled();
        expect(dialog.open).toBe(true); expect(state.selected).toBe('alpha'); expect(editor.value).toBe('Unsaved source');
        expect(view.element.textContent).toContain('Save failed. Your draft is retained.');
        await click(action('save')); finishSave?.(true); await settled();
        expect(state.selected).toBe('beta'); expect(records.alpha).toBe('Unsaved source');
        await waitFor(() => document.activeElement === beta, 'save focus return'); expect(element('textarea')).toBe(editor);
        await userEvent.fill(editor, 'Discard this'); await settled();
        const launcher = action('open-alpha'); await click(launcher); await click(action('discard'));
        expect(state.selected).toBe('alpha'); expect(records.beta).toBe('Beta saved');
        await waitFor(() => document.activeElement === launcher, 'discard focus return');
        for (const status of ['loading', 'empty', 'failed']) {
            state = { ...state, status }; publish(); await settled();
            expect(view.element.querySelector('[role=tree]')).toBeNull();
            expect(view.element.textContent).toContain(status === 'loading' ? 'Loading resources' : status === 'empty' ? 'This project has no resources.' : 'Resources could not be loaded');
            expect(element('textarea')).toBe(editor);
        }
        expect(view.errors).toEqual([]);
    } finally { view.dispose(); scope.dispose(); for (const source of sources) source.remove(); }
}

const navigationParameters = { docs: { description: { story: 'Browser-runner-only: shared project navigation with scalar host-service stubs; no application DOM behavior.' } } };
export const ProjectNavigationWorker = meta.story({ render: () => '<section></section>', parameters: navigationParameters, play: async ({ canvasElement }) => projectNavigationContract(canvasElement, false) });
export const ProjectNavigationFallback = meta.story({ render: () => '<section></section>', parameters: navigationParameters, play: async ({ canvasElement }) => projectNavigationContract(canvasElement, true) });


export const NativeOwners = meta.story({
 name: "renders one named tree with exact native treeitems, explicit hierarchy metadata, and stable owned groups",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
        expect(treeContractFixture).not.toMatch(/<script\b/i);
        expect(treeContractFixture).not.toMatch(/\son[a-z]+\s*=/i);

        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        const parts = treeParts(root, '#project-tree');
        const apps = treeNode(parts, 'apps');
        const web = treeNode(parts, 'web');
        const components = treeNode(parts, 'components');
        const readme = treeNode(parts, 'readme');

        expect(parts.owner.parentElement).toBe(parts.host);
        expect(parts.owner.getAttribute('role')).toBe('tree');
        expect(parts.owner).toHaveAccessibleName('Project files');
        expect(parts.owner.hasAttribute('aria-multiselectable')).toBe(false);
        expect(parts.nodes).toHaveLength(10);
        expect(parts.groups).toHaveLength(5);
        expect(parts.host.querySelector('[role="treegrid"], [role="listbox"], [role="menu"]')).toBeNull();

        expect(apps).toBeInstanceOf(HTMLButtonElement);
        expect(apps.type).toBe('button');
        expect(apps.getAttribute('role')).toBe('treeitem');
        expect(apps.getAttribute('aria-level')).toBe('1');
        expect(apps.getAttribute('aria-posinset')).toBe('1');
        expect(apps.getAttribute('aria-setsize')).toBe('4');
        expect(apps.getAttribute('aria-expanded')).toBe('true');
        expect(apps).toHaveAccessibleName('Applications');

        const appsGroup = ownedGroup(parts, apps);
        expect(appsGroup.getAttribute('role')).toBe('group');
        expect(appsGroup.hidden).toBe(false);
        expect(appsGroup.previousElementSibling).toBe(apps);
        expect(web.closest('[role="group"]')).toBe(appsGroup);
        expect(web.getAttribute('aria-level')).toBe('2');
        expect(web.getAttribute('aria-posinset')).toBe('1');
        expect(web.getAttribute('aria-setsize')).toBe('2');
        expect(web.hasAttribute('aria-expanded')).toBe(false);

        const componentsGroup = ownedGroup(parts, components);
        expect(components.getAttribute('aria-expanded')).toBe('false');
        expect(componentsGroup.hidden).toBe(true);
        expect(web.getAttribute('aria-selected')).toBe('true');
        expect(readme.getAttribute('aria-selected')).toBe('false');
        expect(parts.nodes.filter((node) => node.tabIndex === 0)).toEqual([web]);
        expect(parts.host.querySelector('cem-tree-item')).toBeNull();
        expect(() => assertAriaReferenceIntegrity(parts.host)).not.toThrow();

        const malformed = requiredElement<TestCemTree>(root, '#malformed-tree');
        expect(malformed.querySelector('.cem-tree--invalid')?.hasAttribute('hidden')).toBe(true);
        expect(malformed.querySelector('[role="tree"], [role="treeitem"], [role="group"]')).toBeNull();
 },
});

export const NativeActivation = meta.story({
 name: "toggles parents and activates leaves through one native path while selection and disabled state stay application-owned",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
  const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        let parts = treeParts(root, '#project-tree');
        const appsIdentity = treeNode(parts, 'apps');
        const events: Array<{ type: string; detail: unknown }> = [];
        for (const eventName of ['cem-tree-toggle', 'cem-tree-activate']) {
            parts.host.addEventListener(eventName, (event) => events.push({
                type: event.type,
                detail: (event as CustomEvent).detail,
            }));
        }

        await userEvent.click(appsIdentity);
        await waitFor(() => treeNode(treeParts(root, '#project-tree'), 'apps').getAttribute('aria-expanded') === 'false');
        parts = treeParts(root, '#project-tree');
        expect(treeNode(parts, 'apps')).toBe(appsIdentity);
        expect(parts.host.expandedValues).not.toContain('apps');
        expect(events).toEqual([{
            type: 'cem-tree-toggle',
            detail: { value: 'apps', expanded: false },
        }]);

        await userEvent.click(treeNode(parts, 'apps'));
        await waitFor(() => treeNode(treeParts(root, '#project-tree'), 'apps').getAttribute('aria-expanded') === 'true');
        parts = treeParts(root, '#project-tree');
        await userEvent.click(treeNode(parts, 'web'));
        await nextRenderFrame();
        expect(parts.host.getAttribute('selected-values')).toBe('readme web');
        expect(treeNode(treeParts(root, '#project-tree'), 'web').getAttribute('aria-selected')).toBe('true');
        expect(events.at(-1)).toEqual({ type: 'cem-tree-activate', detail: { value: 'web' } });

        treeNode(parts, 'web').focus();
        await userEvent.keyboard('{Enter}');
        expect(events.filter((event) => event.type === 'cem-tree-activate')).toHaveLength(2);
        treeNode(parts, 'api').click();
        await nextRenderFrame();
        expect(events.filter((event) => event.type === 'cem-tree-activate')).toHaveLength(2);
        expect(parts.host.getAttribute('selected-values')).toBe('readme web');
 },
});

export const BranchActivation = meta.story({
 name: 'optionally activates folders while arrows remain disclosure-only',
 render: () => treeContractFixture,
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
  const { userEvent } = await import('vitest/browser');
  const host = requiredElement<TestCemTree>(canvasElement, '#project-tree');
  await whenCemRendered(host);
  host.setAttribute('activate-branches', '');
  const values: string[] = [];
  host.addEventListener('cem-tree-activate', event => values.push((event as CustomEvent).detail.value));
  const node = () => treeNode(treeParts(canvasElement, '#project-tree'), 'apps');
  await userEvent.click(node());
  await nextRenderFrame();
  expect(values).toEqual(['apps']);
  expect(node().getAttribute('aria-expanded')).toBe('false');
  await userEvent.keyboard('{ArrowRight}');
  await nextRenderFrame();
  expect(node().getAttribute('aria-expanded')).toBe('true');
  expect(values).toEqual(['apps']);
  node().focus();
  await userEvent.keyboard('{Enter}');
  expect(values).toEqual(['apps', 'apps']);
  host.removeAttribute('activate-branches');
  await userEvent.click(node());
  expect(values).toEqual(['apps', 'apps']);
 },
});

export const VisibleRovingFocus = meta.story({
 name: "moves roving focus through visible nodes, parent-child arrows, boundaries, and typeahead without selection",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
  const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        let parts = treeParts(root, '#project-tree');
        const toggles: unknown[] = [];
        parts.host.addEventListener('cem-tree-toggle', (event) => toggles.push((event as CustomEvent).detail));

        requiredElement<HTMLButtonElement>(root, '[data-tree-focus-start]').focus();
        await userEvent.tab();
        expect(document.activeElement).toBe(treeNode(parts, 'web'));
        await userEvent.keyboard('{ArrowDown}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'source'));
        expect(parts.host.getAttribute('selected-values')).toBe('readme web');

        await userEvent.keyboard('{ArrowRight}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'components'));
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => treeNode(treeParts(root, '#project-tree'), 'components').getAttribute('aria-expanded') === 'true');
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'components'));
        await userEvent.keyboard('{ArrowRight}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'button'));
        await userEvent.keyboard('{ArrowLeft}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'components'));
        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => treeNode(treeParts(root, '#project-tree'), 'components').getAttribute('aria-expanded') === 'false');

        await userEvent.keyboard('{Home}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'apps'));
        await userEvent.keyboard('{ArrowUp}');
        expect(document.activeElement).toBe(treeNode(parts, 'apps'));
        await userEvent.keyboard('{End}');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'readme'));
        await userEvent.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(treeNode(parts, 'readme'));
        await userEvent.keyboard('so');
        await nextRenderFrame();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'source'));
        expect(parts.nodes.filter((node) => node.tabIndex === 0)).toEqual([treeNode(parts, 'source')]);
        expect(toggles).toEqual([
            { value: 'components', expanded: true },
            { value: 'components', expanded: false },
        ]);
        expect(parts.host.getAttribute('selected-values')).toBe('readme web');
 },
});

export const ApplicationSelectionAndLoading = meta.story({
 name: "projects silent single/multiple/none selection and application loading with late stable children",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        let project = treeParts(root, '#project-tree');
        const events: string[] = [];
        project.host.addEventListener('cem-tree-toggle', () => events.push('toggle'));
        project.host.addEventListener('cem-tree-activate', () => events.push('activate'));
        const web = treeNode(project, 'web');
        const asyncIdentity = treeNode(project, 'async');
        const asyncGroupIdentity = ownedGroup(project, asyncIdentity);
        const asyncId = asyncIdentity.id;
        const asyncGroupId = asyncGroupIdentity.id;

        expect(web.getAttribute('aria-selected')).toBe('true');
        project.host.selectedValues = ['readme', 'unknown', 'readme'];
        await waitFor(() => treeNode(treeParts(root, '#project-tree'), 'readme').getAttribute('aria-selected') === 'true');
        project = treeParts(root, '#project-tree');
        expect(treeNode(project, 'web').getAttribute('aria-selected')).toBe('false');
        expect(project.host.selectedValues).toEqual(['readme', 'unknown']);
        expect(events).toEqual([]);

        const multi = treeParts(root, '#multi-tree');
        expect(multi.owner.getAttribute('aria-multiselectable')).toBe('true');
        expect(treeNode(multi, 'alpha').getAttribute('aria-selected')).toBe('true');
        expect(treeNode(multi, 'beta').getAttribute('aria-selected')).toBe('false');
        expect(treeNode(multi, 'gamma').getAttribute('aria-selected')).toBe('true');
        const plain = treeParts(root, '#plain-tree');
        expect(treeNode(plain, 'plain').hasAttribute('aria-selected')).toBe(false);

        expect(asyncIdentity.getAttribute('aria-busy')).toBe('true');
        expect(asyncIdentity.textContent).toContain('Loading children');
        const payload = dataIsland(project.host);
        const asyncPayload = requiredElement<HTMLElement>(payload.content, 'cem-tree-item[value="async"]');
        const late = document.createElement('cem-tree-item');
        late.setAttribute('value', 'late');
        late.setAttribute('label', 'Late child');
        asyncPayload.removeAttribute('loading');
        asyncPayload.append(late);
        await waitFor(() => treeParts(root, '#project-tree').nodes.some((node) => node.dataset.treeValue === 'late'));
        project = treeParts(root, '#project-tree');
        const currentAsync = treeNode(project, 'async');
        const currentAsyncGroup = ownedGroup(project, currentAsync);
        expect(currentAsync.id).toBe(asyncId);
        expect(currentAsync.hasAttribute('aria-busy')).toBe(false);
        expect(currentAsyncGroup.id).toBe(asyncGroupId);
        expect(currentAsync.getAttribute('aria-owns')).toBe(asyncGroupId);
        expect(currentAsyncGroup.hidden).toBe(false);
        expect(treeNode(project, 'late').getAttribute('aria-level')).toBe('3');
        expect(events).toEqual([]);
 },
});

export const DisabledAndSilentProperties = meta.story({
 name: "suppresses disabled subtrees and keeps programmatic expanded values silent without rewriting unknown facts",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        let project = treeParts(root, '#project-tree');
        const disabled = treeParts(root, '#disabled-tree');
        const events: string[] = [];
        const projectEvents: string[] = [];
        disabled.host.addEventListener('cem-tree-toggle', () => events.push('toggle'));
        disabled.host.addEventListener('cem-tree-activate', () => events.push('activate'));
        project.host.addEventListener('cem-tree-toggle', () => projectEvents.push('toggle'));
        project.host.addEventListener('cem-tree-activate', () => projectEvents.push('activate'));

        expect(disabled.nodes.every((node) => node.getAttribute('aria-disabled') === 'true')).toBe(true);
        expect(disabled.nodes.every((node) => node.tabIndex === -1)).toBe(true);
        expect(treeNode(project, 'api').getAttribute('aria-disabled')).toBe('true');
        expect(treeNode(project, 'archived').getAttribute('aria-disabled')).toBe('true');
        expect(treeNode(project, 'old').getAttribute('aria-disabled')).toBe('true');
        treeNode(disabled, 'locked').click();
        treeNode(disabled, 'locked-child').click();
        await nextRenderFrame();
        expect(events).toEqual([]);
        expect(disabled.host.expandedValues).toEqual(['locked']);

        treeNode(project, 'components').focus();
        expect(document.activeElement).toBe(treeNode(project, 'components'));
        project.host.expandedValues = ['apps', 'unknown', 'apps'];
        await waitFor(() =>
            treeNode(treeParts(root, '#project-tree'), 'source').getAttribute('aria-expanded') === 'false',
        );
        await nextRenderFrame();
        project = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(project, 'source'));
        expect(project.host.expandedValues).toEqual(['apps', 'unknown']);
        expect(project.host.getAttribute('expanded-values')).toBe('apps unknown');
        expect(projectEvents).toEqual([]);
 },
});

export const StatePaintAndGeometry = meta.story({
 name: "keeps hover, focus-visible, selected-active paint on the exact node with stable geometry and transient silence",
 render: () => treeContractFixture,
 parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== 'test') return;
  const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-tree')) await whenCemRendered(host);
        let parts = treeParts(root, '#project-tree');
        const node = treeNode(parts, 'web');
        const wrapper = node.parentElement;
        if (!(wrapper instanceof HTMLElement)) throw new Error('Expected tree node wrapper');
        await userEvent.hover(requiredElement<HTMLButtonElement>(root, '[data-tree-focus-start]'));
        const pointerEvents: string[] = [];
        const componentEvents: string[] = [];
        node.addEventListener('pointerenter', (event) => pointerEvents.push(`pointerenter:${event.isTrusted}`));
        node.addEventListener('pointerleave', (event) => pointerEvents.push(`pointerleave:${event.isTrusted}`));
        parts.host.addEventListener('cem-tree-toggle', () => componentEvents.push('toggle'));
        parts.host.addEventListener('cem-tree-activate', () => componentEvents.push('activate'));
        // A hidden loading status must not reserve a second row and row gap.
        const style = getComputedStyle(node);
        const line = Math.max(parseFloat(style.lineHeight), resolveTokenLength(node, '--cem-icon-button-icon-size'));
        const singleRowHeight = Math.max(resolveTokenLength(node, '--cem-coupling-zone-min'),
            line + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth));
        expect(node.getBoundingClientRect().height).toBeLessThanOrEqual(singleRowHeight + 1);
        expect(node.getBoundingClientRect().height).toBeGreaterThanOrEqual(resolveTokenLength(node, '--cem-coupling-zone-min'));
        const loading = treeNode(parts, 'async');
        expect(loading.querySelector('[part~="status"]')?.hasAttribute('hidden')).toBe(false);
        expect(loading.getBoundingClientRect().height).toBeGreaterThan(node.getBoundingClientRect().height);
        const baseline = transientSnapshot(parts.host, node, wrapper);
        const wrapperBackground = getComputedStyle(wrapper).backgroundColor;

        await userEvent.hover(node);
        await nextRenderFrame();
        const hovered = transientSnapshot(parts.host, node, wrapper);
        expect(node.matches(':hover')).toBe(true);
        expect(hovered.backgroundColor).toBe(
            resolveTokenColor(node, '--cem-content-interaction-selected-hover-background'),
        );
        expect(hovered.color).toBe(resolveTokenColor(node, '--cem-content-interaction-selected-hover-text'));
        expect(getComputedStyle(wrapper).backgroundColor).toBe(wrapperBackground);
        expectStableTransient(hovered, baseline);

        requiredElement<HTMLButtonElement>(root, '[data-tree-focus-start]').focus();
        await userEvent.tab();
        parts = treeParts(root, '#project-tree');
        expect(document.activeElement).toBe(treeNode(parts, 'web'));
        expect(treeNode(parts, 'web').matches(':focus-visible')).toBe(true);
        expect(node.matches(':hover')).toBe(true);
        const focused = transientSnapshot(parts.host, node, wrapper);
        expect(focused.outlineWidth).toBe(resolveTokenLength(node, '--cem-stroke-focus'));
        expectStableTransient(focused, baseline);

        await userEvent.keyboard('[Space>]');
        expect(node.matches(':active')).toBe(true);
        const active = transientSnapshot(parts.host, node, wrapper);
        expect(active.backgroundColor).toBe(
            resolveTokenColor(node, '--cem-content-interaction-selected-active-background'),
        );
        expectStableTransient(active, baseline);
        expect(componentEvents).toEqual([]);
        await userEvent.keyboard('[/Space]');
        expect(componentEvents).toEqual(['activate']);

        await userEvent.unhover(node);
        await nextRenderFrame();
        expect(pointerEvents).toEqual(['pointerenter:true', 'pointerleave:true']);
        expect(parts.host.getAttribute('selected-values')).toBe('readme web');
        expect(parts.host.getAttribute('expanded-values')).toBe('apps source async');
 },
});

function treeParts(root: ParentNode, selector: string): TreeParts {
    const host = requiredElement<TestCemTree>(root, selector);
    const owner = requiredElement<HTMLElement>(host, ':scope > .cem-tree[role="tree"]');
    const nodes = Array.from(owner.querySelectorAll<HTMLButtonElement>('button.cem-tree__node[role="treeitem"]'));
    const groups = Array.from(owner.querySelectorAll<HTMLElement>('.cem-tree__group[role="group"]'));
    return { host, owner, nodes, groups };
}

function treeNode(parts: TreeParts, value: string): HTMLButtonElement {
    const node = parts.nodes.find((candidate) => candidate.dataset.treeValue === value);
    if (!node) throw new Error(`Expected tree node ${value}`);
    return node;
}

function ownedGroup(parts: TreeParts, node: HTMLButtonElement): HTMLElement {
    const id = node.getAttribute('aria-owns');
    if (!id) throw new Error(`Expected ${node.dataset.treeValue} to own a group`);
    const group = parts.groups.find((candidate) => candidate.id === id);
    if (!group) throw new Error(`Expected owned group ${id}`);
    return group;
}

function dataIsland(host: HTMLElement): HTMLTemplateElement {
    return requiredElement<HTMLTemplateElement>(host, 'template[data-cem-island="instance"]');
}

async function waitFor(predicate: () => boolean, label = 'condition'): Promise<void> {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        if (predicate()) return;
        await nextRenderFrame();
    }
    throw new Error(`Timed out waiting for ${label}`);
}

function requiredElement<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Expected element matching ${selector}`);
    return element;
}

function rectTuple(element: Element): [number, number, number, number] {
    const rect = element.getBoundingClientRect();
    return [rect.x, rect.y, rect.width, rect.height];
}

function transientSnapshot(host: TestCemTree, node: HTMLButtonElement, wrapper: HTMLElement) {
    const style = getComputedStyle(node);
    return {
        hostAttributes: Array.from(host.attributes).map((attribute) => `${attribute.name}=${attribute.value}`).join('|'),
        nodeRect: rectTuple(node),
        wrapperRect: rectTuple(wrapper),
        backgroundColor: style.backgroundColor,
        color: style.color,
        outlineWidth: Number.parseFloat(style.outlineWidth),
    };
}

function expectStableTransient(
    actual: ReturnType<typeof transientSnapshot>,
    expected: ReturnType<typeof transientSnapshot>,
): void {
    expect(actual.hostAttributes).toBe(expected.hostAttributes);
    expect(actual.nodeRect).toEqual(expected.nodeRect);
    expect(actual.wrapperRect).toEqual(expected.wrapperRect);
}

function resolveTokenColor(owner: Element, token: string): string {
    const probe = document.createElement('span');
    probe.style.color = `var(${token})`;
    owner.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
}

function resolveTokenLength(owner: Element, token: string): number {
    const probe = document.createElement('span');
    probe.style.inlineSize = `var(${token})`;
    owner.append(probe);
    const value = Number.parseFloat(getComputedStyle(probe).inlineSize);
    probe.remove();
    return value;
}

function assertAriaReferenceIntegrity(root: ParentNode): void {
    for (const node of root.querySelectorAll('[aria-controls], [aria-labelledby], [aria-describedby]')) {
        for (const name of ['aria-controls', 'aria-labelledby', 'aria-describedby']) {
            for (const id of (node.getAttribute(name) ?? '').split(/\s+/).filter(Boolean)) {
                if (!node.ownerDocument.getElementById(id)) throw new Error(`Missing ARIA reference ${id}`);
            }
        }
    }
}

const treeContractFixture = "<section class=\"cem-theme-light\" data-tree-contract-fixture aria-label=\"Tree contract fixture\">\n<button type=\"button\" data-tree-focus-start>Before tree</button>\n\n<cem-tree\n    id=\"project-tree\"\n    label=\"Project files\"\n    selection=\"single\"\n    selected-values=\"readme web\"\n    expanded-values=\"apps source async\"\n    loading-label=\"Loading children\"\n>\n    <cem-tree-item value=\"apps\" label=\"Applications\">\n        <cem-tree-item value=\"web\" label=\"Web application\"></cem-tree-item>\n        <cem-tree-item value=\"api\" label=\"API service\" disabled></cem-tree-item>\n    </cem-tree-item>\n    <cem-tree-item value=\"source\" label=\"Source\">\n        <cem-tree-item value=\"components\" label=\"Components\">\n            <cem-tree-item value=\"button\" label=\"Button\"></cem-tree-item>\n        </cem-tree-item>\n        <cem-tree-item value=\"async\" label=\"Async resources\" expandable loading></cem-tree-item>\n    </cem-tree-item>\n    <cem-tree-item value=\"readme\" label=\"README\"></cem-tree-item>\n    <cem-tree-item value=\"archived\" label=\"Archived\" disabled>\n        <cem-tree-item value=\"old\" label=\"Old release\"></cem-tree-item>\n    </cem-tree-item>\n</cem-tree>\n\n<cem-tree\n    id=\"multi-tree\"\n    label=\"Multiple selection\"\n    selection=\"multiple\"\n    selected-values=\"alpha gamma\"\n    expanded-values=\"alpha\"\n>\n    <cem-tree-item value=\"alpha\" label=\"Alpha\">\n        <cem-tree-item value=\"beta\" label=\"Beta\"></cem-tree-item>\n    </cem-tree-item>\n    <cem-tree-item value=\"gamma\" label=\"Gamma\"></cem-tree-item>\n</cem-tree>\n\n<cem-tree id=\"plain-tree\" label=\"Unselectable hierarchy\">\n    <cem-tree-item value=\"plain\" label=\"Plain item\"></cem-tree-item>\n</cem-tree>\n\n<cem-tree id=\"disabled-tree\" label=\"Disabled hierarchy\" disabled expanded-values=\"locked\">\n    <cem-tree-item value=\"locked\" label=\"Locked branch\">\n        <cem-tree-item value=\"locked-child\" label=\"Locked child\"></cem-tree-item>\n    </cem-tree-item>\n</cem-tree>\n\n<cem-tree id=\"malformed-tree\" label=\"Malformed hierarchy\">\n    <cem-tree-item value=\"duplicate\" label=\"First\">\n        <cem-tree-item value=\"duplicate\" label=\"Duplicate\"></cem-tree-item>\n    </cem-tree-item>\n</cem-tree>\n\n<button type=\"button\" data-tree-focus-end>After tree</button>\n</section>\n";

export const ProjectScale = meta.story({
    render: () => `<cem-tree label="Project scale" selection="single"><cem-tree-item value="project" label="Project">${Array.from({ length: 128 }, (_, index) => `<cem-tree-item value="resource-${index}" label="Resource ${index}"></cem-tree-item>`).join('')}</cem-tree-item></cem-tree>`,
    play: async ({ canvasElement }) => {
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-tree');
        await whenCemRendered(host);
        expect(host.querySelectorAll('[role="treeitem"]')).toHaveLength(129);
        const parent = requiredElement<HTMLButtonElement>(host, '[data-tree-value="project"]');
        parent.click();
        await waitFor(() => parent.getAttribute('aria-expanded') === 'true');
        expect(host.querySelectorAll('[role="treeitem"]')).toHaveLength(129);
    },
});

export const ScrollableKeyboardFocus = meta.story({
    parameters: { docs: { description: { story: 'Browser-runner-only: native keyboard focus must reveal offscreen destinations.' } } },
    render: () => '<div style="height:120px;width:280px;overflow:auto"><cem-tree selection="single" selected-values="item-0" label="Scrollable tree"><cem-tree-item value="item-0" label="Item 0"></cem-tree-item><cem-tree-item value="item-1" label="Item 1"></cem-tree-item><cem-tree-item value="item-2" label="Item 2"></cem-tree-item><cem-tree-item value="item-3" label="Item 3"></cem-tree-item><cem-tree-item value="item-4" label="Item 4"></cem-tree-item><cem-tree-item value="item-5" label="Item 5"></cem-tree-item><cem-tree-item value="item-6" label="Item 6"></cem-tree-item><cem-tree-item value="item-7" label="Item 7"></cem-tree-item></cem-tree></div>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-tree'); await whenCemRendered(host);
        const scroller = host.parentElement!;
        const items = () => [...host.querySelectorAll<HTMLButtonElement>('[role=treeitem]')];
        const visible = (index: number) => {
            const item = items()[index], box = item.getBoundingClientRect(), viewport = scroller.getBoundingClientRect();
            expect(document.activeElement).toBe(item);
            expect(box.top).toBeGreaterThanOrEqual(viewport.top - 1);
            expect(box.bottom).toBeLessThanOrEqual(viewport.bottom + 1);
        };
        items()[0].focus(); await userEvent.keyboard('{End}'); await whenCemRendered(host); await nextRenderFrame();
        visible(7); expect(scroller.scrollTop).toBeGreaterThan(0);
        await userEvent.keyboard('{Home}'); await whenCemRendered(host); await nextRenderFrame(); visible(0);
        expect(host.getAttribute('selected-values')).toBe('item-0');
    },
});
