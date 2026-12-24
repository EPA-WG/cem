# Shared child scope and bounded loader fixture

**Fixture passed.** See the subsequent [runtime verification](registry-loader-adoption.md).
Two runtimes in the same module graph share a child scope when they use
the same parent scope object and named registry element. A live second
declaration in that scope receives the same duplicate diagnostic as a page
duplicate. Distinct logical roots keep separate scopes.

The [Playwright override](../../../tools/cem-components/registry-loader-fixture.mjs)
changes the loader and style ownership responses in memory. It records
registry ancestry with weak element references, checks the effective
declaration before binding an alias and checks the incoming boundary
again after asynchronous loading. A live accepted owner establishes
named visibility. The original declaration retains the compiled source,
constructor and processing scope. See the [design review](registry-loader-review.md).

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 130 candidate documents
and 16 fresh package controls using the same five saved npm archives.
The first three suites reuse scenarios from earlier captures. The
additional controls compare both versions in fresh documents.

| [Admission](registry-admission-review.md) across both browsers | Saved package | Fixture |
| --- | ---: | ---: |
| Matching claims refused across DOM boundaries | 10/40 | 40/40 |
| Conflicting identities refused | 12/12 | 12/12 |
| Live duplicates refused under the shared scope rule | 6/8 | 8/8 |
| Compatible same-boundary aliases admitted in distinct scopes | 8/8 | 8/8 |

The two new duplicate refusals are shared-root registrations in the
same named container. The audit checked binding, host lookup, rendering,
style ownership and constructor identity. A parent declaration can
remain visible to descendants even when a new claim there is refused.

- **24 [remount](registry-remount-review.md) documents.** Fresh hosts
  rendered after all eight named replacements, up from zero in the
  package. All eight original reconnects and eight page controls passed.
  The original style node transferred between owners and detached after
  the last removal. Across five common phases per case, all 120 fresh
  in-bound host measurements matched the package's initial dimensions
  within 0.1 CSS px. The super-compact coupling zone stayed at zero.
- **22 [alias](registry-alias-review.md) documents.** The registration
  scope story passed in both browsers. All eight unscoped replacements
  succeeded with live duplicate rejection, style handoff and disposal
  intact. Moves, sibling claims and first aliases across page and named
  boundaries retained their exclusions.

## Additional controls

The [paired probes](../../../tools/cem-components/registry-loader-controls.mjs)
ran eight scenarios per browser.

- Inline and compiled `cem-text` paths showed the same package defect.
  The replacement held the style but the fresh host stayed blank in
  all four controls. The fixture rendered all four, preserved immediate
  lookup when ownership reversed and refused reconnect after disposal.
- Both untouched packages defined the tag when a delayed page declaration
  moved into a named registry before its source arrived. Both fixture
  runs recorded `cem-element.registry_unavailable` and left it undefined.
  These package failures remain open.
- A declaration reserved before first mount still blocked a duplicate.
  A different element reusing a registry name could not take ownership.
  A mismatched server registry receipt was rejected.
- Individual and bundle loading preserved the automatic icon and measured
  button sizes. Native Tab reached Before, Change theme and Save. The
  supplemental tooltip opened on Save, Escape dismissed it and Shift+Tab
  returned to Change theme. The authored help reference stayed intact.

## Reproduction and limits

Use the [saved package archives](icon-dependency-review.md) with their
SHA256SUMS manifest and the generated [compiled form](../../cem_ql/fixtures/component-application/compiled-form/README.md)
assets. From the repository root choose a fresh run name each time.

```sh
set -e
reports=dist/reports
saved="$reports/icon-dependencies-pack-01"
run=fresh
for group in admission remount alias; do
  node tools/cem-components/registry-loader-review.mjs "$reports/registry-loader-$group-$run" "$saved" "$group"
done
node tools/cem-components/registry-loader-controls.mjs "$reports/registry-loader-controls-$run" "$saved"
node tools/cem-components/registry-loader-report.mjs "$reports" "$run"
```

Local run `01` retains the raw captures, process logs, compiled inputs
and checksums. Firefox reported worker startup fallback in 51 candidate
documents and three fresh package controls. The [audit](../../../tools/cem-components/registry-loader-report.mjs)
passed and rejected ten individually altered copies of the evidence.
The earlier failure reports still reproduce with their original exits.

The override depends on exact package code and one module graph. The
[lifecycle checks](registry-lifecycle-review.md) cover synchronous upgrades,
failed definition rollback, changes to registry ancestry and server receipts.
The [SSR comparison](registry-ancestry-review.md) found a fixture that
avoids retained source records. The [filtered observer](registry-style-review.md)
cleared all four stale styles in the follow-up fixture. Multiple
module copies, general server resume, icon dependency acquisition and
recovery of previously refused hosts remain outside this result.
