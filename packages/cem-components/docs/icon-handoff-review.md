# Icon dependency release and remount

**Fixture only.** Chromium 148.0.7778.96 and Firefox 150.0.2 each ran 17
scenarios in fresh documents on the same five saved archives. The
[handoff fixture](../../../tools/cem-components/icon-handoff-fixture.mjs)
passed all 34 comparisons against the [pending acquisition fixture](icon-lifecycle-review.md).
Production declarations, loader, styles and package contents stayed unchanged.

## Owners and style placement

The [collector](../../../tools/cem-components/icon-handoff-review.mjs)
records the current explicit placement owner, actual dependency sets,
constructors, managed style nodes and keys, document order and glyph identity.
It keeps references to removed styles to distinguish detachment from leaving
a node inside a disconnected declaration. Each snapshot must remain stable
across two animation frames. Registration and reconnect calls are explicit.

| Scenario across both engines | Earlier fixture | Handoff fixture |
| --- | --- | --- |
| Last release and repeated reconnect in 14 owner sequences | All 14 retained dependency handles after the last release | All 14 detached both styles and released every handle. Reconnect restored the original nodes and acquired each needed edge once |
| Detached reservation before first mount | Acquired an icon handle while detached | Reserved the explicit slot with zero active interests and refused a duplicate |
| Navigation and Theme share a button | Removing navigation left its handle behind | Theme kept the same styles and the button kept one icon interest |
| Early, late or replacement explicit button | Style placement changed while interests accumulated | Explicit ownership took priority. The original rejoined after replacement without a second icon interest |
| Independent explicit icon | Stale button interest remained | The icon kept its style after the last button disappeared and released it on removal |

The [audit](../../../tools/cem-components/icon-handoff-report.mjs) matched
each observed change in the active sets to exactly one acquisition or release
event, including 66 releases across 186 candidate checkpoints. All six
deliberate duplicates were refused, covering reserved and live claims.

The earlier fixture reversed the two styles at 30 checkpoints where both
were mounted together. The document observer can visit the icon before the
button. The experiment restores the observed button-then-icon order after
reconciliation when the two styles share an anchor. Separate explicit
owners retain their own DOM positions. This checks the two managed styles
used by the rendered button. It establishes no general cascade policy for
other declarations.

## Scope, registry and authority

- Disposing the shared page scope released both roots and the transitive
  icon interest. The browser retained its constructors. Reconnecting an
  accepted declaration still failed with `cem-element.scope_disposed`.
- Adding a registry ancestor, moving into another registry or changing the
  captured registry receipt removed eligibility. Restoring the original
  boundary allowed a single reacquisition. With Theme still eligible,
  its styles stayed in place while navigation regained its handle.
- Moving the page declaration into an ungranted application or revoking
  an application's grant exposed four cases where the earlier fixture
  continued placing styles. The experiment checks the initiating owner's
  original authority on reconciliation and reconnect. Revocation also
  triggers reconciliation. Each granted run used three credential-free
  requests and no further application reads on refused reconnect.
- Pending disposal, registry insertion and receipt changes settled all
  six attempts before the held icon response returned. The earlier fixture
  raised six exceptions after release and published the icon in the four
  registry cases. The new fixture left no definition or interest after
  parsing the late response. Four explicit retries succeeded after restoring
  the boundary. Disposed scopes were never reused.

The trial starts with page-root declarations. It tests losing that boundary
and restoring it. Initial acquisition inside a named registry, verification
of SSR metadata, compiled declarations, general policy for stored grants
and garbage collection remain outside the experiment.

## Retained evidence

The raw runs under `dist/reports` are `icon-handoff-lifecycle-02` and
`icon-handoff-handoff-02`. The first 30 JSON captures on each side match
the corresponding `01` files byte for byte. The expanded runs added
replacement while borrowed and registry loss with a surviving peer.
The first audit assumed navigation would reclaim placement when restored.
Both engines showed that Theme remained the first live borrower because
navigation rejoined last. The audit now checks that outcome and the restored
handle. Its original assertion and exit 1 remain in
`icon-handoff-handoff-02-process/initial-*`. The audit rejected 21 altered
copies of the evidence.

The following reruns matched the prior audit totals exactly.

| Capture under `dist/reports` | Results |
| --- | --- |
| `icon-lifecycle-handoff-01` | 32 [pending and rollback pairs](icon-lifecycle-review.md#regression-evidence), including 14 cancellations, six cycles, two depth refusals and eight successful retries |
| `icon-source-handoff-01` | 66 [source and authority pairs](icon-source-review.md#matched-results), including 60 refusals and six permitted paths |
| `icon-acquisition-handoff-01` | 32 [compatible pairs](icon-acquisition-review.md#results), including standalone loading, 24 late first claims, 64 deliberate duplicate refusals and 60 super-compact measurements |

The earlier eight invalid-target and 14 authority failures, 68 packed
startup diagnostics and 24 packed late refusals remain separate. Both
[consumer audits](icon-dependency-review.md#reproduction) and the
[scope audit](icon-scope-review.md#reproduce) retained exit 1 and exact logs.

**Next** — compare slow, missing and denied dependencies with the packed
controls. Measure first usable native focus, keyboard activation and
standalone fallback. Stop for a loading-policy decision before adoption.

## Reproduction

Use fresh directories with the [saved packages](registry-loader-adoption.md).
The regression commands reuse the original source and lifecycle controls.

```sh
set -e
base=dist/reports
saved="$base/registry-adoption-02/archives"
run=fresh
for mode in lifecycle handoff; do
  node tools/cem-components/icon-handoff-review.mjs "$base/icon-handoff-$mode-$run" "$saved" "$mode"
done
node tools/cem-components/icon-handoff-report.mjs "$base/icon-handoff-lifecycle-$run" "$base/icon-handoff-handoff-$run"
node tools/cem-components/icon-lifecycle-review.mjs "$base/icon-lifecycle-handoff-$run" "$saved" handoff
node tools/cem-components/icon-lifecycle-report.mjs "$base/icon-lifecycle-guarded-02" "$base/icon-lifecycle-handoff-$run" handoff
node tools/cem-components/icon-source-review.mjs "$base/icon-source-handoff-$run" "$saved" handoff
node tools/cem-components/icon-source-report.mjs "$base/icon-source-original-01" "$base/icon-source-handoff-$run" handoff
node tools/cem-components/icon-acquisition-review.mjs "$base/icon-acquisition-handoff-$run" "$saved" --handoff
node tools/cem-components/icon-acquisition-report.mjs "$base/icon-acquisition-handoff-$run"
```
