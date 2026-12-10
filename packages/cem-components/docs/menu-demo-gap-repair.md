# Menu demo spacing repair

The menu property page now groups only its `aria-label` and `class` fields in
shared `.property-fields`. The property and gallery utility-link paragraphs use
shared `.demo-link-group` wrapping and gaps. Separator dots are removed; anchor
contents, destinations and order are unchanged. Both field declarations and slice
bindings are unchanged. Gallery sentence links and the five property radio groups
retain their existing layout.

This applies the [ownership review](menu-spacing-ownership-review.md) without
changing canonical components, rows, supplemental tooltips, density tokens or
native interaction timing. Super-compact retains zero zone/guard/halo floors.

## Verification

Fresh reports are stored separately from the original menu matrices and ownership
witness. The 24-condition Light-theme narrow geometry pilot clears demo spacing
candidates in both engines, both input profiles and all three densities. Its
property fields keep their dimensions. Ten Firefox gallery button rectangles
have approximately 0.000015px height differences; the raw values remain recorded.

Both full matrices pass **672 unique conditions**, including **224 super-compact**
each: four pages × two engines × two widths × two input profiles × seven
theme/system-scheme combinations × three densities. All eight batches exit zero.

| Evidence | Result |
| --- | ---: |
| Pointer conditions | 672 passed, 0 failed |
| Text-spacing/keyboard conditions | 672 passed |
| Exact control restorations | 23,016; 0 differences |
| Pointer changed states | 6,552 |
| Keyboard open states / interaction checks | 15,960 / 18,312 |
| Passing popup viewport checks | 3,528 |
| Compared native control width/height pairs | 141,288; 0 differences |
| Initial spacing candidates | 448 → 0 |
| Changed demo-owned candidates | 6,412 → 0 |
| Separate popup/background candidates | 840 → 840 |

The before/after audit matches the exact configuration set against the retained
baseline, then matches target identities/order and changed-state names. It compares
native control widths and heights in initial and changed states, excluding anchors
whose wrapping intentionally changes. It also checks each navigation target's
conflict indices against the baseline: popup/background edges are unchanged, not
filtered. Anchor markup and field declarations match the pre-change source.
The pilot's tiny Firefox differences remain in its raw report; none occurs in
the full before/after comparison.

`dist/reports/menu-gap-verification.json` records the reconciliation;
`menu-gap-exits.json` records process exits. Each full batch directory retains
observations and its run log; `menu-gap-logs/jobs.json` records exact commands.
The original `menu-pointer-full-*`, `menu-spacing-full-*`, ownership witness,
initial cleanup failures and earlier native-input failures remain intact.

The declarative architecture gate and `git diff --check` pass. No fixture timing,
assertion, production behavior, shared CSS or canonical token changes were needed.

Reproduce each full batch with `browser` set to `chromium` or `firefox` and `width`
to `1280` or `320`:

```sh
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/menu-gap-pointer-$browser-$width \
  --menus --collect-failures --browser=$browser --widths=$width
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/menu-gap-spacing-$browser-$width \
  cem-menu,cem-menu-gallery,cem-menu-keynav,cem-menu-keynav-rtl \
  --spacing-interactions --browser=$browser --width=$width
yarn nx run @epa-wg/cem-components:verify-declarative
```

The raw geometry inventory includes popup/background neighbors; it does not
establish conformance or physical-device hit areas. Earlier native failures and
independent keyboard evidence remain separate and unresolved by this demo repair.

## Next

Dedicated spacing/target registration remains **117/122 page compositions**.
Continue source-editor property/gallery, then workspace property/gallery and the
playground index. Reconcile remaining exceptions before closing MW-10.
