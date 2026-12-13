# Chooser root activation and option paint repair

Reviewed 2026-12-12. The root repair and timepicker paint are implemented.
The rich-select boundary described below was subsequently resolved by the
[bounded compiler/select implementation](forced-rich-label-implementation.md).
The subsequent [state/form checks](selection-chooser-state-verification.md) found
a demo form-ownership issue; the approved [boundary repair](selection-chooser-form-boundary.md)
now separates the alternate editor from the submitting form. These repairs do not close canonical
target-size findings or real-device accessibility acceptance.

## Implemented scope

The canonical color generator now includes the document root in the five
previously descendant-only theme rules. Existing container installation,
nested theme overrides, palette recipes and Projector behavior remain intact.
The production-output probe passes 48 states across Chromium and Firefox:
six themes, class/data attributes and root/body installation.

The theme's existing `--cem-select-*` family now owns two explicit forced-active
endpoints: the Native trust sRGB recipe and its matching HighlightText foreground.
Ordinary active/hover tokens are unchanged. Separate endpoints avoid changing
other consumers that still rely on automatic forced-color adjustment.

Timepicker consumes the pair together and applies `forced-color-adjust: none`
only to enabled active or hovered option rows. Disabled rows retain automatic
adjustment, including a transient disabled-plus-active state. Selected outlines
remain independent. No sizing, native-input behavior or tooltip rules change.

## Rich-select boundary

The owner approved canonical colors overriding authored rich-label text and
decorative backgrounds. The initial row-only exception exposes inline red/yellow
paint, measured at 3.72:1 in the retained pilot. Thus plain-label success is not
rich-label acceptance.

The initial implementation met the then-existing compiler policy:
[library `!important` declarations are suppressed](../../../docs/scoped-css-module-maps.md).
Ordinary component CSS cannot override inline text/background colors. The
attempted descendant rules were suppressed; they are retained as diagnostic
evidence, not shipped. An earlier candidate also exceeded the selector
specificity ceiling; the documented `:where()` form addressed that separately.
At that checkpoint, canonical `cem-select.xhtml` was restored byte-for-byte.

The [follow-up investigation](forced-rich-label-compiler-investigation.md) is now
complete. The owner approved a complete three-property reset bundle beneath a proven
forced-active guard in declaration/shared CSS, retaining instance restrictions
and explicit inline-important/user precedence. The subsequent
[production implementation](forced-rich-label-implementation.md) now admits that
bounded bundle and repairs canonical rich labels, with native regressions and
eight compiled-output browser profiles. This record preserves the earlier
failures and candidate evidence; no global demo bypass or content stripping is used.

## Verification

Evidence lives in `dist/reports/selection-chooser-repair-01/`:

- `roots-{chromium,firefox}/`: 48 production theme states and nested overrides.
- `matrix-*/`: 16 live profiles, Chromium/Firefox × requested light/dark ×
  normal/super-compact timepicker × forced/ordinary colors. Text spacing is
  applied. These check enabled hover, disabled hover, native input identity,
  retained selection while operating the select, committed native form value,
  popup placement and unchanged row size on hover. Rich labels are captured;
  **the default matrix does not assert that their unresolved paint is fixed**.
- `timepicker-forced-*.log`: focused paint/top-layer checks, including both
  schemes/densities, disabled-plus-active exclusion and inherited public pair
  overrides. This static paint fixture supplies the geometry variables normally
  owned by the shared controller; the live matrix checks actual placement.
- `rich-inheritance-retained/`: explicitly enabled rich assertions retain the
  unsafe candidate failure. Earlier pilots and suppressed-rule evidence remain
  in their original directories.

Visual review confirms visible active/hover time labels in Chromium light and
dark screenshots. Firefox's emulation still reports a light forced Canvas even
with a dark preference; this is not acceptance of a real dark OS palette.

The theme Phase 13 gate also verifies compact density on fine/coarse/hybrid input,
explicit super-compact sizing, nested resets and enlarged text. Its stale color
and layering presentation inventories now include the existing scrim tables;
full source-row and table-count assertions remain. The timepicker fixture now
uses the current controller-owned geometry contract instead of its retired
static anchor name. Initial assertion failures remain available.

A prerequisite build produced a missing-export error from
the generated native-generation declaration. A subsequent serialized Nx run
passes; the cause remains unattributed. Retain the failed log without claiming
a runtime source repair.

The style audit unit tests pass (9/9), but the full style gate retains five
findings in unchanged files: demo.css has a 1200px breakpoint, and src/styles.css
has chip/tabs/expansion binding mismatches. This task does not claim that gate
is green. Declarative verification and all seven focused timepicker stories pass.

All 559 earlier chooser artifacts and all 543 historical manifest inputs retain
their hashes.
No old failure, exit-143 outcome or separate keyboard evidence is rewritten.
The isolated chooser prototype and all dense original demo files are unchanged.

## Next bounded work

The approved compiler/select repair is complete; extend the chooser prototype to readonly/disabled time states, invalid
drafts, custom/disabled options and native form constraints. Assess multiple
selection only after those cases; stop before a new state/commit policy.
