# First alias admission across DOM registries

**The DOM owner check depends on which runtime receives the claim.**
One runtime rejected all 10 matching claims across different owners.
With two runtimes, all 30 were admitted, even when the runtimes shared
a logical root. No incoming claim expanded where the original constructor
could render. The loader and components are unchanged.

## Where the paths diverge

1. The [DOM owner comparison](../../cem-elements/src/lib/cem-elements.ts#L2912)
   reads a [per-runtime document map](../../cem-elements/src/lib/cem-elements.ts#L1925).
   A runtime that registered the original finds the tag there and rejects
   a different DOM owner before logical registration. On a second runtime's
   first claim the map lacks that tag.
2. The [registration decision](../../cem-elements/src/lib/cem-elements.ts#L2930)
   then sees an inherited declaration or the existing browser definition.
   Four cross-owner claims reused an inherited page declaration. The other
   26 reused the browser definition. All 30 bound the original compiled
   declaration and [added a style owner](../../cem-elements/src/lib/cem-elements.ts#L2978).
3. The [constructor](../../cem-elements/src/lib/cem-elements.ts#L3646)
   still uses its defining runtime. [Visibility](../../cem-elements/src/lib/cem-elements.ts#L2482)
   depends on that runtime's recorded owner and the original declaration
   element's current location. A successful alias does not change either.

This first claim precedes the [later false collision](registry-alias-review.md).
Correcting the comparison for an already accepted alias would leave this
first admission path unchanged.

## Matched results

Each count represents an untouched package run matched with a separate
trace. The trace recorded the owner comparison, registration decision
and binding without changing those decisions. All 68 pairs agreed on
diagnostics, constructor identity, host observations and style ownership.

The page contained sibling registries A and B, with another registry
inside A. The second declaration used the original runtime or a new
runtime with the same logical root, a child scope or an independent
root. The table shows accepted claims over attempts with identical
declaration content and policy, aggregated across both browsers.

| Original → claimant | One runtime | Shared root | Child scope | Independent root |
| --- | ---: | ---: | ---: | ---: |
| Page → page | 0/2 | 0/2 | 2/2 | 2/2 |
| A → A | 0/2 | 2/2 | 2/2 | 2/2 |
| Page → A | 0/2 | 2/2 | 2/2 | 2/2 |
| A → page | 0/2 | 2/2 | 2/2 | 2/2 |
| A → B | 0/2 | 2/2 | 2/2 | 2/2 |
| A → inner | 0/2 | 2/2 | 2/2 | 2/2 |
| Inner → A | 0/2 | 2/2 | 2/2 | 2/2 |

Six live claims received the expected same-scope duplicate diagnostic.
The shared-root difference between page and A follows from each runtime
[creating its own child scope](../../cem-elements/src/lib/cem-elements.ts#L2419)
for the same named container. In 12 separate controls, changing the
shared style scope caused all claims to fail identity checks. These
controls covered page → A, A → page and A → B with child and independent
roots.

## What hosts and styles did

- **Before removal**, page declarations rendered everywhere. A declaration
  in A rendered only in A and its inner registry. An inner declaration
  rendered only there. This held for both existing and newly mounted hosts
  after the second claim, including claims from a sibling registry.
- **After original removal**, all 40 accepted claims received the very
  same managed style node. Previously rendered hosts kept their content
  and test color. With a page original, fresh hosts still rendered in
  all 10 cases. With a named original, fresh hosts failed in all 30 cases,
  even inside the original registry. Those 30 include 24 different-owner
  cases and six A → A cases.
- **Runtime lookup disagreed with rendering** in those 30 named cases.
  Once the original was detached, the second runtime reported
  `hasDeclarationFor` true in every location. It had no owner record
  for the original element, whose current owner was now null. The defining
  runtime retained the named record, saw the mismatch and reported
  `registry_unavailable` on every new host. The positive lookup did
  not grant access to rendered content.
- **After last removal**, the style node detached. Existing rendered
  content alone cannot establish that a live owner remains.

## Next investigation

Isolate [same-registry remount visibility](registry-alias-review.md#named-registry-findings)
in one runtime with the original detached. Compare the accepted replacement
and original reconnect, including new hosts inside and outside the named
registry, sibling boundaries and style handoff. Keep the first-alias
admission finding open. Stop before deciding how to coordinate ownership
across runtimes or change loader behavior.

## Reproduction

Use built playground packages and a fresh report directory. The
[collector](../../../tools/cem-components/registry-admission-review.mjs)
also accepts a saved archive directory with a SHA256SUMS manifest as
its second argument.

```sh
d=dist/reports/registry-admission-fresh
node tools/cem-components/registry-admission-review.mjs "$d"
node tools/cem-components/registry-admission-report.mjs "$d"
```

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 136 fresh documents from
the same five local npm archives as the prior review. All 34 Firefox
pairs recorded the worker startup fallback and used main-thread processing.
The [report](../../../tools/cem-components/registry-admission-report.mjs)
exits 1 for retained findings. Its admission and visibility findings
overlap. Local `dist/reports/registry-admission-*` retains the original
collection, both audits, process logs and checksums. Previous standalone,
navigation and super-compact sizing evidence remains separate.
