# Index wrapped-link and navigation review

## Outcome

The index's 168 narrow spacing candidates are contextual inline-text cases,
not overlapping clickable links. Their 24px circles really do intersect the
wrapped documentation link; the review retains those measurements rather than
calling them bounding-box false positives. No demo CSS, component, native
selection, tooltip, density or default pointer-timing change is included.

A separate Firefox reproduction identifies a startup layout shift during a
native click: the gallery navigation host grows from 0px to 147px between
pointer-down and pointer-up. Stabilizing that startup layout needs an explicit
owner decision before a repair. The old failures remain intact; this trace does
not retroactively establish the cause of every earlier miss.

## Fragment and spacing evidence

The matched diagnostic covers all 168 prior matrix configurations: both engines,
1280/320px, fine/coarse input, seven resolved theme/scheme combinations, and three
densities. It records baseline and text-spacing states: **336 states**, **1,260
link fragments** and **11,340 sampled hit points**, all owned by the intended
link. The three links in the source-editor catalog row have **zero actual
fragment overlaps**. All **20,160 baseline target records** match the earlier
matrix's bounds, fragment bounds, coupling floors and candidate sets.

There are 168 retained circle intersections, two per narrow baseline condition.
Properties and Gallery each have a 19px-high fragment. A point half a pixel into
the documentation link is within their 12px-radius test circle and hit-tests to
that documentation link. This is real spacing-circle proximity, without an
actual hit-area overlap. With the text-spacing override, the diagnostic records
zero circle candidates. Removing the override restores all link dimensions.

The documentation link's two touching baseline fragments also geometrically
contain a solid 24px square in all 84 narrow conditions. The earlier
`sizeCandidate` flag tests individual fragments and remains unchanged; this
additional union analysis does not rewrite the raw flag or erase neighboring
circle intersections. Positive/negative union calibrations distinguish touching
rectangles from rectangles separated by a gap.

The row contains meaningful non-target text (`cem-source-editor — Code editor`)
and separators alongside ordinary inline anchors. The anchors have static
positioning, zero padding/border and text-line-constrained dimensions. This
review classifies them under the inline exception, rather than as separately
sized utility controls. WCAG 2.5.8 permits targets constrained by non-target
text's line height; display-inline alone would not establish that context.
See [W3C's target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
This local classification is not a library-wide conformance claim or a
physical-touch usability result.

An initial supplemental diagnostic used the gallery's authored super-compact
chrome. The matched run instead sets outer chrome to normal, matching the old
matrix, while retaining all three content densities. Both datasets remain
separate. No authored gallery density is changed.

## Navigation evidence

These are bounded, instrumented diagnostics, not replacement acceptance runs.
They preserve native click/tap activation, do not cancel events, and never set
selection or control values. Separate fresh pages reproduce the old first-link
sequence after opening and dismissing the shell theme menu. They record event
capture, window-bubble and available post-dispatch observations, node identity,
navigation requests, commits, load milestones and request failures.

| Run | Cases | Navigated | Missed |
| --- | ---: | ---: | ---: |
| Chromium coarse, visible/settled | 6 | 6 | 0 |
| Firefox fine, visible/settled | 6 | 5 | 1 |
| Firefox with geometry, visible/settled | 6 | 6 | 0 |
| Firefox with geometry, visible-only follow-up | 8 | 7 | 1 |

The detailed miss is follow-up trial 5:

- At 4482ms, trusted pointer-down reaches the Properties anchor at `(104,104)`.
  Its top is 95px, and the navigation host is 0px tall.
- At 4498ms, pointer-up at the same point reaches the newly rendered `h1`.
  The navigation host is now 147px tall; the same connected anchor has moved to
  y=242. Scroll position stays zero and the font set reports loaded throughout.
- At 4499ms, the native click targets `cem-gallery-page`, the common ancestor.
  The recorded capture/bubble/post-dispatch observations are uncancelled, and
  no destination navigation request occurs.

This identifies header growth as the cause of this newly captured miss, rather
than removal of the link or event cancellation. The first new Firefox miss has
the same down-on-link/up-on-non-link pattern but lacks geometry. The old Firefox
and Chromium misses and the prior wide startup timeout lack enough evidence to
assign the same cause. Chromium's six new passes do not close its older miss.
All nine settled diagnostic trials pass, but settling currently materialized
instances is not proof that every asynchronously loaded descendant is ready.
Read-only tracing can also affect timing; these counts are not incidence rates.

## Verification and reproduction

`index-link-review-probes.mjs` refuses an existing output directory. Use a fresh
`index-review-fragments-*` or `index-review-navigation-*` directory:

```sh
node tools/cem-components/index-link-review-probes.mjs "$output" \
  --mode=fragments --browser=chromium
node tools/cem-components/index-link-review-probes.mjs "$output" \
  --mode=navigation --browser=firefox
# Bounded focused follow-up; use another fresh output path:
node tools/cem-components/index-link-review-probes.mjs "$output" \
  --mode=navigation --browser=firefox --readiness=visible --trials=8
node tools/cem-components/verify-index-link-review.mjs
```

Run fragment mode for both engines. The audit reads the recorded
`index-review-fragments-matched-{chromium,firefox}` datasets and the four named
navigation datasets. It verifies configuration coverage, prior geometry,
fragment ownership, absence of actual overlaps, circle witnesses, and the
specific header-growth trace. It checks hashes of **125 retained source evidence
files**. Deliberately wrong hit ownership, a changed header-height witness, and
reuse of an existing output directory are rejected. Original evidence is not
modified by those calibrations. Syntax and diff checks pass.

## Decision and next work

Choose the next repair scope. The recommendation is **demo-owned gallery-header
stability**, preserving shared runtime and native input behavior. An alternative
is a shared render-readiness investigation, which has application-wide effects;
a third option is to retain this as an open diagnostic while reconciling MW-10.
Do not add an arbitrary fixed header height or a native event/selection workaround
without verifying the chosen approach across widths, themes and densities.

After that decision, reconcile remaining MW-10 target/spacing exceptions. Keep
source-editor/workspace rapid-tap failures and MW-11 physical-device/AT acceptance
independent. Supplemental tooltips and super-compact sizing remain unchanged.
