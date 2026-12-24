# Filtered registry style observation

**All four stale styles cleared in the fixture.** Chromium 148.0.7778.96
and Firefox 150.0.2 removed the declaration style after an ancestor
rename or registry receipt removal, before a new host was inserted.
Production code and the [original failure captures](registry-lifecycle-review.md#registry-changes-and-style-handoff)
remain unchanged.

The [response override](../../../tools/cem-components/registry-style-fixture.mjs)
extends the existing document observer in the [SSR commit fixture](registry-ancestry-review.md#when-to-publish-verification).
It keeps child-list and subtree observation and filters attribute changes
to `data-cem-registry` and `data-cem-ssr-registry`. The same ownership
code chooses a live eligible declaration. Lookup responds synchronously.
The style can remain in place until mutation delivery.

## Lifecycle comparison

The [collector](../../../tools/cem-components/registry-lifecycle-review.mjs)
ran 38 pairs of fresh documents using the same five saved npm archives
and CLI-generated SSR markup. All 38 package controls matched the
previous run. Of the 38 fixture captures, 34 were identical. The only
differences in the other four were the observations after two animation
frames, before inserting a host.

| Observation in each affected document | Previous fixture | Filtered fixture |
| --- | --- | --- |
| Original style connected | Yes | No |
| Declaration styles in document | 1 | 0 |
| Existing text color | `rgb(1, 2, 3)` | `rgb(0, 16, 16)` |

The ten inline pairs preserved duplicate rejection, rollback, handoff
and super-compact measurements. The 28 SSR pairs retained both valid
adoptions and all 26 refusals with zero verification writes on refusal.
The old inline audit still exits 1 with the four stale styles. The new
inline audit exits 0. Firefox worker fallback warnings and the failed
same-element retry observation remain in the evidence.

## Attribute-only checks

A separate [instrumented comparison](../../../tools/cem-components/registry-style-review.mjs)
kept the rendered host and declarations in place. Each browser ran a
plain declaration, a declaration with a registry receipt and two
compatible owners in independent logical roots. Each scenario compared
the previous and filtered observers. No registration call, new host or
manual reconciliation intervened between edits and measurements.

- Across 94 paired steps, 24 invalidations detached the style and 24
  restorations returned that exact node. Changes included removing a
  registry name, creating a duplicate name on a sibling, adding a
  previously absent receipt and removing a required receipt.
- Six transfers moved the same style between eligible owners. Restoring
  a second eligible owner left the current one in place. Disposal
  removed the style and later attribute changes did not revive it.
- Two same-task renames that restored the original name arrived together
  without a style move. Title, ARIA label and similarly prefixed data
  attributes produced no records in the ownership observer.
- The constructor and rendered text node were preserved. Dimensions
  matched the original control within 0.1 CSS px and the super-compact
  coupling zone stayed at zero. All six Firefox documents in this
  comparison recorded worker startup fallback.

## Decision before runtime adoption

I recommend implementing the bounded loader correction with permanent
runtime regressions for admission, remounts, SSR publication and style
ownership. This needs approval because it changes shared registration
behavior and document observation. Keep icon dependency acquisition
and recovery of previously refused hosts separate.

The fixtures cover one installed module graph. The filter limits which
attributes trigger work. Each delivered batch still visits the document's
tracked registrations. Large-document cost, separate module copies and
mutations during successful native definition remain outside these results.

## Reproduction

Use the [lifecycle prerequisites](registry-lifecycle-review.md#reproduction)
and the previous `registry-ssr-commit-01` captures. Choose a fresh run name.

```sh
set -e
base=dist/reports
saved="$base/icon-dependencies-pack-01"
run=fresh
out="$base/registry-style-lifecycle-$run"
node tools/cem-components/registry-lifecycle-review.mjs "$out" "$saved" --filtered-styles
node tools/cem-components/registry-lifecycle-report.mjs "$out" --inline
for variant in control filtered; do
  node tools/cem-components/registry-style-review.mjs "$base/registry-style-$variant-$run" "$saved" "$variant"
done
node tools/cem-components/registry-style-report.mjs "$base" "$run" 01
```

The [audit](../../../tools/cem-components/registry-style-report.mjs)
passed on local run `01` and rejected fourteen altered copies. The
earlier lifecycle and SSR reports replayed with their original outputs
and exit codes. Registry capture checksums verified.
