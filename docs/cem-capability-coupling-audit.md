# Capability coupling audit — 2026-11-16

Baseline: `3080c117` on `develop`, plus the choice-control correction below.
Authority: [declarative UI principle](declarative-ui-principle.md). Framework
JavaScript is permitted; component-specific runtime dispatch is not.

## Scope and method

The original review covered all 24 entries in `CEM_DECLARATIVE_CAPABILITIES`,
including the 28 direct capability consumers and the two additional composed
consumers in the [59-component inventory](todo.md). Checked source imports, DOM
owner selection, retained payload discriminators, CSS writes and shared
normalization helpers.
There are no imports of component implementation code in these capability
modules. The table records the contract boundary, not a claim that every behavior
has been independently reverified in every browser. The 2026-12-04 reconciliation
adds `native-sort-action` and matches all 25 current registry entries.

A native element, role, owned `part`/`slot`, or explicit reusable attribute is a
generic contract. Exact component tags and private presentation classes used to
select behavior are coupling. Generated ID prefixes, diagnostics and documented
event names are not element discriminators. For example, `host-view.ts` forwards
the `cem-tab` event's value; it does not select a `cem-tab` element. The
`cem-source-*` CSS Highlight names are a shared syntax-role protocol, not a
source-editor tag or class lookup. The range input's legacy
`data-cem-slider-thumb` alias is an explicit payload attribute; its preferred
contract is the native input's `slot`.

## Results

Source paths below are under
[`packages/cem-elements/src/lib`](../packages/cem-elements/src/lib/).
All 25 boundaries in the reconciled inventory now use generic contracts. The six
retained-payload readers have migrated to declaration metadata, including the
recursive tree reader. The checkpoints below update the 2026-11-16 baseline.
The combined regression and Chromium/Firefox delivery pass below closes the
capability audit item in [TODO](todo.md). This inventory result is not a
whole-stack coupling or accessibility claim.

| Capability / source | Boundary reviewed | Result |
| --- | --- | --- |
| [live-preview](../packages/cem-elements/src/lib/live-preview-capability.ts) | Owned iframe/root parts, sandbox policy, retained preview service and explicit resource envelope | Generic |
| [progress-status](../packages/cem-elements/src/lib/progress-status-capability.ts) | Numeric progress attributes and derived slices | Generic |
| [disclosure-panel](../packages/cem-elements/src/lib/disclosure-panel-capability.ts) | Native button, heading/panel/root parts and ARIA relationships | Generic |
| [sort-action](../packages/cem-elements/src/lib/sort-action-capability.ts) | Native button, columnheader role and nearest table/grid ownership | Generic; native-table composition completed under MW-05 |
| [native-sort-action](../packages/cem-elements/src/lib/sort-action-capability.ts) | Owned native table/header buttons, explicit sort-key attribute, ARIA direction and execution-epoch admission | Generic; added to inventory 2026-12-04 |
| [pagination](../packages/cem-elements/src/lib/pagination-capability.ts) | Native nav/button/select owners, range-action and page-size parts | Generic |
| [native-list](../packages/cem-elements/src/lib/native-list-capability.ts) | Native select/ul output; declaration-owned flat item vocabulary | **Payload coupling removed** (2026-12-04) |
| [navigation-landmark](../packages/cem-elements/src/lib/navigation-landmark-capability.ts) | Direct native nav/link/button owners, content part and disabled semantics | Generic |
| [tab-panels](../packages/cem-elements/src/lib/tab-panels-capability.ts) | Native buttons, list/panel parts; declaration-owned flat item vocabulary | **Payload coupling removed** (2026-12-04) |
| [workflow-panels](../packages/cem-elements/src/lib/workflow-panels-capability.ts) | Native buttons, steps/panels parts; declaration-owned flat item vocabulary | **Payload coupling removed** (2026-12-04) |
| [tree-view](../packages/cem-elements/src/lib/tree-view-capability.ts) | Native node buttons/tree roles; declaration-owned recursive item vocabulary | **Payload coupling removed** (2026-12-04) |
| [plaintext-editor](../packages/cem-elements/src/lib/plaintext-editor-capability.ts) | Native contenteditable textbox, Selection/Range, CSS Highlights and syntax roles | Generic |
| [time-input](../packages/cem-elements/src/lib/time-input-capability.ts) | Native input/button slots and popover; declaration-owned flat item vocabulary | **Payload coupling removed** (2026-12-04) |
| [range-input](../packages/cem-elements/src/lib/range-input-capability.ts) | Native range inputs, thumb slots, bounds and dimensionless thumb-position geometry | Generic; legacy attribute alias recorded above |
| [calendar-input](../packages/cem-elements/src/lib/calendar-input-capability.ts) | Native input/button slots, dialog/grid and date arithmetic | Generic |
| [editable-choice](../packages/cem-elements/src/lib/editable-choice-capability.ts) | Native input/combobox and option parts; declaration-owned item/group vocabulary | **Payload coupling removed** (2026-12-04) |
| [checkable-control](../packages/cem-elements/src/lib/checkable-control.ts) | Native checkbox indeterminate property, native radio/form semantics and control part | Generic |
| [suggestions](../packages/cem-elements/src/lib/suggestions-capability.ts) | Native datalist/editor references, retained source/provider and placement contracts | Generic |
| [native-surface](../packages/cem-elements/src/lib/native-surface.ts) | Native dialog/popover, standard dialog/tooltip roles, preparation/focus/resource policies | Generic; surface kind is a role policy, not component-tag dispatch |
| [form-control](../packages/cem-elements/src/lib/form-control-capability.ts) | Owned native input/textarea, FACE, validation, editing and datalist claims | Generic |
| [popup](../packages/cem-elements/src/lib/popup-capability.ts) | Native invoker/popup binding, base/popup parts and typed references | Generic |
| [action-control](../packages/cem-elements/src/lib/action-control-capability.ts) | Native button/link, control part and submenu slot | Generic |
| [action-command](../packages/cem-elements/src/lib/action-command-capability.ts) | Native invoker/target routes, control/surface parts and retained task invocation | Generic |
| [composite-menu](../packages/cem-elements/src/lib/composite-menu-capability.ts) | Composite parts, native buttons/links, submenu slot/parent references and shared popover binding | Generic |
| [choice-select](../packages/cem-elements/src/lib/choice-select-capability.ts) | FACE and choice semantics; private classes, `cem-radio` queries and theme-based inline height removed | **DOM and payload coupling removed** (2026-12-04) |

