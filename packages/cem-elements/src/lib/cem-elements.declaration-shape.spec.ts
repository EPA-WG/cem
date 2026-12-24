import { describe, expect, it } from 'vitest';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

import {
    CEM_DECLARATIVE_CAPABILITIES,
    CEM_DECLARATION_REGISTRATION_CONTRACT,
    analyzeDeclarationRegistration,
    analyzeDeclarationRegistrationIdentity,
    analyzeDeclarationShape,
    areCemDeclarationVersionsCompatible,
} from './cem-elements.js';

describe('cem-element declarative capability contract', () => {
    it('binds normalized retained payload vocabulary to registration identity', () => {
        const base = { tag: 'x-contract', resolvedTemplateSource: '{p | Same body}', templateLanguage: 'cem-ml' as const, hasBehavior: false };
        const identity = (header: Record<string, string>) => analyzeDeclarationRegistrationIdentity({ ...base,
            payloadContract: resolveRetainedPayloadContract(header) }).registrationIdentity;
        expect(identity({})).toBe(analyzeDeclarationRegistrationIdentity(base).registrationIdentity);
        expect(identity({ 'payload-item': 'item' })).toBe(identity({ 'payload-item': 'Q{}item' }));
        expect(identity({ 'payload-item': 'item' })).not.toBe(identity({ 'payload-item': 'different' }));
        expect(identity({ 'payload-item': 'item' })).not.toBe(identity({ 'payload-item': 'item', 'payload-topology': 'recursive' }));
    });
    it('owns reusable select behavior in cem-elements under a stable declaration identity', () => {
        expect(Object.keys(CEM_DECLARATIVE_CAPABILITIES)).toEqual(['focus-reveal', 'live-preview', 'progress-status', 'disclosure-panel', 'sort-action', 'native-sort-action', 'pagination', 'native-list', 'navigation-landmark', 'tab-panels', 'workflow-panels', 'tree-view', 'plaintext-editor', 'time-input', 'range-input', 'calendar-input', 'editable-choice', 'checkable-control', 'suggestions', 'native-surface', 'form-control', 'popup', 'action-control', 'action-command', 'composite-menu', 'choice-select']);
        for (const name of ['focus-reveal', 'live-preview', 'progress-status', 'disclosure-panel', 'sort-action', 'native-sort-action', 'pagination', 'native-list', 'navigation-landmark', 'tab-panels', 'workflow-panels', 'tree-view'] as const) {
            expect(CEM_DECLARATIVE_CAPABILITIES[name].behaviorIdentity).toBe(`cem-elements-${name}-${['native-list', 'tab-panels', 'workflow-panels', 'tree-view', 'disclosure-panel'].includes(name) ? 'v2' : 'v1'}`);
            expect(CEM_DECLARATIVE_CAPABILITIES[name].behavior.formAssociated).toBeUndefined();
        }
        expect(CEM_DECLARATIVE_CAPABILITIES['plaintext-editor'].behaviorIdentity).toBe('cem-elements-plaintext-editor-v2');
        expect(CEM_DECLARATIVE_CAPABILITIES['plaintext-editor'].behavior.formAssociated).toBeUndefined();
        expect(CEM_DECLARATIVE_CAPABILITIES['time-input'].behaviorIdentity).toBe('cem-elements-time-input-v2');
        expect(CEM_DECLARATIVE_CAPABILITIES['editable-choice'].behaviorIdentity).toBe('cem-elements-editable-choice-v2');
        expect(CEM_DECLARATIVE_CAPABILITIES['range-input'].behaviorIdentity).toBe('cem-elements-range-input-v1');
        expect(CEM_DECLARATIVE_CAPABILITIES['time-input'].behavior.formAssociated).toBeUndefined();
        expect(CEM_DECLARATIVE_CAPABILITIES['range-input'].behavior.formAssociated).toBeUndefined();
        expect(CEM_DECLARATIVE_CAPABILITIES['calendar-input'].behaviorIdentity).toBe('cem-elements-calendar-input-v1');
        expect(CEM_DECLARATIVE_CAPABILITIES['calendar-input'].behavior.formAssociated).toBeUndefined();
        expect(CEM_DECLARATIVE_CAPABILITIES.suggestions.behaviorIdentity).toBe('cem-elements-suggestions-v1');
        expect(CEM_DECLARATIVE_CAPABILITIES.suggestions.behavior.formAssociated).toBeUndefined();
        expect(CEM_DECLARATIVE_CAPABILITIES['native-surface'].behaviorIdentity).toBe('cem-elements-native-surface-v8');
        expect(CEM_DECLARATIVE_CAPABILITIES['form-control'].behaviorIdentity).toBe('cem-elements-form-control-v4');
        expect(CEM_DECLARATIVE_CAPABILITIES['choice-select'].behaviorIdentity).toBe(
            'cem-elements-choice-select-v4',
        );
        expect(CEM_DECLARATIVE_CAPABILITIES['choice-select'].behavior.formAssociated).toBe(true);
    });
});

