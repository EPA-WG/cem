import type { Meta, StoryObj } from '@storybook/web-components-vite';

import { CemElementRuntime } from './cem-elements.js';
import { createCemDeclarationScope } from './declaration-scope.js';

const meta: Meta = {
    title: 'CEM Elements/Registration Scope Contract',
    tags: ['test'],
};

export default meta;

type Story = StoryObj;

export const ScopedLogicalLookupWithDocumentGlobalRegistration: Story = {
    render: () => {
        const root = document.createElement('section');
        root.setAttribute('aria-label', 'logical declaration scope registration contract');
        return root;
    },
    play: async ({ canvasElement }) => {
        const root = requiredElement(
            canvasElement,
            '[aria-label="logical declaration scope registration contract"]'
        );
        const producedTag = 'story-registration-scope-card';
        const parentScope = createCemDeclarationScope({ document });
        const childScope = createCemDeclarationScope({ document, parent: parentScope });
        const parentRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-parent',
            declarationScope: parentScope,
        });
        const childRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-child',
            declarationScope: childScope,
        });
        const template = '<span data-registration-owner="parent">Parent definition</span>';

        const parentDeclaration = declaration('cem-element-story-registration-parent', producedTag, template);
        root.appendChild(parentDeclaration);
        assert(parentRuntime.registerDeclaration(parentDeclaration), 'the parent declaration is accepted');
        await parentRuntime.whenDeclarationSettled(parentDeclaration);
        assertDiagnosticCodes(parentRuntime, parentDeclaration, []);

        const parentConstructor = window.customElements.get(producedTag);
        assert(parentConstructor, 'the parent declaration defines the document-global constructor');

        const inheritedDeclaration = declaration('cem-element-story-registration-child', producedTag, template);
        root.appendChild(inheritedDeclaration);
        assert(childRuntime.registerDeclaration(inheritedDeclaration), 'the identical child declaration is accepted');
        await childRuntime.whenDeclarationSettled(inheritedDeclaration);
        assertDiagnosticCodes(childRuntime, inheritedDeclaration, []);
        assertEqual(
            window.customElements.get(producedTag),
            parentConstructor,
            'an identical child declaration reuses the inherited document-global constructor'
        );

        // CONTROL-INPUT-REGISTRATION: a browser constructor retains its owner.
        // A lower policy must not silently reuse that owner's wider ceiling.
        const boundedScope = createCemDeclarationScope({ document, parent: parentScope, controlInputBytes: 1024 });
        const boundedRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-bounded', declarationScope: boundedScope,
        });
        const boundedDeclaration = declaration('cem-element-story-registration-bounded', producedTag, template);
        root.appendChild(boundedDeclaration);
        boundedRuntime.registerDeclaration(boundedDeclaration);
        await boundedRuntime.whenDeclarationSettled(boundedDeclaration);
        assertDiagnosticCodes(boundedRuntime, boundedDeclaration, ['cem-element.registry_inherited_collision']);
        assertEqual(window.customElements.get(producedTag), parentConstructor,
            'a lower limit cannot inherit a constructor tied to a wider policy');
        boundedScope.dispose();

        const sameScopeDuplicate = declaration('cem-element-story-registration-child', producedTag, template);
        root.appendChild(sameScopeDuplicate);
        childRuntime.registerDeclaration(sameScopeDuplicate);
        await childRuntime.whenDeclarationSettled(sameScopeDuplicate);
        assertDiagnosticCodes(childRuntime, sameScopeDuplicate, ['cem-element.registry_same_scope_duplicate']);
        assertEqual(
            window.customElements.get(producedTag),
            parentConstructor,
            'a same-scope duplicate does not mutate the browser registry'
        );

        const incompatibleChildScope = createCemDeclarationScope({ document, parent: parentScope });
        const incompatibleChildRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-incompatible-child',
            declarationScope: incompatibleChildScope,
        });
        const incompatibleInherited = declaration(
            'cem-element-story-registration-incompatible-child',
            producedTag,
            '<span data-registration-owner="child">Incompatible child</span>'
        );
        root.appendChild(incompatibleInherited);
        incompatibleChildRuntime.registerDeclaration(incompatibleInherited);
        await incompatibleChildRuntime.whenDeclarationSettled(incompatibleInherited);
        assertDiagnosticCodes(incompatibleChildRuntime, incompatibleInherited, [
            'cem-element.registry_inherited_collision',
        ]);

        const independentScope = createCemDeclarationScope({ document });
        const independentRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-independent',
            declarationScope: independentScope,
        });
        const incompatibleBrowser = declaration(
            'cem-element-story-registration-independent',
            producedTag,
            '<span data-registration-owner="independent">Incompatible browser claimant</span>'
        );
        root.appendChild(incompatibleBrowser);
        independentRuntime.registerDeclaration(incompatibleBrowser);
        await independentRuntime.whenDeclarationSettled(incompatibleBrowser);
        assertDiagnosticCodes(independentRuntime, incompatibleBrowser, ['cem-element.browser_tag_collision']);

        const foreignTag = 'story-registration-scope-foreign';
        if (!window.customElements.get(foreignTag)) {
            window.customElements.define(foreignTag, class extends HTMLElement {});
        }
        const foreignRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-foreign',
            declarationScope: createCemDeclarationScope({ document }),
        });
        const foreignCollision = declaration(
            'cem-element-story-registration-foreign',
            foreignTag,
            '<span>Foreign collision</span>'
        );
        root.appendChild(foreignCollision);
        foreignRuntime.registerDeclaration(foreignCollision);
        await foreignRuntime.whenDeclarationSettled(foreignCollision);
        assertDiagnosticCodes(foreignRuntime, foreignCollision, ['cem-element.browser_tag_collision']);

        const missingBehaviorIdentityTag = 'story-registration-scope-behavior-missing';
        const missingBehaviorIdentityRuntime = new CemElementRuntime({
            declarationTag: 'cem-element-story-registration-behavior-missing',
            declarationScope: createCemDeclarationScope({ document }),
        });
        const missingBehaviorIdentity = declaration(
            'cem-element-story-registration-behavior-missing',
            missingBehaviorIdentityTag,
            '<span>Behavior identity is required</span>'
        );
        root.appendChild(missingBehaviorIdentity);
        missingBehaviorIdentityRuntime.registerDeclaration(missingBehaviorIdentity, { behavior: {} });
        await missingBehaviorIdentityRuntime.whenDeclarationSettled(missingBehaviorIdentity);
        assertDiagnosticCodes(missingBehaviorIdentityRuntime, missingBehaviorIdentity, [
            'cem-element.behavior_identity_required',
        ]);
        assertEqual(
            window.customElements.get(missingBehaviorIdentityTag),
            undefined,
            'behavior without a stable host identity fails before browser mutation'
        );

        const instance = document.createElement(producedTag);
        root.appendChild(instance);
        await parentRuntime.whenRenderSettled(instance);
        assertEqual(
            requiredElement(instance, '[data-registration-owner="parent"]').textContent,
            'Parent definition',
            'the retained parent constructor renders the authoritative inherited declaration'
        );
        assertEqual(
            window.customElements.get(producedTag),
            parentConstructor,
            'all rejected collisions leave the original browser constructor unchanged'
        );
    },
};