## Choice-control correction

`choice-select` now finds one owned `part="control"`, either directly on the
host or directly inside its `part="root"`. Dropdown activation checks containment
by that owner. Adaptive radio focus uses actual native `input[type="radio"]`
checked/disabled state inside that control, independent of any wrapper tag.
When inputs are not materialized yet, focus follows the original owned item
renders, checks the current lifecycle and retains any newer outside destination.

Listbox geometry projects only the normalized dimensionless
`--_cem-choice-visible-rows` count. The declaration computes block size using
the existing theme-owned `--cem-list-row-height`; framework JavaScript no longer
contains that visual token or writes a component-specific block size. This is
runtime state, not a new theme token or a component-local default. The generic
capability's behavior identity is renewed to `cem-elements-choice-select-v3`.

The independent framework fixtures rename both the host and radio tags and all
private classes, retain the production declaration's parts, and run worker and
fallback paths. They exercise trusted activation, keyboard selection, validation,
FACE/reset, inherited row-height geometry, mode-change focus and scope teardown.
The existing wrapper-validation fixtures and the framework's source-loaded form
example use `part="control"` as well.

## Verification

The four new independent choice stories first fail on the original class/tag
lookups. They now pass in worker and fallback modes, including newer outside
focus and reconnects. All 20 canonical select stories and both wrapper-validation
stories pass; the source-loaded form story passes all five authored examples.
All 27 declaration-identity/form-source unit tests and four selected choice/form
checkpoint stories pass. Runtime build/typecheck/lint/package and component
architecture/style/state/catalog/playground/bundle/package gates pass. Lint has
existing warnings. No timeout or worker-budget changes were made.

The focused delivery gate is
`yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --args='--choices-only'`.
It reuses the property, gallery and bundle checks and additionally verifies
row-count ownership and forced-color geometry/focus. Source, isolated package
archives and bundled pages pass in Chromium 148.0.7778.96 and Firefox 150.0.2.
Focus-ring assertions use actual Tab entry rather than assuming that a modifier
key after programmatic focus changes the browser's focus-visible modality.
The completed checklist is in [TODO](todo.md).

## Reader migration status

The six-reader inventory—[choice-options](../packages/cem-elements/src/lib/choice-options.ts),
time-input, native-list, tab-panels, workflow-panels and tree-view—now consumes the
[versioned retained-payload contract](cem-retained-payload-contract.md), available
before first model normalization in source and compiled declarations. Components
own the vocabulary; readers retain their grammar, native option compatibility,
topology and source/recovery boundaries. Classification grants no DOM ownership,
source lease or recovery authority. Per-reader acceptance and the completed
combined delivery verification are recorded below.

## Guidance and limits

The `web-components` guide informed the native-owner review: “wrap the real
`<button>` rather than re-implementing it.” CEM intentionally uses light DOM;
the guide's Shadow DOM recommendations do not change the repository's normative
architecture. No new shadow tree, custom native-input replacement, component
JavaScript or component callback registry was introduced.

The audit does not establish that every application entry point or every runtime
helper is free of coupling. Physical assistive-technology acceptance and the
separate browser/device acceptance matrix remain open.

## Native-list reader migration — 2026-12-04

