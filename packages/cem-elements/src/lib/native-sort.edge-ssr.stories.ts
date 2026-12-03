import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { CemElementRuntime, writeDataIslandHydrationData } from './cem-elements.js';
import { createCemDeclarationScope } from './declaration-scope.js';
import { processCemMlTemplate } from './internal/runtime-support/cem-ql-render.js';
import { applyRenderPlanToRange, diffRenderPlansToPatchFrames, materializeRenderPlan,
    preparePatchFramesForRange, renderPlanIdentity, scopeRenderPlan, type RenderPlan } from './projection.js';
import type { CemSortDetail } from './sort-action-capability.js';

export default { title: 'CEM Elements/Native Sort Publication', tags: ['test'] } satisfies Meta;
type Story = StoryObj;

const source = `
{slice @name=sort | }
{cem:variable @name=request @select=datadom.eventPayloads.sort.detail}
{cem:variable @name=direction @select='datadom.slices.direction ?? request.direction ?? "none"'}
{cem:variable @name=records @select='({id: "grace", name: "Grace"}, {id: "ada", name: "Ada"})'}
{cem:variable @name=ordered @select='if direction == "none" { records }
    else { seq:sorted(records, fn(row) => row.name, direction, "text") }'}
{table |
    {caption | People}
    {thead | {tr |
        {th @scope=col @aria-sort={if direction == "none" { null } else { direction }} |
            {button @type=button @data-cem-sort-key=name @slice=sort @slice-event=cem-sort | Name}}
        {th @scope=col | Note}}}
    {tbody | {cem:for-each @select=ordered @as=row |
        {tr @data-cem-render-key="{$row.id}" |
            {th @scope=row | {$row.name}}
            {td | {input @aria-label="Note for {$row.name}"}}}}}}
{p @role=status |
    {cem:if @test='direction != "none"' | Sorted by Name, {$direction}.}}
`;

