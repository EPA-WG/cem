# Icon and button dependency source checks

**Fixture only.** The first [acquisition experiment](icon-acquisition-review.md)
already rejected conflicting source bases. It accepted eight invalid targets
and fourteen requests that lacked current read authority. The
[guarded fixture](../../../tools/cem-components/icon-source-fixture.mjs)
refused all 60 negative cases and accepted all six permitted controls.
These findings describe two experimental loaders. Production declarations,
runtime code and package contents stayed unchanged.

## Matched results

Chromium 148.0.7778.96 and Firefox 150.0.2 each ran 33 scenarios in both
fixtures. The [collector](../../../tools/cem-components/icon-source-review.mjs)
served the same five saved archives locally in 132 fresh documents.

| Expected result across both browsers | Original fixture | Guarded fixture |
| --- | ---: | ---: |
| Refuse matching bytes under a different effective base | 16/16 | 16/16 |
| Refuse the same button base with a different outgoing icon URL | 4/4 | 4/4 |
| Refuse invalid target selection | 16/24 | 24/24 |
| Refuse missing, insufficient or revoked application authority | 2/16 | 16/16 |
| Accept the complete authorized path | 6/6 | 6/6 |

**Source identity.** Both tags were tested with the mirror on either the
explicit or automatic side, in both arrival orders. A second comparison
kept the button's effective base through `xml:base` and changed only its
relative icon request. The [audit](../../../tools/cem-components/icon-source-report.mjs)
checks the requester's outgoing URL and the selected provider bases and
edges. Identical template content cannot substitute for those checks.

**Target selection.** Each provider was tested with a missing or ambiguous
ID, mismatched owner tag, wrong wrapper, wrong template type and wrong
fragment. The original fixture accepted a `section` carrying the expected
tag attribute and a `text/plain` template. The guard requires the selected
CEM-ML template to belong directly to the matching `cem-element`.

## Read authority

The experiment used a real application network grant with exact local
paths and GET permission. The collector recorded source fetches and
authorized transport calls separately. The [original fixture](../../../tools/cem-components/icon-acquisition-fixture.mjs)
used detached request descriptors. They lacked the initiating application's
DOM ancestry. A dependency could use the page transport or its source cache,
and reusing a button could skip checking its icon entirely.

The guarded version pins the [network lease](../../cem-elements/src/lib/application-resources.ts)
on the connected requester, carries it through both levels and checks it
again before publication. It uses the [application transport](../../cem-elements/src/lib/http-resource-transport.ts)
for each read. When borrowing a provider it also verifies the retained
downstream dependency without acquiring another handle.

- Both versions rejected a root with no grant. Only the guard refused a
  missing permission for the icon, the intermediate button or the second
  hop from navigation through the button to the icon.
- A page-cached icon, a preexisting button and an explicit bundle owner
  joining an automatically acquired button each required their own current
  authorization. A denied path produced no transport call or fallback
  fetch in the guarded run.
- Revocation after reading the icon and before registration left no new
  constructor, owner or style. Permitted navigation, borrowing and late
  explicit registration succeeded with credentials omitted at each hop.

For every guarded refusal the before and after snapshots matched. No new
handle or publication was recorded and the observer saw no managed style
insertion or removal. In 26 cases an existing provider retained its
constructor, compiled registration, live glyph and original style nodes.
Refusal diagnostics and the previous fixture's rejected promises are
preserved separately.

## Compatibility and evidence

The [compatible comparison](icon-acquisition-review.md#results) ran again
with the guarded fixture and unchanged packed controls. All 32 pairs
passed, including individual and bundled standalone loading, shared roots
and eight reversed completions. The fixture accepted 24 late first explicit
claims, rejected 64 deliberate duplicates and preserved all 60 measured
super-compact dimensions. The packed controls retained their 68 startup
diagnostics and 24 late refusals.

Local captures under `dist/reports` include `icon-source-pilot-01`,
`icon-source-original-01`, `icon-source-guarded-01` and
`icon-acquisition-source-01`. The initial pilot used path-only seed URLs.
The matched runs used absolute URLs to exercise the same cache key as the
automatic read. The audit rejected 14 altered copies. Both earlier
[consumer reports](icon-dependency-review.md#reproduction) and the
[scope report](icon-scope-review.md#reproduce) reproduced their original
exit code 1 and exact logs. Earlier timing and navigation failures stay open.

The [lifecycle follow-up](icon-lifecycle-review.md) tested pending
cancellation, stale completion, cycles and native definition rollback.
The [handoff follow-up](icon-handoff-review.md) tested disposal, last
release and remount. The source comparison covers a
fixed acyclic page-root graph. It does not establish production application
admission, SSR, compiled declarations or native keyboard behavior during
a delayed or failed icon load. Stop before adopting a loading policy.

## Reproduction

Use fresh output directories and the archived packages from the
[shared loader verification](registry-loader-adoption.md).

```sh
set -e
base=dist/reports
saved="$base/registry-adoption-02/archives"
run=fresh
for mode in original guarded; do
  node tools/cem-components/icon-source-review.mjs "$base/icon-source-$mode-$run" "$saved" "$mode"
done
node tools/cem-components/icon-source-report.mjs "$base/icon-source-original-$run" "$base/icon-source-guarded-$run"
node tools/cem-components/icon-acquisition-review.mjs "$base/icon-acquisition-source-$run" "$saved" --guarded
node tools/cem-components/icon-acquisition-report.mjs "$base/icon-acquisition-source-$run"
```
