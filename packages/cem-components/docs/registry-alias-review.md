# Registry collisions after a declaration alias

**The false collision comes from comparing a missing entry with an
explicitly unscoped owner.** A fixture that checked both the original
declaration and the accepted alias restored all eight legitimate
unscoped remounts. The package and workspace runtime are unchanged.
Two separate findings remain open for named registries.

## Isolation

After an alias is accepted, the second runtime stores the first runtime's
effective declaration in its document map. At the next
[owner comparison](../../cem-elements/src/lib/cem-elements.ts#L2912),
the second runtime looks up that original element in a map it populated
only for its own elements. The trace recorded `undefined` for the
original, `null` for the incoming element and no live registry on either.
This returns `browser_tag_collision` before the logical scope can check
identity and [remount eligibility](../../cem-elements/src/lib/declaration-style-ownership.ts#L153).

The [collector](../../../tools/cem-components/registry-alias-review.mjs)
ran 11 scenarios in four modes in Chromium 148.0.7778.96 and Firefox
150.0.2. Each of the 88 documents was fresh. All modes used the five
saved archives from the [consumer review](icon-dependency-review.md).
The registration-scope case transpiled the existing
[story](../../cem-elements/src/lib/cem-elements.registration-scope.stories.ts#L78)
and ran its render and play functions against the packed modules.
The other scenarios used direct public registration, including inline
styled content and the individual and bundle forms of `cem-icon`.

| Mode | Comparison and outcome |
| --- | --- |
| Packed | Original code. The story failed in both engines at the duplicate diagnostic. |
| Trace | Recorded original, local and current owners. All 22 results matched the packed controls. |
| Original proof | Allowed the logical checks to proceed when the original was recorded unscoped, both elements were currently unscoped in the same document and the incoming record was unscoped. This also admitted a replacement following a named alias. |
| Bounded | Additionally required the previous alias in that runtime to have been unscoped, still outside a registry in that document and registered in the incoming logical scope. This kept the named-alias replacement rejected. |

The two comparison variants changed only the browser response in the
fixture. The test holds the previous alias for inspection over a short
document lifetime. A production design must avoid retaining detached
elements indefinitely.

## Unscoped outcomes

The eight cases below combine both engines, both declaration forms and
both registration orders (parent or child first).

| Check | Packed | Bounded fixture |
| --- | --- | --- |
| Existing story | 0/2 passed | 2/2 passed |
| Live alias duplicate | 8/8 rejected as browser collisions | 8/8 rejected as same-scope duplicates |
| Incompatible replacement after removal | 8/8 rejected | 8/8 rejected |
| Identical replacement after removal | 0/8 accepted | 8/8 accepted |
| Original style node follows replacement when the first owner leaves | 0/8 | 8/8 |

An unchanged constructor and visible content alone would have missed
the failure. New hosts could still render the text or glyph after the
only effective style owner left. The bounded fixture retained the same
style node through handoff and detached it on last removal. Reconnecting
the accepted alias succeeded. The original runtime's own identical
remount succeeded in both modes. Registration in a disposed child
remained refused, and disposal of the processing owner still detached
styles.

The bounded fixture rejected replacements while the original or alias
was moved into a registry. It admitted an identical replacement after
returning the original or removing the moved alias. Same-runtime
page-to-registry, registry-to-page and sibling-registry attempts
remained rejected.

## Named registry findings

1. **First alias across runtimes.** The same-runtime comparison refused
   different owners. A fresh second runtime accepted the first matching
   declaration in both directions between page and named registry in
   both browsers. Its document map had no existing entry yet. With a
   named original, an outside host still received `registry_unavailable`.
   With a page original, both hosts rendered. The bounded fixture left
   these observations unchanged. The [first admission review](registry-admission-review.md)
   traces the divergence across page, sibling and nested registries,
   including visibility and stylesheet handoff after removal.
2. **Identical remount inside one named registry.** Even without any
   prior move, registration succeeded and transferred the style, but
   a new host inside the registry received `registry_unavailable`.
   Reconnecting the original restored rendering for a subsequent host.
   [Instance lookup](../../cem-elements/src/lib/cem-elements.ts#L10327)
   still checks the original declaration element's
   [current registry](../../cem-elements/src/lib/cem-elements.ts#L2482).
   Keep this separate from the unscoped comparison.

## Reproduction and evidence

Use built packages and a fresh directory. An optional second collector
argument selects saved npm archives with a `SHA256SUMS` manifest.

```sh
d=dist/reports/registry-alias-fresh
node tools/cem-components/registry-alias-review.mjs "$d"
node tools/cem-components/registry-alias-report.mjs "$d"
```

The [report](../../../tools/cem-components/registry-alias-report.mjs)
checks matched results and exits 1 for the retained findings. It lists
32 Firefox worker-startup fallback warnings separately. Those documents
used main-thread processing. The full Storybook suite was outside this
probe. Prior navigation, super-compact sizing and standalone observations
remain separate.

Local `dist/reports/registry-alias-*` retains the initial wider comparison
(01), the complete comparison (02), the initial audit that stopped on a
Firefox warning, the intermediate audit and the final audit (02c) with
all named controls checked, process logs and checksums.
