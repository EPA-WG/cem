# Playground-index spacing and pointer verification

The index is registered in both existing matrix runners: `index` in text-spacing
interaction mode and `--index` in the pointer runner. This completes fixture
registration for all 122 playground HTML compositions. Registration alone does
not establish acceptance or close MW-10.

## Checks

The fixture compares the 59 named components with the component directories,
checks all 119 local destinations for successful responses and gallery markup,
and verifies the one external documentation URL without visiting the external
site. Each condition activates three unmodified local links in fresh pages:
the first property page, its gallery, and the release bundle. The destination URL
and rendered gallery main are checked. Fresh navigation pages await runtime
render settlement, animation frames and font readiness before native input. These pages inherit the matrix viewport,
pointer context, theme, density and system color scheme; keyboard navigation
pages also receive the same text-spacing override.

Text-spacing checks apply 1.5 line height, .12em letter spacing, .16em word
spacing and 2em paragraph separation. All 120 catalog links are sampled for the
computed overrides, traversed forwards and backwards with native Tab/Shift+Tab,
and checked for `:focus-visible` and full viewport containment. Enter activates the three
representative destinations. The theme menu opens with Enter and closes with
Escape, returning focus. Open and closed states retain clipping observations.
Removing the override must restore all 120 link identities, authored styles,
computed spacing and baseline dimensions.

Pointer checks use native clicks or emulated taps at default timing. They open
the theme menu and verify Escape dismissal/return focus, then activate the same
three destinations. Catalog link rectangles and spacing candidates remain in
the reports. These prose-link candidates require contextual review; they are
not automatically classified as separate controls or as conformance failures.
The menu geometry snapshot uses the existing content-root measurement scope;
menu visibility, dismissal and focus are explicit interaction assertions.

Both matrices cover Chromium/Firefox, 1280/320px, fine/coarse input, seven
resolved theme/system-scheme combinations and three densities: 168 conditions
per matrix, including 56 super-compact conditions. No native-selection, tooltip,
component, CSS, coupling-floor or default input-timing changes are included.

## Results

The text-spacing matrix passes **168/168 conditions**, including 56
super-compact conditions. It verifies **40,152 native focus stops**, **504 native
Enter navigations**, and **20,160 baseline control measurements restored without
change**. All open/closed clipping checks pass. The final readiness helper also
passes three separate Firefox light/320px density conditions. An isolated
negative calibration rejects a duplicate condition without changing the original
reports.

The pointer matrix also passes **168/168 conditions**, including 56 super-compact
conditions and **504 native click/tap navigations**. Its **168 candidate-target
observations** occur in the 84 narrow conditions around the wrapped documentation
link. They remain contextual review items; the passing interaction matrix does
not turn those rectangles into a spacing/conformance verdict. The five old wide
coarse passes remain supplemental and are not double-counted.

The combined audit passes: exact configuration sets, final-helper checks, three
mode guards, duplicate-condition and changed-hash negative calibrations, and
**55 retained index evidence files**. Earlier workspace retention audits also
pass for their 122-file and 136-file sets. Syntax and diff checks pass. Recorded
engines are Chromium **148.0.7778.96** and Firefox **150.0.2**.

## Evidence and reproduction

The audit reads these explicit input sets, keeping failed and interrupted attempts
separate:

| Matrix | Browser/width | Report directory |
| --- | --- | --- |
| Text spacing | Chromium 1280 | `index-spacing-wide-retry-chromium-1280` |
| Text spacing | Other combinations | `index-spacing-$browser-$width` |
| Pointer | Chromium 1280 fine | `index-pointer-ready-chromium-1280` (21 completed conditions) |
| Pointer | Chromium 1280 coarse | `index-pointer-server-repaired-chromium-1280` |
| Pointer | Chromium 320 | `index-pointer-network-retry-chromium-320` |
| Pointer | Firefox, both widths | `index-pointer-server-repaired-firefox-$width` |

Use the corresponding output path from the table. For the two Chromium 1280
pointer halves, also pass `--pointer=fine` or `--pointer=coarse`; other pointer
runs cover both inputs. Do not overwrite retained raw attempts.

The runner commands are:

