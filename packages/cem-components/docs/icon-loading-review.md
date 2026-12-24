# Standalone keyboard access during icon loading

**Loading-policy decision needed.** Waiting for the icon before defining
`cem-icon-button` removes an otherwise usable command. In Chromium and
Firefox, projected “Inspect” text kept the packed button visible, named and
keyboard-operable while the icon was slow, missing or denied. The
[prerequisite fixture](icon-handoff-review.md) skipped the command in
all six cases. The packed behavior also leaves empty focus targets for
other configurations. Neither behavior meets the full fallback goal.

I recommend testing independent native rendering with a verified visible
fallback in a fixture. Preserve projected content and test the documented
visible `label` fallback. Keep `aria-label` as the accessible name and
decide separately how icon-only controls should indicate an unavailable
glyph. Preserve the same native control and focus when an authorized icon
arrives. Reject unverified reads and retain duplicate checks. This review
stops before implementing that experiment or changing the runtime.

## Keyboard results

The [collector](../../../tools/cem-components/icon-loading-review.mjs)
compared 64 pairs in Chromium 148.0.7778.96 and Firefox 150.0.2. Each
document contained one standalone control between two native buttons.
Playwright sent real Tab, Shift+Tab, Enter, Space and Escape keys.
No script set focus, replayed a key or supplied a substitute glyph.

| Condition across both browsers | Packed nested declaration | Prerequisite fixture |
| --- | --- | --- |
| Tab while the icon response was held | 2 visible projected buttons, 10 controls at 0 × 0 | 12 skips |
| Tab after icon HTTP 404 | 2 visible projected buttons, 10 controls at 0 × 0 | 12 skips |
| Tab after denied icon read, commands only | 2 visible projected buttons, 8 buttons at 0 × 0 | 10 skips |
| Command declaration itself still held | 4 early skips | 4 early skips |
| Successful icon and control after settlement | 38 focusable, named controls | 38 focusable, named controls |

The first three rows include overlapping stages with the final row for
delayed successes. The 38 successful comparisons include reads after
release, ordinary reads and authorized application reads. Application link
results are separate below. A skip means Tab moved from Before to After
without entering the control. A zero-size control still received native
focus and trusted activation. It offered no visible fallback.

- **Projected content** was the only visible fallback in the comparison.
  Its supplemental “Opens details” description remained associated,
  opened on focus and closed on Escape without moving focus. The audit
  checked all 18 observed tooltip openings and dismissals.
- **The label attribute** named the command while the icon was unavailable.
  Its visible text appeared only after the embedded icon rendered. This
  matters for the [visible fallback contract](icon-button-contract.md#embedded-icon-and-attribute-compatibility).
- **Delayed loads** kept the same native control in the packed runs.
  The prerequisite runs left focus on After when the icon arrived.
  Reverse navigation and a fresh Tab then reached the button. Successful
  recovery does not undo the original skipped activation opportunity.
- **Insertion geometry** was 0 × 0 in 32 of 38 successful packed runs and
  all 38 successful prerequisite runs when sampled by the insertion
  observer. That observation is separate from actual focus. The timing
  window between insertion and usable geometry remains open.
- **Sizing and themes** used the saved combined theme and demo CSS at
  super-compact density. Successful pairs matched native and glyph
  dimensions within 0.01 CSS px. The projected and forced-color profiles
  inherited the 1.5rem override and rendered a 24px glyph. Forced-color
  emulation retained a nontransparent solid focus outline. These checks
  do not establish physical high-contrast or spoken accessibility acceptance.

## Read authority and links

The [cases](../../../tools/cem-components/icon-loading-cases.mjs) use
individual and bundle paths, a real held browser request, HTTP 404,
and application grants restricted to the required GET paths. The
[audit](../../../tools/cem-components/icon-loading-report.mjs) compares
loader attempts, application transport calls, browser requests, diagnostics,
declaration ownership, trusted clicks and measured focus separately.

All 22 attempted application icon denials produced zero icon requests on
the network. The packed loader also tried the authored relative path
against the page after a failed nested read. Both paths returned 404 in
the missing case and both attempts were denied before transport under a
restricted grant. The fixture used the single resolved path. It retained
the child load failure and refused the requesting declaration.

Native links outside the application recorded 12 trusted Enter activations
with the expected fragment destination. Application-hosted links require
separate treatment. Six runs recorded
`cem-element.processing_host_render_failed` with “Unmanaged browser network
load in application output”. This covered both packed grant profiles and
the allowed prerequisite profile in each engine. The packed application
link never reached the icon read. The two denied prerequisite links
stopped earlier at the icon refusal. An application GET grant alone did
not establish link rendering permission. No policy was relaxed.

## Evidence and limits

Raw captures and process logs remain under `dist/reports`.

- `icon-loading-01` contains all 128 initial documents. Fragment navigation
  moved the sequential focus start past After. The original two reverse
  Tabs stopped on the link in both packed slow-link runs. The next Tab
  moved to After. Keep both misses.
- `icon-loading-link-02` records 20 separate link repeats, including the
  full render diagnostic. The collector now walks back to Before with
  up to four reverse Tabs. The audit uses these link repeats for totals
  and compares the original evidence separately. The 18 other rows matched
  apart from the additional diagnostics. The two affected rows matched
  through settlement.
- The first pilot in `icon-loading-pilot-01` exited 1 when the packed
  relative retry reached the local file server. Both missing paths now
  receive explicit 404s. The command and projected pilots remain in
  `icon-loading-pilot-02` and `icon-loading-pilot-03`. The initial audit
  also assumed identical button stylesheet cache keys across the two
  templates. They differ. The audit checks stable keys per button template,
  the common icon key, actual placement and rendered dimensions. The original
  assertion remains in `icon-loading-01-process/initial.*`.
- The audit rejected 20 altered copies. Earlier [consumer](icon-dependency-review.md#reproduction)
  and [scope](icon-scope-review.md#reproduce) audits reproduced their exact
  logs and exit code 1. Keep the settled Firefox bundle-page route, early
  startup results and first-focus timing investigations separate.

## Reproduction

Use fresh output with the [saved packages](registry-loader-adoption.md).

```sh
set -e
base=dist/reports
out="$base/icon-loading-fresh"
node tools/cem-components/icon-loading-review.mjs "$out" "$base/registry-adoption-02/archives"
node tools/cem-components/icon-loading-report.mjs "$out"
```

To audit the retained initial run and link repeats together, use
`node tools/cem-components/icon-loading-report.mjs dist/reports/icon-loading-01 dist/reports/icon-loading-link-02`.