describe('cem-element declaration shape contract', () => {
    it('accepts exactly one inline template with no live declaration content', () => {
        const result = analyzeDeclarationShape({
            tag: 'story-inline-shape',
            src: null,
            directTemplateCount: 1,
            directLiveNodeCount: 0,
        });

        expect(result.ok).toBe(true);
        expect(result.tag).toBe('story-inline-shape');
        expect(result.src).toBeNull();
        expect(result.diagnostics).toEqual([]);
    });

    it('keeps src declarations exclusive from inline templates', () => {
        const srcOnly = analyzeDeclarationShape({
            tag: 'story-src-shape',
            src: './templates.html#story-src-shape',
            directTemplateCount: 0,
            directLiveNodeCount: 0,
        });
        expect(srcOnly.ok).toBe(true);
        expect(srcOnly.src).toBe('./templates.html#story-src-shape');

        const conflict = analyzeDeclarationShape({
            tag: 'story-src-conflict',
            src: './templates.html#story-src-conflict',
            directTemplateCount: 1,
            directLiveNodeCount: 0,
        });
        expect(codes(conflict)).toEqual(['cem-element.src_inline_template_conflict']);
        expect(conflict.diagnostics[0]?.sourceMapRef).toEqual({
            fidelity: 'declaration-only',
            frame: 'decl:story-src-conflict',
        });
    });

    it('rejects missing, duplicate, and live-content inline declaration shapes', () => {
        expect(
            codes(
                analyzeDeclarationShape({
                    tag: 'story-missing-template',
                    src: null,
                    directTemplateCount: 0,
                    directLiveNodeCount: 0,
                }),
            ),
        ).toEqual(['cem-element.inline_template_missing']);

        expect(
            codes(
                analyzeDeclarationShape({
                    tag: 'story-duplicate-template',
                    src: null,
                    directTemplateCount: 2,
                    directLiveNodeCount: 0,
                }),
            ),
        ).toEqual(['cem-element.inline_template_count']);

        expect(
            codes(
                analyzeDeclarationShape({
                    tag: 'story-live-content',
                    src: null,
                    directTemplateCount: 1,
                    directLiveNodeCount: 1,
                }),
            ),
        ).toEqual(['cem-element.declaration_live_content']);
    });

    it('records tag diagnostics before inline shape diagnostics', () => {
        const result = analyzeDeclarationShape({
            tag: 'Bad-Tag',
            src: null,
            directTemplateCount: 0,
            directLiveNodeCount: 1,
        });

        expect(codes(result)).toEqual([
            'cem-element.tag_invalid',
            'cem-element.inline_template_missing',
            'cem-element.declaration_live_content',
        ]);
        expect(result.ok).toBe(false);
        expect(result.diagnostics[0]?.sourceMapRef).toEqual({
            fidelity: 'declaration-only',
            frame: 'decl:Bad-Tag',
        });
    });

    it('accepts an optional exact SemVer declaration version and rejects malformed values', () => {
        const versioned = analyzeDeclarationShape({
            tag: 'story-versioned-shape',
            version: '1.2.3-beta.1+browser.4',
            src: null,
            directTemplateCount: 1,
            directLiveNodeCount: 0,
        });
        expect(versioned.ok).toBe(true);
        expect(versioned.version).toBe('1.2.3-beta.1+browser.4');

        const versionless = analyzeDeclarationShape({
            tag: 'story-versionless-shape',
            src: null,
            directTemplateCount: 1,
            directLiveNodeCount: 0,
        });
        expect(versionless.ok).toBe(true);
        expect(versionless.version).toBeNull();

        for (const version of ['1', '1.2', '01.2.3', '1.2.03', '1.2.3-', 'v1.2.3', '^1.2.3']) {
            const invalid = analyzeDeclarationShape({
                tag: 'story-invalid-version-shape',
                version,
                src: null,
                directTemplateCount: 1,
                directLiveNodeCount: 0,
            });
            expect(invalid.ok).toBe(false);
            expect(codes(invalid)).toContain('cem-element.version_invalid');
        }
    });
});

