# Pending icon and button dependencies

**Fixture only.** In 32 matched comparisons, Chromium 148.0.7778.96 and
Firefox 150.0.2 reproduced stale publications, cyclic waits and incomplete
rollback in the [source and authority fixture](icon-source-review.md).
The [lifecycle experiment](../../../tools/cem-components/icon-lifecycle-fixture.mjs)
passed all 32 comparisons. Both sides ran as Playwright response overrides
against identical saved packages. Production code and declarations stayed
unchanged.

## Pending reads

The [collector](../../../tools/cem-components/icon-lifecycle-review.mjs)
holds the first response after transport and before parsing. It records
the actual parsed-document promise for each request. On cancellation it
allows one second for settlement while the response is still held. Then
it releases the response, awaits the original parse and checks the final
registrations, constructors, dependency sets, styles and rendered glyphs.

| Across both engines | Earlier fixture | Lifecycle fixture |
| --- | --- | --- |
| Navigation and Theme share a button read, neither removed | Both roots registered | Both roots registered |
| Remove the first, second or both borrowers | All eight removed borrowers registered | All eight cancelled before release. Each survivor completed from the single shared read |
| Remove and immediately reinsert the button declaration, or change its source while the icon is pending | Four obsolete attempts registered | Four explicit retries finished before the old response returned. Constructor, style and glyph identities stayed unchanged afterward |
| Remove the queued second button after source selection | Two late duplicate diagnostics | Two early cancellations. The original button still registered |

Each explicit attempt has a generation shared with its detached dependency
descriptors. A filtered observer checks removal and declaration attribute
changes, including same-task reinsertion. Each borrower stops waiting
independently. When the last pending borrower cancels, the fixture evicts
only the matching promise. The old transport can still finish. These checks
cover pending page-root acquisition and explicit retry. They do not exercise
automatic reconnect after publication or network transport abort.

## Cycles and depth

The earlier fixture left all six cyclic cases pending at the four-second
watchdog. The new queue follows both child waits and same-tag predecessors.
Self-reference, a two-tag loop and two explicit roots waiting on each other
settled with `fixture.dependency_cycle` on every affected root. Neither
engine published any part of a cycle.

Both fixtures defined a valid two-edge chain leaf first. The earlier
fixture also accepted a three-edge chain. The experiment refused it twice
with `fixture.dependency_depth`, before reading the fourth source. The limit
comes from the [trial design](icon-dependency-design.md).

## Native definition failure

The collector throws a one-shot `NotSupportedError` at the native
`customElements.define` boundary for the icon, button or navigation
declaration. A fourth case fails navigation with Theme already using the
same button. Snapshots include provisional registration during the call,
failed settlement, same-node retry, rendered recovery and a deliberate
duplicate. This injection tests the loader's exception path. It does not
simulate an exception in the constructor of an upgraded host.

Both fixtures removed the failed registration and retained successfully
defined children. The earlier fixture left unwanted parent references in
six of eight cases. All eight same-node retries failed to acquire ownership.
A fresh declaration could register, leaving the leaked interests in place.

The experiment stages each verified relationship and commits its style
interest only after successful explicit definition or reuse. In all eight
cases the failed branch left no extra interest. All eight same-node retries
succeeded and all eight deliberate duplicates were refused. Theme retained
its original constructors, style nodes and glyph while navigation recovered.
Child failures kept the underlying `cem-element.browser_define_failed`
diagnostic separate from the root's `fixture.dependency_unavailable`.

## Regression evidence

- The [source audit](icon-source-review.md#matched-results) matched all
  66 cases against the saved original. The fixture refused 20 source
  conflicts, 24 invalid targets and 16 unauthorized paths. Six authorized
  paths succeeded. The original eight target and 14 authority failures remain.
- The [ownership audit](icon-acquisition-review.md#results) matched all
  32 pairs, including standalone loading, both arrival orders, shared roots
  and eight reversed completions. It retained 88 handles, 24 late first
  claims, 64 intentional duplicate refusals and 60 super-compact dimensions.
  The packed controls still recorded 68 startup diagnostics and 24 late refusals.
- The [lifecycle audit](../../../tools/cem-components/icon-lifecycle-report.mjs)
  rejected 18 altered copies. Under `dist/reports`, both
  `icon-lifecycle-guarded-01` and `icon-lifecycle-lifecycle-01` match their
  `02` repeats apart from the added parse-completion record. The latter runs
  explicitly await that parse. The regression captures are
  `icon-source-lifecycle-01` and `icon-acquisition-lifecycle-01`. The earlier
  [consumer](icon-dependency-review.md#reproduction) and
  [scope](icon-scope-review.md#reproduce) audits reproduced their exact
  logs and exit code 1. Preserve all raw failures separately.

**Next** — test scope disposal, registry changes, style handoff, last
release and remount in isolation. The pending-read checks do not establish
post-publication cleanup, SSR behavior or keyboard readiness with slow,
missing or denied dependencies. Stop before adopting a loading policy.

## Reproduction

Use fresh output directories and the [saved archives](registry-loader-adoption.md).

```sh
set -e
base=dist/reports
saved="$base/registry-adoption-02/archives"
run=fresh
for mode in guarded lifecycle; do
  node tools/cem-components/icon-lifecycle-review.mjs "$base/icon-lifecycle-$mode-$run" "$saved" "$mode"
done
node tools/cem-components/icon-lifecycle-report.mjs "$base/icon-lifecycle-guarded-$run" "$base/icon-lifecycle-lifecycle-$run"
for mode in original lifecycle; do
  node tools/cem-components/icon-source-review.mjs "$base/icon-source-$mode-$run" "$saved" "$mode"
done
node tools/cem-components/icon-source-report.mjs "$base/icon-source-original-$run" "$base/icon-source-lifecycle-$run" lifecycle
node tools/cem-components/icon-acquisition-review.mjs "$base/icon-acquisition-lifecycle-$run" "$saved" --lifecycle
node tools/cem-components/icon-acquisition-report.mjs "$base/icon-acquisition-lifecycle-$run"
```
