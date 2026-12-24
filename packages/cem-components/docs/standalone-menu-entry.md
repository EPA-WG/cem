# Standalone menu entry review

**Keep the shared runtime unchanged pending a decision on delayed entry.**
The [Theme fixture](slider-trigger-startup.md#fixture-only-deferred-menu-entry)
fixed the two Enter paths it tested. Broader checks found that it can
override `focus-target="none"`, lose ArrowUp focus and leave a pointer
or ArrowDown opening on the trigger. This review covers a dropdown
containing a registered standalone menu. Generic dropdown content,
nested submenus, menubars and hover previews have separate focus rules.

## Entry contract

The [WAI-ARIA menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/#keyboardinteraction)
defines keyboard entry. CEM adopts both optional vertical arrows in its
[keyboard navigation design](../../../docs/cem-keyboard-navigation-design.md).
The [interaction design](../../../docs/cem-interaction-design.md) also
specifies click entry and focus target precedence.

| Input on enabled launcher | Opening | Automatic destination |
| --- | --- | --- |
| Enter or Space | One native button click | First eligible item |
| ArrowDown with key navigation enabled | Open through the native binding, zero clicks | First eligible item |
| ArrowUp with key navigation enabled | Open through the native binding, zero clicks | Last eligible item |
| ArrowLeft, ArrowRight, or vertical arrows on a launcher with key navigation off | Leave the key alone | Stay on launcher |
| Mouse click or tap | One native button click | First eligible item |
| Hover or interest preview | Outside the activation path | Preserve current focus |

The [native binding](../../cem-elements/src/lib/native-popup-binding.ts)
requests entry on click. The [dropdown](../../cem-elements/src/lib/popup-capability.ts)
passes first or last intent to the [menu](../../cem-elements/src/lib/composite-menu-capability.ts).
Arrows go through a separate keydown branch. An activation rule based
on click detail alone misses that branch and distinguishes neither user
intent nor every assistive input source.

## What happened in the browsers

The [review](../../../tools/cem-components/standalone-menu-entry-review.mjs)
used the built capabilities in fresh 320px documents with a local button
and an external `trigger-for` button. Chromium 148.0.7778.96 and Firefox
150.0.2 ran keyboard and mouse checks. Chromium also ran emulated taps.
The comparison used the existing Playwright handoff and deferred-entry
fixtures together. Both launcher placements gave identical recorded
outcomes for corresponding cases. The probe changed no shared modules,
styles, sizing or gallery markup. It did not measure physical touch,
pen input, spoken output or target sizes.

For delayed cases, the probe added First, waited two frames, then
added Chosen and Last. It recorded focus after each step and after
Escape. In an **empty** menu the focusable container existed at opening.
In a **missing** case only the menu host existed. The table shows focus
after all three items arrived under automatic entry.

| Opening | Ready, both versions | Empty, runtime | Empty, fixture | Missing, runtime | Missing, fixture |
| --- | --- | --- | --- | --- | --- |
| Enter or Space | First | Body | First | Trigger | First |
| ArrowDown | First | Body | First | Trigger | Trigger |
| ArrowUp | Last | Body | Body | Trigger | Trigger |
| Mouse or emulated tap | First | Body | First | Trigger | Trigger |

When focus fell to the document body, Escape closed the popup but left
focus on the body. When the trigger kept focus, a successful dismissal
alone could conceal failed entry. No input was replayed. Per version
there were 248 trusted native clicks, 140 arrow openings without clicks
and 16 inactive arrow checks. Enter clicked before keyup and Space
clicked after keyup.

### Focus targets

The [surface resolver](../../cem-elements/src/lib/surface-references.ts)
owns focus policy on the dropdown. The menu supplies a possible
destination. Resolve policy before recording any deferred movement.

- **None.** The runtime suppressed shared movement. With a missing
  container, the fixture still moved focus on Enter and Space in eight
  cases across the two engines and both launcher placements. It recorded
  a pending request during menu lookup before the resolver returned
  for `none`. Native autofocus still worked with `none`.
- **Explicit targets.** A valid scoped name or typed reference won over
  the automatic endpoint, including on ArrowUp. A typed ID literally
  named `none` still identified its element. An available target inside
  the popup but outside the delayed menu kept focus through item arrival.
  With competing autofocus, the browser focused the autofocus item
  first and CEM then focused the valid explicit target.
- **Auto.** Eligible autofocus took precedence over menu order. Otherwise
  the requested first or last item was the destination.
- **Invalid references.** Disabled, outside and unresolved targets emitted
  `interaction-focus-target-invalid` once per case. Ready items received
  the directional fallback. Late named and typed targets were absent
  at lookup. The audit compares these cases to the semantic fallback
  for that opening. Re-resolving later to move focus a second time could
  overwrite a user's choice.
- **ARIA-disabled items.** A visible first button with
  `aria-disabled="true"` remained in the menu's navigation list, but
  the surface resolver rejected it and focus stayed on the trigger.
  This occurred on Enter and mouse activation in both versions.
  Keep navigation and invocation distinct as described by the
  [menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#keyboardinteraction).
  Test initial entry separately from arrow navigation and guard against
  invoking an unavailable command.

### Findings by version

Each row covers 404 fresh documents. A case counts once even when it
also missed return focus. The delayed-target cases include invalid
references that fell back to automatic entry.

| Version | Focus fell to body | Missed entry from trigger | None overridden | ARIA-disabled first item | Total with findings |
| --- | ---: | ---: | ---: | ---: | ---: |
| Built runtime | 44 | 52 | 0 | 8 | 104 |
| Existing fixture | 8 | 32 | 8 | 8 | 56 |

The eight fixture body-focus losses all followed ArrowUp. All 220
additional target-precedence controls passed. The raw failures and
early Tab observations from the [slider investigation](slider-trigger-startup.md)
remain separate.

## Decision before implementation

**When ArrowUp opens an incomplete menu, which item should receive focus?**
I recommend the last eligible item in the first nonempty set observed
by menu synchronization. Move focus once. In the staged example that
would be First, even though Last appears two frames later. This rule
also works for menus that stream items. Guaranteeing the final item
requires an explicit completion signal. An arbitrary delay cannot
establish that the list is complete.

### Proposed fixture boundaries

1. Apply explicit targets, `none`, autofocus and invalid-target diagnostics
   first. Preserve the directional fallback when it is actually requested.
2. Carry one first/last request for the same opening. Use the existing
   native activation and arrow routes. Include click and tap consistently
   with ready-menu behavior. Exclude previews, generic popup content and
   nested menu entry.
3. While waiting, require the original focused trigger or the focused
   empty container in the same live popup. Transfer before removing the
   container's temporary `tabindex`. Cancel on focus departure, closing,
   disabling, replacement, disconnect or a superseding invocation.
   Reopening creates a new request. Verify focus remains at an outside
   destination and no late work runs after Escape or Tab.
4. Exercise both launcher placements and repeat the previous cancellation
   controls. Keep shared implementation and acceptance gated on review.

## Reproduction

Use built local dependencies and fresh batch identifiers for each
launcher placement. The collectors save raw events. The
[report](../../../tools/cem-components/standalone-menu-entry-report.mjs)
exits 1 when it records findings. This is expected for the two reviewed
batches. Their raw files, observer logs and reports are under
`dist/reports/standalone-*` with 01 for external and 02 for internal.

```sh
base=dist/reports/standalone
for batch in 03 04; do
  placement=
  if test "$batch" = 04; then placement=--internal; fi
  for engine in chromium firefox; do
    for arm in runtime fixture; do
      node tools/cem-components/standalone-menu-entry-review.mjs "$base-entry-$engine-$arm-$batch" "$engine" "$arm" $placement
      node tools/cem-components/standalone-menu-entry-review.mjs "$base-targets-$engine-$arm-$batch" "$engine" "$arm" $placement --targets
    done
  done
  node tools/cem-components/standalone-menu-entry-report.mjs dist/reports "$batch"
done
```
