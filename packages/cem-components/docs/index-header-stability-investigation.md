# Gallery header stability: rejected CSS candidate

## Outcome and decision

The owner approved demo-owned header stability on 2026-12-11. The proposed
startup visibility gate is **not accepted and is not installed in demo.css**.
It avoids the captured moving-link click in Chromium, but can leave completed
Firefox pages hidden. No runtime, native selection, tooltip or density behavior
is changed. The original navigation failure remains open.

The recommended next approach is to **render the demo header structure together
with the page**, rather than expose content ahead of an asynchronously composed
header. This changes the current separate `cem-gallery-nav` composition contract
and needs an explicit decision. Keep natural heading wrapping and existing
control sizes. A shared runtime/readiness investigation is a broader alternative.
Do not ship the CSS candidate or add JavaScript refresh loops or longer deadlines.

The owner subsequently approved the composition change. The
[implemented composition and remaining failures](index-header-composition-verification.md)
supersede the next-step recommendation above; this rejected-candidate record
remains unchanged as historical evidence.

## Evidence

The candidate used the already-loaded shared demo stylesheet to hide pending
content from pointer and keyboard input while retaining natural layout. The
first version waited for native controls; a delayed glyph then caused a 1px
shift, so later versions also waited for the two glyphs and popup structure.
No arbitrary header height, timer or native event cancellation was introduced.
Declaration-owned CSS did not cover the earliest content exposure.

Chromium evidence, retained separately from acceptance:

- 16 delayed-resource cases pass (header, icon-button, icon and dropdown;
  320/1280px; fine/coarse input). Pending links cannot be hit or reached with Tab;
  12 frame samples after reveal have stable link position; native navigation works.
- 84 configurations cover seven resolved theme/scheme combinations, three chrome
  and content densities, two widths and two pointer modes. Baseline and text-spacing
  states retain accessible header centers and all 10,080 baseline target sizes.
- 12 visible-readiness navigation diagnostics pass with trusted down/up/click on
  the intended link, unchanged link Y between down/up, and destination loading.

Firefox repeatedly fails the first delayed-button case after the four delayed-header
cases. The focused button-only run passes four cases, so that pass does not replace
the full sequence failure. The live failure snapshot contains the complete header.
It records **zero matches for the hiding selector**, while both the content wrapper
and its first link still compute to `visibility: hidden`. Moving the selector to
the navigation sibling does not resolve it. A positive reveal selector with a
hidden default also fails. This is a live style-invalidation symptom; no precise
browser-internal mechanism or general Firefox conformance claim is established.

A static replay of the captured completed header is separately visible. Removing
its glyphs hides the content; replacing them reveals it again. That demonstrates
why a static snapshot or a passing focused rerun cannot stand in for the live
failure. The full Firefox theme matrix was not started after the repeated blocker.

## Reproduction and audit

The experimental CSS lives only in
`tools/cem-components/index-header-stability-candidate.css`. The delayed runner
appends it to the served demo stylesheet only with `--candidate`; files on disk
and production imports remain unchanged. Use fresh output directories:

```sh
node tools/cem-components/index-header-stability-probes.mjs \
  dist/reports/index-header-fresh-firefox --browser=firefox --candidate
# Negative calibration: absent gate must fail the pending-visibility assertion.
node tools/cem-components/index-header-stability-probes.mjs \
  dist/reports/index-header-fresh-negative --browser=chromium --candidate --without-gate
# Separate optional geometry diagnostic, not repair acceptance:
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-fresh-chromium --mode=fragments \
  --browser=chromium --header-themes --header-gate-candidate
node tools/cem-components/verify-index-header-stability.mjs
node tools/cem-components/verify-index-link-review.mjs
```

The audit verifies the successful Chromium observations, the retained Firefox
failure and its zero-match witness, the separate static replay, rejection of the
ungated negative case, and hashes of **161 retained evidence files**. Its successful
exit audits evidence; `candidateAccepted` remains false. The prior review audit
still passes, including its 125-file preservation check. The declarative Nx gate
passes from cache; syntax and diff checks pass. No failing assertion was relaxed.

The historical early navigation misses, infrastructure failures, native rapid-tap
editing failures, and separate keyboard/deliberate-touch evidence remain intact.
The incomplete CSS attempts and their raw failures are retained too.

## Todo progression check

A mechanical scan finds 61 open checkboxes and no identical open-item first
lines. That alone does not prove semantic progress; the index/MW-10 sequence was
also reconciled against its evidence. The active checklist now distinguishes:

1. Completed: index spacing/pointer matrices, wrapped-link classification,
   navigation trace, demo ownership decision and this candidate investigation.
2. One pending decision: change demo header composition, investigate shared
   readiness, or defer the original miss explicitly. The repair itself is open.
3. After an accepted repair: reconcile MW-10 exceptions; do not restart completed
   component-family matrices without a code change or a newly attributed failure.
4. Conditional follow-ups: old unattributed startup misses require a recurrence
   with event/geometry evidence; native touch/AT work requires supported hosts
   or physical-device evidence. Passing desktop reruns cannot close these.

The iterations here were driven by new failed assertions (early exposure, late
1px shift, then persistent Firefox visibility). Once the last symptom repeated,
the candidate was rejected rather than repeatedly expanding or rerunning matrices.