```sh
node tools/cem-components/text-reflow-probes.mjs \
  "$spacing_output" index \
  --spacing-interactions --browser=$browser --width=$width
node tools/cem-components/target-spacing-probes.mjs \
  "$pointer_output" --index --collect-failures \
  --browser=$browser --widths=$width
node tools/cem-components/verify-index-spacing.mjs
```

Commands, logs and process exits are retained under `index-matrix-logs`.
`verify-index-spacing.mjs` audits the exact condition sets and checks the
catalog inventory, native navigation evidence, keyboard traversal, restoration,
clipping and separate pointer outcomes. It does not erase failed reports.

The initial pilot exposed a fixture-only name comparison error: the authored
`cem-source-editor — Code editor` label includes a description. The comparison
now extracts the component name, matching the established enlarged-index
fixture. The original failed pilot reports remain in `index-spacing-pilot`
and `index-pointer-pilot`. The first corrected pointer pilot was interrupted
while investigating an apparent wait; its partial evidence and interruption
record remain in `index-pointer-pilot-v2`.

A separate Firefox light/normal/fine/320px diagnostic timed out waiting for the
first property destination's load. Its raw failure remains in
`index-pointer-wait-diagnostic`; later successes do not close it. The follow-up
`index-pointer-navigation-diagnostic` records URL, active element and link hit
geometry if navigation times out. A Chromium light/super-compact/coarse/320px pilot also retained a missed
navigation in `index-pointer-chromium-pilot`. Fresh navigation pages originally
waited only for a visible content root; the final fixture now uses the same
runtime readiness boundary as the main matrix. All six light/320px Chromium
fine/coarse readiness-pilot conditions pass. This is a fixture precondition
repair, not proof of the earlier misses' precise cause. The initial pointer
matrix was stopped with an explicit interruption record; final pointer results
use distinct `index-pointer-ready-*` paths. Read-only failure capture records
native events, target connectivity, current URL and hit geometry without
cancelling events or changing link activation.

Two narrow pointer processes subsequently stopped with the pre-existing fixture
server error `ERR_HTTP_HEADERS_SENT`: the server wrote its success header before
awaiting the file read and could then attempt a 404. The server now reads before
sending headers. Index mode explicitly requests a missing resource and requires
404 before launching browsers. These incomplete runs remain in
`index-pointer-ready-{chromium,firefox}-320`; the old Firefox wide process later
hit the same error. Chromium wide had already saved all 21 fine-input conditions,
so those remain accepted evidence and its unfinished coarse half was stopped
and rerun with the repaired server. The audit combines exact, nonoverlapping
fine/coarse condition sets. Shutdown also captured five completed coarse passes
in the old wide report; they remain supplemental, while the repaired coarse
run owns the accepted coarse half. The audit requires all five to remain
passing and does not rewrite the raw report.

The first repaired Chromium rerun then failed during startup with
`ERR_NETWORK_CHANGED` on local module requests; its startup evidence remains in
`index-pointer-server-repaired-chromium-320`. A separately named fresh retry is
`index-pointer-network-retry-chromium-320`. These infrastructure failures are not
classified as component interaction failures and are not erased by reruns.

The original Chromium wide text-spacing run stopped after 32 passing conditions
when a fresh navigation page did not render. Its `interaction-failure.json`
remains in `index-spacing-chromium-1280`; no network cause is inferred without
request evidence. The separate `index-spacing-wide-retry-chromium-1280` run uses
the final readiness helper and records failed requests/page errors if loading or
navigation fails.

Earlier source-editor/workspace rapid-tap
failures, passing deliberate-touch profiles and keyboard evidence remain
independent and unchanged.

## Follow-up review

The [fragment and navigation review](index-link-spacing-review.md) preserves the
168 circle candidates as contextual inline-text cases, verifies fragment hit
ownership, and captures a separate Firefox miss caused by header growth during
pointer input. Demo ownership is approved; the [CSS candidate investigation](index-header-stability-investigation.md)
rejects visibility gating. The approved [header composition](index-header-composition-verification.md)
is implemented, with separate popup-startup, narrow-toolbar and storage follow-ups. Earlier
misses and infrastructure failures remain separate; MW-10/MW-11 acceptance stays
open as recorded in the coverage ledger.
