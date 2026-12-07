# MW-10 demo spacing repair and Chromium typing diagnosis

Follow-up to the [field/choice target pilot](target-spacing-fields-evaluation.md),
2026-12-06. The user approved demo-owned gaps first, retaining canonical option
rows, supplemental tooltips and explicit super-compact sizing.

## Demo layout changes

Shared `demo.css` classes now separate property fields, form actions and adjacent
checkable examples. They consume `--cem-gap-group`: 12px at normal density and
8px at compact/super-compact with the current root. The dimension contract
assigns this token to distinct items in a group. No token definition, component
XHTML declaration, native input glyph, coupling floor or canonical row rule changes.

- Field/text-field/textarea property sections use a grid with the shared gap.
- Checkbox/radio/switch/autocomplete property islands opt into the same grid on
  their produced content host; a gap on the declaration wrapper alone did not
  separate the rendered controls. Inert template/style/script children remain
  excluded from that layout rule.
- Form submit/reset actions use a wrapping flex row. Chromium's 15px-high
  super-compact buttons had only 8px between stacked rows (23px center distance).
  The row gives them horizontal separation without increasing their height.
- Theme comparison sections, native form fieldsets and the remaining property
  option groups use wrapping gaps. Whole label items wrap as units instead of
  splitting an input and its label across adjacent lines.

These are explicit demo opt-ins. Existing page links and their inline wrapping
remain unchanged; canonical select/autocomplete list rows are not restyled.
Buttons can become content-width when placed in an action row; this is the
approved demo composition, not a new component minimum-size policy.

## Chromium diagnosis

The original assertion is retained: after native tap focus, `End` then `x` must
append a character to the textarea property's `class` field. A focused element
alone is not enough to prove that native editing is working.

A new optional diagnostic copies the rendered page into fresh documents,
removes scripts and verifies that neither the playground runtime nor the custom
field constructor exists. It then edits the native preview textarea, scrolls to
the property input, activates it and types. No component handlers, force-focus,
`fill()` or programmatic input-value changes participate in these copies.

| Script-free layout variant | Appends `x` |
| --- | --- |
| Center tap | No |
| Tap at x=20, y=25 within the input | Yes |
| Native mouse click | Yes |
| Center tap with document scroll padding removed | No |
| Center tap followed by 500ms wait | No |
| Center tap with all page styles removed | Yes |

The failing center tap leaves `document.activeElement` on the input but the
document selection anchored near the previous textarea. The input's selection
stays at zero. Key events reach it without cancellation, but no `beforeinput` or
`input` event follows. A simple two-control native page does **not** reproduce
this result, so the evidence is specific to the rendered layout and touch
emulation; it is not proof that all Chromium inputs or physical touch devices fail.

This rules out a requirement for CEM runtime handlers in the reproduced failure.
It does not yet identify the responsible browser layout/editing mechanism or
justify a shared caret workaround. Some live-page repetitions pass, so preserve
both the failing evidence and successful repeats rather than treating an
incidental layout/timing change as a fix. The approved gaps are not claimed as
a repair for native editing.

The diagnostic is restricted to geometric mode so opening fresh documents cannot
change focus and accidentally repair the interaction-under-test. Normal pointer
mode retains the original assertion and never retries at the passing hit point.

## Reproduce

Use the existing theme/component/runtime builds. Geometry and interaction
acceptance are explicitly separate:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-demo-geometry --fields --geometry-only
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-demo-pointer --fields --themes=light --pointer=coarse
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-native-snapshot --fields --geometry-only --browser=chromium --pointer=coarse --themes=light --pages=cem-textarea --diagnose-native-editing
```

The last command writes `native-editing-diagnostic.json` in addition to the
geometry reports. Six geometric rows are not six successful native editing
checks: read the diagnostic's `edited` and native-event fields. Ordinary
interaction failures still write `failure.json` and exit unsuccessfully.

## Verification results

- **2,688 closed-page geometric conditions / 141,288 target observations** pass
  in Chromium and Firefox: both widths, fine/coarse media, all seven theme/system
  configurations and three densities. There is no document-width overflow.
  All **896 super-compact conditions** retain zero coupling floors.
- No non-link spacing candidates remain outside the preserved canonical select
  option rows. Per browser, the remaining observations are **1,764 inline-link**
  and **1,372 canonical option-row** candidates. These are repeated measurements,
  not unique controls or granted accessibility exceptions.
- The Light/coarse pointer batch accounts for all 192 planned conditions:
  **96 Firefox conditions pass; 95 Chromium conditions pass and one fails**.
  Chromium's final failure is the textarea property page at 320px/super-compact;
  earlier compact-density failures remain in the diagnosis. The run saves 62
  passing conditions before failure, and an explicit 33-condition narrow-page
  remainder run verifies the unaffected pages. No failed case is silently skipped
  or counted as a pass; full-theme pointer/open-state acceptance remains open.
- Comparisons with prior Light/coarse reports preserve the width and height of
  **441 inline option-row observations and 2,505 native checkable input glyphs**
  within 0.05 CSS px. Canonical declarations and tooltip code are unchanged.
- A focused 24-condition geometric check sets an inherited `--cem-gap-group:
  20px` on the content boundary. Every visible instance of the four new layout
  classes resolves a 20px gap; narrow pages remain within the document width.
- The declarative Nx gate passes from cache; changed probe modules pass Node
  syntax checks, and `git diff --check` passes.

Final local artifacts under `dist/reports/`:
`target-demo-geometry-final-{chromium,firefox}/`,
`target-demo-pointer-final-{chromium,firefox}/`,
`target-demo-pointer-remainder-chromium/`, `target-demo-gap-override/`, and
`target-native-snapshot-final/`. Earlier exploratory and interrupted batches are
superseded. `--widths=320` permits a narrow-only remainder run; the default
interaction command still includes the failing textarea condition.

## Next boundary

Retain the center-tap failure and seek physical-device/browser confirmation before
introducing shared focus/selection changes. Such a workaround would affect
application controls and needs a separate decision. Canonical super-compact
option rows remain intentionally unchanged and still need explicit spacing
classification. Inline-link/disconnected-label geometry, hybrid input, loaded
icon fonts, WebKit and physical assistive technology retain their earlier limits.

Modern Web Guidance's `form-factor-adaptation` informed demo grouping:
“Leave enough space around controls so extended hit areas do not overlap each
other”. The project density contract and the user's preservation requirements
remain authoritative.