describe('cem-element declaration version compatibility', () => {
    it('uses caret-style SemVer compatibility bands', () => {
        expect(areCemDeclarationVersionsCompatible('1.2.3', '1.9.0')).toBe(true);
        expect(areCemDeclarationVersionsCompatible('1.2.3', '2.0.0')).toBe(false);
        expect(areCemDeclarationVersionsCompatible('0.2.3', '0.2.9')).toBe(true);
        expect(areCemDeclarationVersionsCompatible('0.2.3', '0.3.0')).toBe(false);
        expect(areCemDeclarationVersionsCompatible('0.0.3', '0.0.3+browser.1')).toBe(true);
        expect(areCemDeclarationVersionsCompatible('0.0.3', '0.0.4')).toBe(false);
    });

    it('makes missing, malformed, and differing prerelease versions non-adoptable', () => {
        expect(areCemDeclarationVersionsCompatible(undefined, '1.2.3')).toBe(false);
        expect(areCemDeclarationVersionsCompatible('1.2.3', null)).toBe(false);
        expect(areCemDeclarationVersionsCompatible('latest', '1.2.3')).toBe(false);
        expect(areCemDeclarationVersionsCompatible('1.2.3-beta.1', '1.2.3-beta.2')).toBe(false);
        expect(areCemDeclarationVersionsCompatible('1.2.3-beta.1+ssr', '1.2.3-beta.1+browser')).toBe(true);
    });
});