export const LiveNamedOwners: Story = {
    render: () => document.createElement('section'),
    play: async ({ canvasElement }) => {
        const root = createCemDeclarationScope({ document });
        const independent = createCemDeclarationScope({ document });
        const declarationTag = 'story-named-declaration';
        const tag = 'story-named-entry';
        const runtime = new CemElementRuntime({ declarationScope: root, declarationTag });
        const shared = new CemElementRuntime({ declarationScope: root, declarationTag });
        const peer = new CemElementRuntime({ declarationScope: independent, declarationTag });
        const section = (name: string, parent: HTMLElement) => {
            const element = document.createElement('section');
            element.dataset.cemRegistry = name;
            parent.append(element);
            return element;
        };
        const outer = section('story-outer', canvasElement);
        const inner = section('story-inner', outer);
        const sibling = section('story-sibling', canvasElement);
        const receipt = 'story-outer/story-inner';
        const register = async (loader: CemElementRuntime, area: HTMLElement, expected: string[] = []) => {
            const node = declaration(declarationTag, tag, '<style>span { color: rgb(1, 2, 3) }</style><span>Ready</span>');
            if (area === inner) node.dataset.cemSsrRegistry = receipt;
            area.append(node);
            loader.registerDeclaration(node);
            await loader.whenDeclarationSettled(node);
            assertDiagnosticCodes(loader, node, expected);
            return node;
        };
        const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        try {
            const host = document.createElement(tag);
            inner.append(host);
            const first = await register(runtime, inner);
            await runtime.whenRenderSettled(host);
            const ctor = customElements.get(tag);
            assert(ctor && runtime.hasDeclarationFor(host), 'the named declaration upgrades existing hosts');
            const content = requiredElement(host, 'span');
            const style = requiredElement(first, 'style[data-cem-declaration-style]');
            await register(shared, inner, ['cem-element.registry_same_scope_duplicate']);
            await register(peer, sibling, ['cem-element.browser_tag_collision']);
            assert(!peer.hasDeclarationFor(host), 'the first cross-registry claim gains no binding');

            // No host insertion or explicit registration between attribute edits.
            outer.dataset.cemRegistry = 'story-renamed';
            assert(!runtime.hasDeclarationFor(host), 'an ancestor rename invalidates lookup synchronously');
            await frame();
            assert(!style.isConnected, 'the filtered observer detaches the stale style');
            outer.dataset.cemRegistry = 'story-outer';
            await frame();
            assert(first.contains(style), 'restoring the ancestor restores the original style');
            delete first.dataset.cemSsrRegistry;
            await frame();
            assert(!style.isConnected && !runtime.hasDeclarationFor(host), 'a missing receipt invalidates its owner');
            first.dataset.cemSsrRegistry = receipt;
            await frame();
            assert(first.contains(style), 'the exact receipt restores ownership');

            const alias = await register(peer, inner);
            first.remove();
            assert(runtime.hasDeclarationFor(host), 'an independent live owner keeps lookup available before observer delivery');
            await frame();
            assert(alias.contains(style), 'the same style transfers to the alias');
            alias.remove();
            assert(!runtime.hasDeclarationFor(host), 'the last removal closes named visibility');
            const replacement = await register(shared, inner);
            const fresh = document.createElement(tag);
            inner.append(fresh);
            await runtime.whenRenderSettled(fresh);
            assertEqual(requiredElement(fresh, 'span').textContent, 'Ready', 'a replacement renders fresh hosts');
            assert(replacement.contains(style) && host.querySelector('span') === content, 'handoff preserves style and host identity');
            assertEqual(customElements.get(tag), ctor, 'the original constructor remains authoritative');
            root.dispose();
            assert(!style.isConnected && !runtime.hasDeclarationFor(host), 'processing scope disposal revokes visibility and styles');
        } finally {
            independent.dispose();
            if (!root.disposed) root.dispose();
            outer.remove();
            sibling.remove();
        }
    },
};

