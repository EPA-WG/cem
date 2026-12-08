# Chip, app-bar and sheet spacing/pointer evaluation

This batch adds dedicated text-spacing and pointer checks for the six chip,
app-bar and sheet property/gallery pages. The chip gallery attribute inventory opts into existing demo-table wrapping;
component, theme, supplemental tooltip and super-compact sizing are unchanged.

## Native routes and observations

Chip routes toggle the native button, verify `aria-pressed`, measure the toggled
state and restore the initial value. Keyboard coverage uses Enter/Space and
focus checks; pointer coverage uses native click or emulated tap.

The app-bar property route selects projected content through its native radio
group, checks title/action containment and absence of overlap, activates the
Account button and restores fallback content. No application-side account
behavior is invented. The gallery route inspects the passive Compact application
heading example: its projected `h1` and pathname remain visible and contained.
It explicitly reports passive semantic/geometry inspection, not pointer
activation of an otherwise passive element.

The sheet property route edits its retained native field and resets the form
through its native Reset button. The gallery route opens the sheet through
native visibility choices, edits the field, closes and reopens it, verifies that
the edit survived, then restores the original value and closed state. Opening
and closing do not synthesize dismissal or move focus as a dialog would.

Every pointer route records whole-page geometry in its active state; the sheet
gallery records both opening and reopening with the retained edit. Text-spacing
routes measure these states while overrides remain active; the persistent-sheet
keyboard route additionally records its pre-edit baseline. Candidate counts
remain available for ownership review rather than being suppressed or repaired
by changing density rules.

## Reproduction

Each matrix has six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
The native theme includes system light and dark. Remote fonts remain blocked
consistently with previous family evaluations.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/composition-pointer --compositions
node tools/cem-components/text-reflow-probes.mjs dist/reports/composition-spacing-1280 cem-chip,cem-chip-gallery,cem-app-bar,cem-app-bar-gallery,cem-sheet,cem-sheet-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/composition-spacing-320 cem-chip,cem-chip-gallery,cem-app-bar,cem-app-bar-gallery,cem-sheet,cem-sheet-gallery --spacing-interactions --width=320
```

Full reports are split under
`dist/reports/composition-{pointer,spacing}-{browser}-{width}`. Text-spacing
checks assert line/letter/word/paragraph overrides, non-source clipping and text
edges, document overflow, and exact control-style/typography/dimension restoration.
Pointer checks assert the requested input media and canonical density floors.
No fixture-only identifiers are added; tests use existing legends,
public control names and native semantics.

The chip gallery is rerun after its wrapping edit under
`composition-chip-repair-pointer` (168 configurations) and
`composition-chip-repair-spacing-{1280,320}` (84 each). Substitute these rows by
browser/page/theme/scheme/density/pointer/width key when auditing the combined
matrix. The interrupted Chromium/320px spacing batch is rerun in full. Its
original failure remains under `composition-spacing-initial-chromium-320`.

## Documentation-table repair

Chromium Light/normal/fine at 320px initially reported a 367px document under
text spacing. The chip gallery's attribute inventory expanded around long
contract text. Applying the existing `demo-table` class permits emergency cell
wrapping, preserving its caption, headers and all text. No new CSS, clipping,
scroll region or canonical control rule is introduced. This follows the
established demo-owned table repair and the form-factor guidance to “Make the
element that is too wide fit instead.” The responsive-table guide's header
relationships remain intact; a stacked/hidden-header transformation is unnecessary.

## Verified results and spacing inventory

Both **1,008-condition matrices pass** after the documentation-table repair.
Text-spacing checks complete **17,136 exact control restorations** and **1,344
state observations**, with no documentation/example clipping, text-edge overflow
or document overflow. Pointer routes record **1,176 state observations**;
**168 app-bar gallery conditions are explicitly passive inspections**.

Closed inventories contain **16,296 targets** and pointer state inventories
contain **20,160 targets**. Canonical density floors match every recorded target.
All **268 super-compact native-control widths and heights** compared with the
Light/320px pilot are unchanged. The pointer pilot passes 72 conditions and the
Firefox Light/fine/320px spacing pilot passes 18. The post-repair chip gallery
passes all 168 pointer and 168 text-spacing configurations. Modified-tool syntax,
diff checks and the Nx declarative architecture gate pass.

| Candidate ownership to review | Closed observations | Pointer state observations |
| --- | ---: | ---: |
| Chip property fields | 168 | 168 |
| App-bar property fields | 112 | 112 |
| Sheet property fields | 224 | 224 |
| Sheet gallery form actions | 56 | 112 |
| Links across the six pages | 1,596 | 1,680 |

These are repeated observations, not unique controls or conformance verdicts.
The 504 property-field observations should be reviewed using shared demo gaps
first. The sheet gallery form actions are Reset filters and Apply filters in
Native form ownership: all 56 closed observations are Chromium super-compact
cases with 15px-tall actions. Review the authored form-action spacing separately
before proposing canonical changes. Links require a separate utility-versus-
inline-prose classification; do not infer an exception from their paragraph
parents. No chip-toggle or app-bar action candidate is recorded in these runs.

Dedicated spacing/target fixtures now cover **64 of 122 page compositions**;
**58 remain**. Next review these demo-field/form-action gaps and classify the
links, then extend checks to card, badge and alert property/gallery pages.

## Acceptance boundaries

This is automated geometry, native browser input and emulated-pointer evidence,
not physical-device, spoken-AT or WCAG conformance acceptance. Whole-page target
rectangles and spacing circles identify candidates; they do not establish
exceptions or actual touch usability. Passive inspections are reported separately.

Keep the raw Firefox native-select tap→Home/Enter failure from the table family
and its separate passing keyboard evidence. This batch does not exercise or
close that route. Canonical paginator spacing, earlier Chromium native-editing
and physical-device/AT acceptance remain open.

After commit/push and completion of the matrices, context may be cleared.
Resume from this report, `docs/todo.md`, `CLAUDE.md` and the working tree.

The subsequent [demo-spacing review](composition-demo-gap-review.md) applies
shared property/form-action gaps and utility-link wrapping, retaining the
sentence-embedded references separately. Use that report for the current handoff.