describe('cem-element declaration registration contract', () => {
    it('content-addresses source, language, tag, and an explicit browser behavior identity', () => {
        const base = {
            tag: 'cem-button',
            declarationVersion: '1.2.3',
            resolvedTemplateSource: '{button | Save}',
            templateLanguage: 'cem-ml' as const,
            hasBehavior: false,
        };
        const identity = analyzeDeclarationRegistrationIdentity(base);

        expect(identity.diagnostics).toEqual([]);
        expect(identity.registrationIdentity).toMatch(/^cem-registration-v1:/);
        expect(analyzeDeclarationRegistrationIdentity(base)).toEqual(identity);
        expect(analyzeDeclarationRegistrationIdentity({ ...base, sharedStyleScope: null })).toEqual(identity);

        const identities = [
            identity.registrationIdentity,
            analyzeDeclarationRegistrationIdentity({ ...base, tag: 'cem-link' }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({ ...base, declarationVersion: '1.2.4' }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({
                ...base,
                resolvedTemplateSource: '{button | Delete}',
            }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({ ...base, templateLanguage: 'dom' }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({ ...base, sharedStyleScope: 'first-library' }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({ ...base, sharedStyleScope: 'second-library' }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({
                ...base,
                hasBehavior: true,
                behaviorIdentity: 'button-behavior-v1',
            }).registrationIdentity,
            analyzeDeclarationRegistrationIdentity({
                ...base,
                hasBehavior: true,
                behaviorIdentity: 'button-behavior-v2',
            }).registrationIdentity,
        ];
        expect(new Set(identities).size).toBe(identities.length);
    });

    it('requires a non-empty host identity for behavior-bearing declarations', () => {
        const missing = analyzeDeclarationRegistrationIdentity({
            tag: 'cem-button',
            resolvedTemplateSource: '{button | Save}',
            templateLanguage: 'cem-ml',
            hasBehavior: true,
        });
        expect(missing.registrationIdentity).toBeNull();
        expect(codes(missing)).toEqual(['cem-element.behavior_identity_required']);

        const blank = analyzeDeclarationRegistrationIdentity({
            tag: 'cem-button',
            resolvedTemplateSource: '{button | Save}',
            templateLanguage: 'cem-ml',
            hasBehavior: true,
            behaviorIdentity: '   ',
        });
        expect(blank.registrationIdentity).toBeNull();
        expect(codes(blank)).toEqual(['cem-element.behavior_identity_required']);
    });

    it('separates scoped inherited declaration lookup from document-global browser registration', () => {
        expect(CEM_DECLARATION_REGISTRATION_CONTRACT).toEqual({
            logicalRegistry: 'scoped-inherited',
            browserRegistry: 'document-global',
            scopedBrowserRegistryRequired: false,
            publicTagUniqueness: 'document-global',
            sameScopeDuplicate: 'error',
            identicalDetachedRemount: 'reuse',
            compatibleInheritedDeclaration: 'reuse',
            incompatibleInheritedDeclaration: 'error',
            incompatibleBrowserDefinition: 'error',
        });

        expect(
            analyzeDeclarationRegistration({
                tag: 'cem-button',
                registrationIdentity: 'sha256:button-v1',
            }),
        ).toEqual({
            action: 'define-browser-tag',
            diagnostics: [],
        });

        // The `cem-` prefix is reserved for @epa-wg/cem-components by its
        // package contract, not required of every third-party declaration.
        expect(
            analyzeDeclarationRegistration({
                tag: 'story-button',
                registrationIdentity: 'sha256:story-button-v1',
            }).action,
        ).toBe('define-browser-tag');
    });

    it('rejects same-scope duplicates even when their registration identities match', () => {
        const result = analyzeDeclarationRegistration({
            tag: 'cem-button',
            registrationIdentity: 'sha256:button-v1',
            sameScope: { registrationIdentity: 'sha256:button-v1' },
        });

        expect(result.action).toBe('reject');
        expect(codes(result)).toEqual(['cem-element.registry_same_scope_duplicate']);
    });

    it('reuses an identical inherited declaration without defining the browser tag again', () => {
        const result = analyzeDeclarationRegistration({
            tag: 'cem-button',
            registrationIdentity: 'sha256:button-v1',
            inherited: { registrationIdentity: 'sha256:button-v1' },
            browser: {
                owner: 'cem-element',
                registrationIdentity: 'sha256:button-v1',
            },
        });

        expect(result).toEqual({
            action: 'reuse-inherited',
            diagnostics: [],
        });
    });

    it('reuses an identical same-scope registration only with detached-owner evidence', () => {
        expect(analyzeDeclarationRegistration({
            tag: 'cem-button', registrationIdentity: 'button-v1',
            sameScope: { registrationIdentity: 'button-v1' },
            sameScopeRemount: true,
            browser: { owner: 'cem-element', registrationIdentity: 'button-v1' },
        })).toEqual({ action: 'reuse-same-scope', diagnostics: [] });
    });

    it('keeps incompatible remounts and browser collisions fail-closed', () => {
        const base = {
            tag: 'cem-button', registrationIdentity: 'button-v1',
            sameScope: { registrationIdentity: 'button-v1' }, sameScopeRemount: true,
        };
        expect(codes(analyzeDeclarationRegistration({
            ...base, registrationIdentity: 'button-v2',
        }))).toEqual(['cem-element.registry_same_scope_duplicate']);
        expect(codes(analyzeDeclarationRegistration({
            ...base, browser: { owner: 'foreign' },
        }))).toEqual(['cem-element.browser_tag_collision']);
    });

    it('rejects incompatible inherited shadowing before browser mutation', () => {
        const result = analyzeDeclarationRegistration({
            tag: 'cem-button',
            registrationIdentity: 'sha256:button-v2',
            inherited: { registrationIdentity: 'sha256:button-v1' },
            browser: {
                owner: 'cem-element',
                registrationIdentity: 'sha256:button-v1',
            },
        });

        expect(result.action).toBe('reject');
        expect(codes(result)).toEqual(['cem-element.registry_inherited_collision']);
    });

    it.each(['legacy-custom-element', 'foreign'] as const)(
        'rejects a document-global browser tag owned by %s',
        (owner) => {
            const result = analyzeDeclarationRegistration({
                tag: 'cem-button',
                registrationIdentity: 'sha256:button-v1',
                browser: { owner },
            });

            expect(result.action).toBe('reject');
            expect(codes(result)).toEqual(['cem-element.browser_tag_collision']);
        },
    );

    it('reuses only the same CEM registration identity across runtime instances', () => {
        expect(
            analyzeDeclarationRegistration({
                tag: 'cem-button',
                registrationIdentity: 'sha256:button-v1',
                browser: {
                    owner: 'cem-element',
                    registrationIdentity: 'sha256:button-v1',
                },
            }),
        ).toEqual({
            action: 'reuse-browser-tag',
            diagnostics: [],
        });

        const incompatible = analyzeDeclarationRegistration({
            tag: 'cem-button',
            registrationIdentity: 'sha256:button-v2',
            browser: {
                owner: 'cem-element',
                registrationIdentity: 'sha256:button-v1',
            },
        });
        expect(incompatible.action).toBe('reject');
        expect(codes(incompatible)).toEqual(['cem-element.browser_tag_collision']);
    });
});

function codes(result: { diagnostics: Array<{ code: string }> }): string[] {
    return result.diagnostics.map((diagnostic) => diagnostic.code);
}
