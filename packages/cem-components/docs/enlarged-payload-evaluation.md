# Enlarged-text batch: tab, step and tree-item

Date: 2026-12-06. Follow-up to the
[surface/media-preview/data-view batch](enlarged-preview-evaluation.md).

## Scope

The native enlarged-text runner accepts the six property/gallery pages for
`cem-tab`, `cem-step` and `cem-tree-item`. These are passive payload components;
the consuming tabs, stepper and tree own interactive presentation.

- Standalone payloads: verify projected text containment, inherited direction
  and absence of independent roles or focus stops. Empty payload roots remain
  valid. Native property controls edit labels, select projected content, toggle
  payload state options, exercise RTL and restore the original state.
- Tab consumer: disabled tabs remain unavailable and arrow navigation skips them;
  the retained Draft input remains editable and its value is restored.
- Step consumer: arrow navigation does not select, Enter advances to the optional
  step, and Space cannot revisit the completed non-editable step. The owner’s
  public `selectedIndex` API resets selection after this deliberate refusal.
- Tree consumer: disabled descendants are skipped; End stays on the only enabled
  node, and keyboard collapse/expand restores the authored expanded branch.

All five authored theme examples receive owner geometry and semantics checks.
Activation and editing checks use the representative Light consumer. Stepper
header-scroll checks exercise all five theme examples with Home/End and verify
each status text range fits inside the scrollport. Standalone examples and
property controls inherit the runner-selected theme. This complements the
[full consuming-owner navigation checks](enlarged-navigation-evaluation.md),
rather than claiming every keyboard permutation in every fixed-theme sample.

## Findings and corrections

The initial probes incorrectly assumed that the property payload was a direct
child of its `.properties` host. The runtime produces an intervening declaration
instance; the locator now selects the first matching payload beneath that host.
No runtime marker or generated tag name is used.

The gallery probes also initially expected disabled tree items to receive focus
and a completed non-editable step to accept return activation. The existing
[tree contract](tree-contract.md) and [stepper contract](stepper-contract.md)
require disabled skipping and editable-return eligibility. The probes now
verify those behaviors, without changing the controls.

A separate Chromium reflow failure was real: at 400% zoom, the tree-item gallery
needed 327px in a 316px viewport. Its attribute-reference table retained the
intrinsic width of the long `resource/file/configuration` classification text.
The gallery now applies `overflow-wrap: anywhere` to its top-level documentation
table. This preserves native table structure and allows text to wrap without
clipping. Canonical components, tokens, tooltips and density policies are
unchanged.

A second diagnostic flagged the stepper’s offscreen Optional status in the narrow
horizontal header row. That row already owns horizontal scrolling. Rather than
suppressing the diagnostic, the final probe uses Home/End in all five themed
steppers and verifies that each Complete/Optional text range becomes fully
visible within the row’s focus clearance. Selection remains on the first step.
The raw clipping candidates remain in the evidence; this check distinguishes
reachable scrolled content from lost text.

## Verification

All **630 final native conditions** pass on Chromium 148.0.7778.96 and Firefox
150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

The final matrix combines 525 conditions from the five other pages with 105
extended step-gallery conditions. Those final gallery runs replace the earlier
step-gallery rows; they are not counted twice. All full runs and the extended
gallery runs complete successfully.

All 8,295 focus checks, 7,245 passive payload/text observations, 1,575 consuming
owner observations and 1,050 header-status scroll observations pass. These
include repeated property states and individual gallery examples, not extra
matrix conditions. Document reflow, native zoom calibration, page-error checks
and reset geometry pass. All 210 super-compact conditions retain zero target
floors; 126 super-compact configurations restore baseline geometry after reset.

The raw measurements retain 70 Optional-status clipping candidates across 14
normal-density 400% page-zoom conditions (seven in each browser). All are within
the scrollable header rows verified above; no additional example or
documentation clipping candidates remain. The probe keeps these raw diagnostics
and independently proves keyboard reachability.

There are 18 HTML pages remaining in the broader stressed-interaction inventory.
Next: option, option-group and theme-switch property/gallery pages (six).

Eight 320px forced-color configurations pass for the repaired tree-item gallery:
Chromium/Firefox × light/dark system scheme × normal/super-compact density.
The attribute table and document fit the viewport, wrapping remains enabled,
and super-compact floors remain zero.

All 25 focused tab, step, tree-item and tooltip stories pass, together with the
declarative architecture gate.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-payload-firefox-page-2026-12-06 firefox-page \
  cem-tab,cem-tab-gallery,cem-step,cem-step-gallery,cem-tree-item,cem-tree-item-gallery \
  --interactions --assert-reflow
```

The final step-gallery reruns use
`dist/reports/enlarged-payload-scroll-<mode>-2026-12-06` and the single fixture
`cem-step-gallery`.

Repeat with `chromium-page` and `firefox-text`; `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.

Coverage applies to the authored payloads and consumers. It does not replace
arbitrary application composition tests. WebKit, physical keyboard/touch and
assistive-technology acceptance remain open under MW-10/MW-11.
