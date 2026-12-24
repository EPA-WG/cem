# Shared loader verification

The [registration contract](../../../docs/cem-element-design.md) now binds a
declaration to the document and the identities and names of all its registry
ancestors. Runtimes in one module graph share the child scope for the same
parent scope and container. A matching name alone grants no ownership.

An eligible replacement can supply named visibility and take over the same
managed style node. The constructor, compiled source and processing policy
stay with the original registration. Lookup checks the current DOM immediately.
Styles follow at mutation delivery, including changes to registry names and
registry receipts. Page definitions survive an owner gap while their entire
processing scope chain remains active.

## Permanent regressions

The [registration stories](../../cem-elements/src/lib/cem-elements.registration-scope.stories.ts)
exercise production code.

- `LiveNamedOwners` checks synchronous upgrade, shared-root duplicates, a
  refused first alias, an independent compatible alias, attribute changes,
  handoff, replacement and disposal. It checks style and rendered node identity.
- `PageAliasRemount` covers duplicates, replacement and gaps between owners.
  The first run exposed a lookup that survived disposal of the parent of an
  active child. The [registry check](../../cem-elements/src/lib/declaration-registry.ts)
  now checks the entire scope chain.
- `ExternalDeclarationMovedDuringLoad` refuses a page declaration moved into
  a named registry before its source arrives.

The [SSR template-module tests](../../cem_ql/tests/verify-ssr-template-modules.mjs)
use three registry levels in a page and an iframe. A valid adoption writes one
verified-source record. Replacing the grandparent with a same-named element
during the read or failing native definition writes none. Both refusals retain
the server nodes and markers. The loader rechecks authority around the source
read and verification, and publishes the record after successful registration
before stylesheet settlement.

## Built runtime comparison

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 174 documents with the new
loader and the other four saved packages. The local runners omitted fixture
module replacements. They compared each browser version, scenario and result
against the approved fixture and required no harness errors. Instrumentation
traces were separate. Of the 174 results, 168 matched exactly. Six retained
`cem-element.registry_unavailable` and changed only the message from
“Invalid declaration reconnect” to “The declaration registry changed before
reconnect”.

| Cases | Documents | Result |
| --- | ---: | --- |
| [Admission](registry-loader-fixture.md#results) | 68 | Refused 40 cross-boundary claims, 12 conflicts and 8 live duplicates. Admitted 8 compatible aliases. |
| Alias | 22 | Page remounts and scope exclusions matched. |
| Remount | 24 | All 8 named replacements, 8 reconnects and 8 page controls rendered. |
| [Additional controls](registry-loader-fixture.md#additional-controls) | 16 | Inline and compiled paths, pending loads, receipts, standalone and bundle navigation, tooltips and super-compact dimensions matched. |
| [Lifecycle](registry-style-review.md#lifecycle-comparison) | 38 | Ten inline cases cleared all four stale styles. Both valid SSR adoptions succeeded and 26 refusals wrote no verification records. |
| [Attribute changes](registry-style-review.md#attribute-only-checks) | 6 | All 94 steps matched, including restoration, handoff and disposal. |

Local captures are under `dist/reports/registry-adoption-01` and
`registry-adoption-02`. The second comparison used an isolated TypeScript
build to avoid replacing files under the hydration server. The final Nx
package matched all tested JavaScript byte for byte. Only two declaration
source maps differed. No package was published.

## Verification and limits

- `yarn nx run cem-elements:verify-package` and
  `yarn nx run cem-elements:test:ssr-canonical-hydration` passed, including
  108 of 108 canonical CLI hydration cases.
  The unit suite passed 904 tests after correcting a stale
  [capability expectation](../../cem-elements/src/lib/cem-elements.declaration-shape.spec.ts)
  for the existing `focus-reveal` capability. The focused Storybook runs
  passed 32 and 10 tests.
- The full hydration run preceded the final parent-disposal check. An earlier
  standalone run overlapped a rebuild and failed in the HTTP server. A later
  standalone run on the final build failed to import the local runtime in
  Chromium. Both the network-logged rerun and a clean standalone rerun
  passed in both browsers. The cause of that failed import remains open.
  Both failures are retained separately from successful runs.
- Earlier captures and audit outcomes remain intact, including the original
  package failures, Firefox worker fallback and the unsuccessful same-element
  retry after rollback. The filtered observer still visits tracked registrations
  per delivered batch. Large-document cost, separate module copies and DOM
  changes inside a successful native definition remain unverified.

The next decision is whether to design [dependency ownership](icon-scope-review.md)
for both icons and buttons. Preserve automatic standalone loading and resolved
source bases. Recovery of previously refused hosts is a separate question.
