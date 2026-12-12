# Page-owned gallery header composition

## Delivered change

`cem-gallery-page` now renders a native `header[part=navigation]`, its heading,
navigation structure and content wrapper in the same declaration. Pages no longer
request `cem-gallery-nav.xhtml` to populate an empty header after links appear.
The standalone navigation declaration remains available independently.

Canonical icon-button and theme-switch children, stored page themes, independent
example themes and projected content remain intact. The page directly supplies
the theme switch's storage key and controlled value. Its theme-switch host uses
flex layout to remove an inline baseline gap; native controls keep their sizes.
The noninteractive Theme label reserves the existing control metrics while
children load, using inherited tokens and line height rather than a fixed pixel
header height. This does not prevent a narrow toolbar from wrapping later.

Source/package, Site and story verification use the native header's public part.
The story helper now waits for the exact glyph it clicks; the original missing-
glyph failure is retained. No runtime, canonical component, native selection or
tooltip implementation changes are included. The rejected CSS visibility gate
remains diagnostic-only; page content is never hidden by this change.

## Verification

- **168 settled configurations / 336 states**: Chromium and Firefox, two widths,
  two input modalities, seven theme/scheme combinations and three densities,
  with baseline/text-spacing states. All 20,160 baseline content-target sizes
  match earlier evidence. All 336 Chromium native-header-control comparisons
  retain width and height, including super-compact. Header control centers remain
  reachable. Firefox uses native theme-menu input; Chromium uses the external-
  storage fixture path. These are explicitly different interaction paths.
- **24/24 startup navigation trials**: 12 per engine using visible readiness,
  trusted down/up/click on the intended link and unchanged link Y during the click.
- **8/8 gallery stories**: persistent/live page themes, independent examples,
  retained drafts, recovery and inert nested declarations. The initial helper
  failure is retained separately from the repaired run.
- **6 source/package previews**: index, source-editor property page and icon-button
  gallery, including long headings, restored themes and component registration.
  These are focused previews, not a new whole-inventory acceptance claim.
- Native playground build and declarative gate pass. Syntax/diff checks pass.
  An altered native control width is rejected by the audit's negative calibration.
  Previous audits still pass, preserving 161 earlier evidence files.

Initial delayed-load probes record 36 passes and one Chromium failure across a
complete 20-case Firefox run and a 17-case Chromium prefix. Later diagnostics
explicitly wait for the blocked request and capture pending DOM; earlier passes
must not be treated as proof of every intermediate publication state. Full
startup stability is **not accepted**.

## Retained failures and next decisions

### Closed theme popup before its declaration loads

The initial Chromium dropdown-delay failure moves a link from y=292 to y=239
(53px), but lacks pending DOM. A focused four-case rerun passes and shows an empty
unrendered dropdown; it does not close that failure.

Repeating the full sequence with the request confirmed blocked and 12 animation
frames for other publications captures the missing state. The dropdown has
`open="false"`, no produced popup surface, and visible menu text in a 186px-high
host. The link moves from y=429 to y=239 (190px) after initialization. Its pending
DOM includes the six theme choices. The new trace supports closed-menu content
being exposed before dropdown ownership; it does not rewrite the earlier 53px
trace or attribute all historical misses to this mechanism.

**Follow-up approved and implemented (2026-12-11):** the canonical theme switch
now provides an inert template payload. The
[inert-popup verification](theme-switch-inert-popup-verification.md) records new
closed/open and native-selection evidence separately from these retained raw
failures. No demo timer, visibility refresh loop or shared caret workaround was
added. Narrow-toolbar layout and external-storage publication remain independent.

### Narrow non-default chrome

At 320px with normal-density chrome, late control widths cause another toolbar
row. The current probe records y=296 → y=360 (64px). Settled native control sizes
are unchanged. The owner subsequently approved the three-row demo arrangement;
see [adoption and verification](narrow-toolbar-adoption.md). Preserve this raw
failure and content-sized super-compact controls. This is separate
from the default super-compact popup-publication failure.

### Firefox external storage publication

The direct-storage plus density-change fixture retains its assertion failure and
subsequent 30-second timeout. A captured repeat has `cem-theme-dark` in local
storage while the page and controlled switch remain `cem-theme-light`. Native
menu-input geometry passes all 84 Firefox configurations, labelled separately.
That does not close external-write notification or establish whether composition
introduced the issue. Compare the prior composition and isolate publication
ordering before any shared storage/runtime change.

## Reproduction

Use fresh output directories; the probes refuse overwriting previous runs.

```sh
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/index-header-composition-fresh --browser=chromium --density=super-compact
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-fresh-firefox --mode=fragments \
  --browser=firefox --header-themes --native-header-theme
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-navigation-fresh-firefox --mode=navigation \
  --browser=firefox --readiness=visible --trials=12
node tools/cem-components/verify-index-header-composition.mjs
```

The audit verifies the measured successes **and retained failures**. Its successful
exit is an evidence audit, with `startupStabilityAccepted: false`, not a claim that
all startup cases pass. Reports are under `dist/reports/index-header-composition-*`
and `dist/reports/index-review-*-composed-*`.

The todo closes the approved composition and inert-payload steps, and retains
the two distinct follow-ups above. Do not repeat completed family matrices without an
implementation change or a new, attributed failure. After these decisions,
reconcile remaining MW-10 exceptions; physical-device/AT and old native rapid-tap
acceptance remain independent.