function required<T extends Element>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing native sort fixture ${selector}`);
    return element;
}

function contents(root: ParentNode) {
    const body = required<HTMLTableSectionElement>(root, 'tbody');
    const input = required<HTMLInputElement>(body, 'input[aria-label="Note for Grace"]');
    return { body, input, row: required<HTMLTableRowElement>(body, 'tr:has(input[aria-label="Note for Grace"])') };
}

function assertRetained(root: ParentNode, before: ReturnType<typeof contents>, index: number) {
    const after = contents(root);
    expect(after.body).toBe(before.body);
    expect(after.input).toBe(before.input);
    expect(after.row).toBe(before.row);
    expect(after.body.rows[index]).toBe(before.row);
    expect(after.input.value).toBe('Retained text');
}

function edit(input: HTMLInputElement) {
    input.value = 'Retained text';
    input.focus();
    input.setSelectionRange(1, 5, 'backward');
}

function assertSelection(input: HTMLInputElement) {
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([1, 5, 'backward']);
}

function directionPlan(identity: ReturnType<typeof renderPlanIdentity>, direction: string, previousRenderPlan?: RenderPlan) {
    return processCemMlTemplate({ source, identity, data: { datadom: { slices: { direction } } }, previousRenderPlan });
}

function projection(mode: 'direct' | 'patch'): Story {
    return {
        render: () => '<section></section>',
        play: async ({ canvasElement }) => {
            const root = required(canvasElement, 'section');
            const start = document.createComment('start'), end = document.createComment('end');
            root.append(start, end);
            const bounds = { start, end };
            const identity = { producedTag: 'native-sort-fixture', instanceId: 'fixture',
                templateArtifactId: 'table', dataRevision: '1', outputTarget: 'light-dom' as const, scopePolicyStamp: 'test' };
            const before = (await directionPlan(identity, 'none')).renderPlan;
            applyRenderPlanToRange(bounds, before, document);
            const retained = contents(root);
            // Exercise the insertion fallback in addition to direct native moves.
            if (mode === 'patch') Object.defineProperty(retained.body, 'moveBefore', { value: undefined });
            edit(retained.input);
            const stale = (await directionPlan({ ...identity, dataRevision: '2' }, 'descending', before)).renderPlan;
            const next = (await directionPlan({ ...identity, dataRevision: '3' }, 'ascending', before)).renderPlan;
            const delayed = preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(before, stale), renderPlanIdentity(stale), document);
            expect(delayed.commit(renderPlanIdentity(next)).status).toBe('stale');
            expect(required(root, '[role=status]').textContent?.trim()).toBe('');
            if (mode === 'direct') applyRenderPlanToRange(bounds, next, document);
            else {
                const patch = preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(before, next), renderPlanIdentity(next), document);
                expect(patch.commit(renderPlanIdentity(next)).status).toBe('applied');
            }
            assertRetained(root, retained, 1);
            assertSelection(retained.input);
            expect(required(root, 'th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending');
            expect(required(root, '[role=status]')).toHaveTextContent('Sorted by Name, ascending.');
        },
    };
}

export const DirectUpdate = projection('direct');
export const PatchedUpdate = projection('patch');

export const HydrationKeepsNativeSortAndRowOwners: Story = {
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const root = required(canvasElement, 'section');
        for (const fallback of [false, true]) {
            const scope = createCemDeclarationScope({ document });
            const tag = `cem-native-sort-${crypto.randomUUID()}`, declarationTag = `declaration-${tag}`;
            const runtime = new CemElementRuntime({ declarationTag, declarationScope: scope,
                ...(fallback ? { processingWorkerFactory: () => { throw new Error('forced fallback'); } } : {}) });
            runtime.install(window);
            try {
                const declaration = document.createElement(declarationTag);
                declaration.setAttribute('tag', tag);
                declaration.setAttribute('version', '1.0.0');
                declaration.setAttribute('capability', 'native-sort-action');
                const template = document.createElement('template');
                template.setAttribute('type', 'text/cem-ml');
                template.textContent = source;
                declaration.append(template);
                root.append(declaration);
                runtime.registerDeclaration(declaration);
                await runtime.whenDeclarationSettled(declaration);

                const uid = `server-${tag}`, authored = document.createElement(tag);
                authored.setAttribute('data-cem-render-scope', uid);
                const snapshot = runtime.snapshotInstance(authored);
                const { instanceId, templateArtifactId, dataRevision, scopePolicyStamp, outputTarget } = snapshot;
                const identity = { producedTag: tag, instanceId, templateArtifactId, dataRevision, scopePolicyStamp, outputTarget };
                const server = (await directionPlan(identity, 'none')).renderPlan;
                const island = document.createElement('template');
                island.setAttribute('data-cem-island', 'instance');
                writeDataIslandHydrationData(island, snapshot);
                const serialized = document.createElement('div');
                serialized.append(island, document.createComment('cem-render-start'),
                    materializeRenderPlan(scopeRenderPlan(server, uid).renderPlan, document),
                    document.createComment('cem-render-end'));
                const restored = document.createElement(tag);
                restored.setAttribute('data-cem-render-scope', uid);
                restored.innerHTML = serialized.innerHTML;
                const before = contents(restored), button = required<HTMLButtonElement>(restored, 'button');
                const requests: CemSortDetail[] = [];
                restored.addEventListener('cem-sort', event => {
                    expect(event.target).toBe(button);
                    const detail = (event as CustomEvent<CemSortDetail>).detail;
                    requests.push(detail);
                    runtime.setInstanceSlices(restored, { direction: detail.direction });
                });
                button.click();
                expect(requests).toEqual([]);
                root.append(restored);
                edit(before.input);
                await runtime.whenRenderSettled(restored);
                assertRetained(restored, before, 0);
                assertSelection(before.input);

                button.focus();
                button.click();
                await runtime.whenRenderSettled(restored);
                expect(requests).toEqual([{ name: 'name', direction: 'ascending', previousDirection: 'none' }]);
                assertRetained(restored, before, 1);
                expect(document.activeElement).toBe(button);
                expect(required(restored, 'th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending');

                edit(before.input);
                runtime.setInstanceSlices(restored, { direction: 'none' });
                runtime.setInstanceSlices(restored, { direction: 'descending' });
                await runtime.whenRenderSettled(restored);
                assertRetained(restored, before, 0);
                assertSelection(before.input);
                expect(required(restored, 'th[aria-sort]')).toHaveAttribute('aria-sort', 'descending');
                expect(required(restored, '[role=status]')).toHaveTextContent('Sorted by Name, descending.');
                expect(requests).toHaveLength(1);
                expect(runtime.diagnosticsFor(restored)).toEqual([]);
            } finally {
                root.replaceChildren();
                scope.dispose();
            }
        }
    },
};
