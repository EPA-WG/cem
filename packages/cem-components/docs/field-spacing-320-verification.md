# Field/choice text spacing at 320px

Date: 2026-12-12. All **1,344 narrow conditions pass**, with successful exits from
all four browser/pointer processes. This adds the missing narrow scope to the historical
[1,344 wide conditions](text-spacing-fields-evaluation.md). It does not repeat
or replace that evidence.

## Scope and CEM contracts

The 16 property/gallery pages cover field, text-field, textarea, checkbox,
radio, switch, select and autocomplete. Each runs at 320 × 900 CSS pixels in
Chromium and Firefox, under emulated fine/coarse input, seven theme/system-scheme
configurations and normal/compact/super-compact density. Native theme runs in
both system schemes. Remote icon fonts are blocked. This is text spacing at
ordinary text size, not combined zoom, OS text scaling or a physical device.

The existing calibrated override remains line height 1.5, paragraph spacing 2em,
letter spacing .12em and word spacing .16em. These accessibility stress values
are test overrides, not new CEM dimension tokens. The existing family routes
exercise native keyboard editing, blur and reverse-Tab persistence, checkable
activation/reset, radio navigation, select cancellation/commit/restoration and
autocomplete typing/selection/reset. They sample representative examples rather
than every authored variant. Focus assertions require active, focus-visible,
fully visible controls. Final measurements retain strict document-width and
zero documentation/example clipping and text-edge assertions; source/code
candidates stay separate. Select/autocomplete routes interact with popups, but
do not capture intermediate open-popup geometry in this family. No new open-row
acceptance is inferred from the final closed-state measurements.

The new read-only theme probe checks the current
[D1 dimension tables](../../cem-theme/src/lib/tokens/cem-dimension.md#6-consumer-semantic-spacing-taxonomy)
and [D2 density policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy):

- The sampled nonzero dimensions remain REM-based, on the one-eighth REM lattice.
  `--cem-dim-small` is .75rem and `--cem-dim-medium` is 1rem.
- Group gaps resolve to .75rem normally and .5rem for an active density profile.
  Compact requires fine primary input, hover and no coarse pointer; its zone is
  1.5rem with a .5rem guard. Otherwise it retains the normal 3rem/.5rem policy.
- Explicit super-compact retains zero zone, guard and halo on both pointer
  profiles. Text may grow naturally; no generic touch floor is introduced.
- Visible demo utility groups use inherited `--cem-gap-group`; property fieldsets
  use `--cem-dim-medium`; their option columns use `--cem-dim-small`. Computed
  row/column gaps must match each local inherited token. Link/fieldset groups
  wrap, and option groups remain columns.
- The sampled theme tokens and demo layout properties are identical before the
  override, with the override installed, and after restoration. Original visible
  controls must remain connected with restored inline styles, computed spacing,
  width and height, using the existing 0.1px geometry tolerance.

This checks the current theme recipes at the content boundary and local demo
gap inheritance. It does not certify arbitrary consumer overrides, every
component token, forced colors, hybrid devices or nested density resets. Fixed
theme examples keep their authored themes. No production markup, CSS, theme
defaults, selection handling, tooltip behavior or interaction timing changes.
The runs include the pre-existing working-tree page text-scale opt-in at ordinary
system scale; that separate work remains outside this change and is not accepted
as OS-scaling coverage here.

## Evidence and reproduction

Chromium 148.0.7778.96 and Firefox 150.0.2 each pass 336 fine and 336 coarse
conditions. The audited matrix contains:

- 2,352 successful active/visible-focus checks and 75,348 control restorations.
- 1,344 theme-contract checks and 4,872 sampled demo gap groups.
- 448 super-compact conditions with zero coupling floors on both input profiles.
- Zero document overflow or documentation/example clipping/text-edge failures.
- All 506 captured historical report hashes unchanged, including the accepted
  wide observations and retained raw failure reports. File counts are not failure
  counts; some failure-report files contain empty arrays.

The declarative architecture gate passes through Nx (cached), and the changed
JavaScript modules pass syntax checks. No new raw failure or policy decision was
needed. The prior seven pointer failures plus the separate repair-batch failure
remain open.

Run each browser/pointer profile into a new directory, recording its exit code:

```sh
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/spacing-fields-320-chromium-fine-01 fields-choices \
  --spacing-interactions --width=320 --browser=chromium --pointer=fine
```

Repeat for Chromium/coarse, Firefox/fine and Firefox/coarse. The final artifacts
are `spacing-fields-320-<browser>-<pointer>-01/{observations,summary}.json`.
The `spacing-fields-320-01/` audit directory holds logs, `<browser>-<pointer>.exit`,
the pre-run `retained-sha256.json` manifest and final `verification.json`.

```sh
node tools/cem-components/verify-field-spacing-320.mjs 01
```

The read-only audit requires every one of the 1,344 configurations exactly once,
successful process exits, computed token/gap evidence, valid focus observations,
zero relevant clipping and exact restoration. It verifies the pre-run historical
report hashes. Its output uses exclusive creation to preserve an existing audit.
Use a fresh suffix and capture a new retention manifest for another batch.

Light/coarse pilots are retained separately at
`spacing-fields-320-pilot-<browser>-01` (48 conditions each). They precede the new
token assertion. `spacing-fields-320-token-pilot-01` covers the three Chromium
fine-pointer densities on the field property page. Separate negative calibration
rejects an incorrect group gap, an imposed super-compact floor and a computed
demo gap that no longer matches its inherited token.

## Acceptance boundaries and next work

Keyboard passes under coarse media do not resolve native pointer editing.
Keep the seven historical field failures and the separate link-repair textarea
failure open, with their original assertions and timing. Preserve the 2,744
closed and 224 open canonical select-row findings. No spacing exception,
native-selection workaround or canonical dimension change follows from this run.
Supplemental tooltips are preserved; this is not a tooltip-specific retest.

Next, add dedicated spacing/pointer routes for the four original sample pages
(bundle and action/icon-button/menu-item galleries), including the opened nested
menu. Physical-device, supported-host and spoken-accessibility acceptance remain
separate. The [coverage ledger](mw10-coverage-review.md) owns current sequencing;
do not restart completed family matrices because the umbrella MW-10 item is open.