export const PageAliasRemount: Story = {
    render: () => document.createElement('section'),
    play: async ({ canvasElement }) => {
        const parent = createCemDeclarationScope({ document });
        const child = createCemDeclarationScope({ document, parent });
        const declarationTag = 'story-page-declaration';
        const tag = 'story-page-entry';
        const original = new CemElementRuntime({ declarationScope: parent, declarationTag });
        const alias = new CemElementRuntime({ declarationScope: child, declarationTag });
        const register = async (loader: CemElementRuntime, expected: string[] = []) => {
            const node = declaration(declarationTag, tag, '<span>Page</span>');
            canvasElement.append(node);
            loader.registerDeclaration(node);
            await loader.whenDeclarationSettled(node);
            assertDiagnosticCodes(loader, node, expected);
            return node;
        };
        try {
            const first = await register(original);
            const second = await register(alias);
            await register(alias, ['cem-element.registry_same_scope_duplicate']);
            second.remove();
            first.remove();
            const replacement = await register(alias);
            const host = document.createElement(tag);
            canvasElement.append(host);
            await original.whenRenderSettled(host);
            assertEqual(requiredElement(host, 'span').textContent, 'Page', 'an identical page alias can remount');
            replacement.remove();
            assert(original.hasDeclarationFor(host), 'a page definition survives the owner gap');

            const childTag = 'story-child-page-entry';
            const local = declaration(declarationTag, childTag, '<span>Child</span>');
            canvasElement.append(local);
            alias.registerDeclaration(local);
            await alias.whenDeclarationSettled(local);
            const probe = document.createElement(childTag);
            assert(alias.hasDeclarationFor(probe), 'the active child can resolve its page declaration');
            parent.dispose();
            assert(!alias.hasDeclarationFor(probe), 'disposing the ancestor invalidates child lookup');
        } finally {
            parent.dispose();
        }
    },
};

export const ExternalDeclarationMovedDuringLoad: Story = {
    render: () => document.createElement('section'),
    play: async ({ canvasElement }) => {
        const declarationTag = 'story-delayed-declaration';
        const tag = 'story-delayed-entry';
        const scope = createCemDeclarationScope({ document });
        const container = document.createElement('section');
        container.dataset.cemRegistry = 'story-delayed';
        const node = document.createElement(declarationTag);
        node.setAttribute('tag', tag);
        node.setAttribute('src', './delayed.xhtml#card');
        canvasElement.append(container, node);
        try {
            const runtime = new CemElementRuntime({
                declarationTag, declarationScope: scope,
                loadSrcDocument: async () => {
                    container.append(node);
                    return '<template id="card" type="text/cem-ml">{p | Ready}</template>';
                },
            });
            runtime.registerDeclaration(node);
            await runtime.whenDeclarationSettled(node);
            assertDiagnosticCodes(runtime, node, ['cem-element.registry_unavailable']);
            assert(!customElements.get(tag), 'a changed boundary cannot publish a pending page definition');
        } finally {
            scope.dispose();
            container.remove();
        }
    },
};

function declaration(declarationTag: string, producedTag: string, html: string): HTMLElement {
    const element = document.createElement(declarationTag);
    element.setAttribute('tag', producedTag);
    const template = document.createElement('template');
    template.innerHTML = html;
    element.appendChild(template);
    return element;
}

function assertDiagnosticCodes(
    runtime: CemElementRuntime,
    declarationElement: HTMLElement,
    expected: string[]
): void {
    assertEqual(
        runtime.diagnosticsFor(declarationElement).map((diagnostic) => diagnostic.code).join(','),
        expected.join(','),
        `declaration diagnostics are ${expected.length > 0 ? expected.join(', ') : 'empty'}`
    );
}

function requiredElement(root: ParentNode, selector: string): HTMLElement {
    const element = root.querySelector(selector);
    if (!(element instanceof HTMLElement)) {
        throw new Error(`Expected \`${selector}\` in registration-scope story`);
    }
    return element;
}

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new Error(message);
    }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
    if (actual !== expected) {
        throw new Error(`${message}: expected ${String(expected)}, received ${String(actual)}`);
    }
}
