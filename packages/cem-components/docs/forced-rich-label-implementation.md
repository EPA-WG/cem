# Guarded forced-color reset and rich-select repair

Reviewed 2026-12-13. Implements the
[approved bounded exception](forced-rich-label-compiler-investigation.md).

## Compiler behavior

The native compiler admits exactly the complete unique important reset bundle
(`color: inherit`, `background-color: transparent`, `background-image: none`)
in declaration/private and shared scopes beneath a locally proven exact
`@media (forced-colors: active)` guard. Any extra important property, duplicate,
missing member or different value denies the bundle. Ordinary declarations
retain their existing treatment.

Recognition uses retained media/component nodes, decoded identifiers and typed
punctuation. Comments and identifier escapes work without reparsing CSS strings.
Permission follows only the guarded subtree. It does not leak to sibling rules
or imported sheets; an import's media condition alone grants no permission.
Imported rules need their own local exact guard.

Instance mode, context-free declaration/rule/group helpers and keyframes continue
to suppress importance. Existing selector ceilings, ID/duplicate-selector checks,
scope boundaries, recovery checks and source diagnostics remain in force. The
compiled stylesheet cache revision advances to version 2; owner identity remains
stable, while an old compiled result cannot satisfy the new cache key.

The existing legacy JavaScript `scopeCssText` facade remains conservative. The
default browser runtime uses the native retained compiler; the production check
must inspect that emitted stylesheet rather than inject a candidate or rely on
the legacy facade.

## Canonical select

Enabled active options use the existing canonical Native foreground/background
endpoints with the approved narrow `forced-color-adjust: none` treatment. Rich
descendants inherit the active foreground and clear decorative backgrounds using
the admitted bundle. Disabled options are excluded. Committed-selection outlines,
ordinary-mode styles, densities, native selection and tooltip behavior remain.

Explicit inline-important and user-origin overrides retain their native
precedence. These cases are intentionally separate from ordinary inline rich
colors and gradients; no styles or projected content are stripped.

## Verification and evidence

Evidence directory: `dist/reports/forced-label-implementation-01/`.

The new positive admission and nested-run tests fail against the original
compiler (`native-before.log`), while denial checks already pass. The final
implementation passes 100 focused native integration tests plus the malformed-tree
unit test. Cases include private/shared/instance import closures, escaped names,
incomplete or extra-property bundles, negated/OR/comma media conditions, sibling
isolation, keyframes, context-free denial, source ranges and the cache revision.

The browser probe's `--compiled-rich` mode does not install candidate CSS. It
requires all three important declarations in the installed native select scope,
checks the Native pair, and compares initial geometry and ordinary paint with
retained pre-repair evidence. It exercises rich colored/gradient labels in both
densities, disabled rows, native form participation and explicit-important
precedence. All eight production profiles pass: Chromium and Firefox, light and
dark preferences, forced colors and ordinary paint. Each profile checks normal
and super-compact density, inherited public-token overrides and native input
identity/selection. Initial geometry and ordinary paint match the retained
pre-repair evidence. Light Chromium/Firefox and dark Chromium screenshots were
also inspected for readable rich labels.

The `cem_ql:build:wasm`, `cem-elements:build` and
`@epa-wg/cem-components:verify-declarative` Nx gates pass. The focused
`cem-elements:test packages/cem-components/src/components/cem-select/cem-select.stories.ts`
run passes all 21 stories. The final style gate completes its audit after all
build dependencies pass: its nine unit tests pass, but the audit retains the same
five existing findings in unchanged `demo.css` and `src/styles.css` (the 1200px
breakpoint, chip binding, two tabs findings and expansion binding). The observed
exit and full errors are retained in `final-style-contract/`; this is not a full
style-contract pass.

The first style-gate shell returned exit 143 without independent child-process
attribution. Its separately observed retry exited 130 after a markup-WASM size
failure, before the style audit: 26,219,715 bytes exceeded the strict 26,214,400-byte
limit by 5,315 bytes. Both attempts are retained. The previous optimization report
recorded 26,202,237 bytes, but a report alone is not a matched-source attribution.
A bounded refactor shares the new retained-tree lookups through non-inlined
helpers, preserving admission behavior and the original size/export policy;
the first refactor produced 26,218,107 bytes (still 3,707 bytes over the limit).
That observed failure is retained in `markup-size-refactor/`. The final refactor
moves the non-inlining boundary to the existing shared CSS `named`/`attribute`
helpers, avoiding duplicate lookup code across emitters without changing their
behavior. Both final builds pass with unchanged public import/export descriptors:
markup 26,195,226 bytes (19,174 bytes below the strict limit), runtime 24,901,479
bytes. No capabilities, exports, optimizer policy or budget were removed or relaxed.
The final native run adds the four CSS-resource tests (100 integration checks plus
one malformed-tree unit check), and all eight `final-*` production browser profiles
pass again against the rebuilt and packaged runtime. Earlier runs remain separate.

All 1,289 retained chooser/compiler-investigation files and the separate 543
historical manifest inputs retain their hashes. These sets are separate evidence
inventories, not an additive count of unique conditions.

Earlier raw failures, incomplete-assertion runs and candidate-only evidence stay
in their original directories. Real OS forced palettes remain separate from
browser emulation; Firefox's requested dark profile has historically kept a
light forced Canvas.

## Next scope

Extend the separate chooser prototype to readonly/disabled time states, invalid
drafts, custom/disabled options and native form constraints. Keep the independent
five existing demo/global style-gate findings open. Do not rerun completed family
matrices without a relevant change or unresolved failure.