The reader consumes `context.payloadContract` through the shared retained-name
classifier. The canonical XHTML declaration owns the legacy and native option
names (including explicit XHTML namespaces); framework code contains neither
component name. Renamed declarations can choose their own vocabulary. Only direct,
value-bearing items enter the existing option model. Selection, presence flags,
source nodes/keys, native controls and passive list behavior retain their owners.
Missing/grouped/recursive metadata is refused by this flat reader. Behavior
identity is v2, so checkpoints cannot silently adopt the old reader semantics.
The recovery fixture now carries original declaration metadata when recreating
anonymous declarations. Verification is recorded in `docs/todo.md`. Recovery
acceptance now passes after the 2026-12-04 native inventory repair: the collector
emitted `resource-catalogs` but the required manifests omitted it. Both manifests
now require that live-root registry, and catalog mutations use `NativeRegistry`.
All four retained action/list stories pass across 14 worker/fallback scenarios,
including repeated recovery and stale/coverage refusals. Source and isolated-
package playground delivery passed in the reader migration; the fresh runtime
package passes verification with the repaired native WASM. The markup package
size/export blocker, native admission audit and isolated module-load retry
fixture are now resolved; remaining work is recorded in `docs/todo.md`.


## Choice and time reader migration — 2026-12-04

`choice-options.ts` now classifies the original retained names using declaration
metadata for both choice-select and editable-choice. Canonical declarations own
the legacy/native names and explicit XHTML variants. One vocabulary is accepted
per payload, including group children; custom values, duplicate identities,
interactive descendants and group labels keep their authoring checks. Native
HTML option value fallback and original rich child nodes are preserved.
`time-input` uses a flat contract for its authored choices, preserving native
owner validation, generated choices and time bounds. Behavior identities are
choice-select v4, editable-choice v2 and time-input v2.

The anonymous form/recovery fixtures retain original declaration headers.
Renamed-vocabulary worker/fallback stories exercise canonical select, autocomplete
and timepicker declarations, forged instance metadata and reconnects. Native
form, keyboard, IME and recovery verification is recorded in `docs/todo.md`.
The subsequent tab, workflow and tree migrations complete the reader inventory; the passive
SSR readiness limitation remains explicit in the retained-payload contract.


## Tab reader migration — 2026-12-04

The tab reader classifies direct retained item names against its declaration's
flat contract. Canonical XHTML owns the implicit/explicit-XHTML `cem-tab` names;
renamed declarations need no framework tag branch. Strict whole-payload grammar,
trimmed unique values, required labels, disabled presence, original panel
children and stable IDs remain intact. Behavior identity is v2. Anonymous widget
checkpoint/recovery fixtures copy the original declaration metadata. Verification
is recorded in `docs/todo.md`; the workflow/tree migrations below complete
the reader work.


## Workflow reader migration — 2026-12-04

The workflow reader now classifies direct retained names using a required flat
contract. Canonical XHTML owns the `cem-step` aliases; renamed/namespaced steps
need no component branch. Strict grammar, unique trimmed identities, labels,
original children and all five workflow presence flags remain intact. Behavior
identity is v2. Worker/fallback lifecycle checks include renamed steps; canonical
stories retain linear, optional, invalid and editable progression checks. A
checkpoint fixture confirms the existing unsupported-capture refusal without
losing the panel draft. The tree migration below completes the component-aware reader inventory.


## Tree reader migration — 2026-12-04

The recursive reader classifies all levels against the declaration contract;
canonical XHTML owns the legacy and explicit-XHTML item aliases. It preserves
parent links, sibling metadata, flat traversal order, stable IDs and presence
flags, with whole-tree refusal for malformed descendants or duplicate values.
Behavior identity is v2. Canonical and renamed-item lifecycle stories cover
worker/fallback paths, focus recovery, retained selection and reconnects. Widget
checkpoint fixtures retain source metadata for fresh-runtime recovery. Detailed
verification is recorded in `docs/todo.md`; no component JavaScript or styling
was added, and the passive SSR readiness boundary remains unchanged.


## Combined reader verification — 2026-12-04

The audit table matches all 25 current `CEM_DECLARATIVE_CAPABILITIES` entries.
The added `native-sort-action` boundary uses owned native table/header buttons,
an explicit reusable sort-key attribute, ARIA state and execution-epoch admission.
Its instance-island marker is a framework ownership boundary. The reader scan
finds only generated ID prefixes and documented event names, with no remaining
component-tag payload predicates. Framework `cem-interaction` descriptors and
`cem-application` scope ownership are not component dispatch.

The uncached combined regression passes 84 unit tests in eight files, 97 browser
stories in 14 files and 12 selected checkpoint/recovery stories. Browser stories
use the established four-worker setting; deadlines and assertions are unchanged.
The recovery group covers supported resume, stale/coverage refusals and explicit
unsupported workflow capture. Workflow recovery and annotated passive SSR remain
unsupported; this work does not extend their authority or readiness profiles.

The reusable delivery command is:

```sh
yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --skipNxCache -- --retained-readers-only --browser=chromium
```

Use `--browser=firefox` for the second browser. The mode reuses select,
navigation/content, autocomplete and time/range checks against source pages and
isolated package archives, including canonical bundle loading. Both complete
passes succeeded in Chromium 148.0.7778.96 and Firefox 150.0.2. Focused script
ESLint passes. Local run logs are under
`dist/reports/retained-reader-closure-2026-12-04/`.
