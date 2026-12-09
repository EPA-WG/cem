# Text, icon and avatar demo-spacing review

This follow-up reviews the 616 field/radio and 1,260 utility-link candidate
observations from the [family matrices](identity-spacing-pointer-evaluation.md).
Counts are repeated configurations, not unique controls or conformance findings.

## Ownership and changes

The nine property text fields account for 504 closed observations: text/class on
text; image/label/aria-label/class on icon; label/initials/class on avatar. Each
contributes 56 observations across widths, browsers, themes and pointer profiles.
All occur in super-compact density. Text's kind and variant radios contribute
112 more narrow-screen super-compact observations (28 each for none/output and
body/data). The canonical controls keep their sizes; their demo owners supply
separation instead.

Text and avatar property hosts now use `property-fields-host`; the icon property
section uses `property-fields`. Text's kind and variant choices use
`property-options` columns. These existing shared demo classes provide gaps
without changing labels, fieldset/legend semantics, control order, names, values,
bindings or canonical target minima. Other radio layouts have no recorded
conflicts and retain their arrangement.

All six utility paragraphs use `demo-link-group`, replacing middle-dot separators
with shared wrapping/gap layout. Anchor hrefs, contents and order are unchanged.
The 1,260 candidate observations all belong to these utility rows: three links on
each text/avatar page, two on the icon property page, and Automated stories on
the icon gallery. Each contributes 84 narrow configurations. The icon gallery's
Property playground link had no baseline conflict but shares the same row.

Sentence-embedded component references, font-provider Search all links and the
projected Details link are separate from utility navigation. They have no
recorded spacing conflicts and retain their markup. No separate Related list
appears in this inventory. Links are not classified as inline exceptions merely
because they render inline.

No shared CSS, component declarations, theme tokens or runtime behavior change.
The specimen's approved focus-reveal owner and supplemental tooltips remain.
Modern Web Guidance's `form-factor-adaptation` guidance supports wrapping existing
rows (`flex-wrap: wrap`); the explicit super-compact policy is preserved rather
than replaced by generic target-size recommendations.

## Regression checks and reproduction

Closed and changed-state pointer assertions now reject non-link and grouped
utility-link conflicts for this family. Existing native editing, radio choices,
Details activation, semantic/geometry inspections, focus visibility and exact
restoration assertions are retained. Each full matrix plans 1,008 conditions:
six pages, two engines, two widths, two pointer profiles, seven theme/system
scheme combinations and three densities. Remote fonts remain blocked.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/identity-gap-pointer --identities --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/identity-gap-spacing-1280 cem-text,cem-text-gallery,cem-icon,cem-icon-gallery,cem-avatar,cem-avatar-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/identity-gap-spacing-320 cem-text,cem-text-gallery,cem-icon,cem-icon-gallery,cem-avatar,cem-avatar-gallery --spacing-interactions --width=320
```

Reports here are split as `identity-gap-{pointer,spacing}-{browser}-{width}`.
The narrow Chromium keyboard-spacing pilot passes 18 conditions. The pointer
pilot reproduces the earlier Chromium coarse/normal icon-label restoration
failure: Settings is appended to the retained draft. Its raw event trace is
preserved in `dist/reports/identity-gap-pointer-pilot/failure.json`, separately
from the original `identity-pointer-pilot/failure.json`. No caret workaround,
automatic retry or relaxed assertion is introduced. Full-run outcomes remain
separate from those raw failures and passing keyboard evidence.

## Verification and next steps

All **1,008 pointer conditions pass**, with 12,936 closed targets and 39,816
changed-state targets across 2,352 observations. Closed candidate observations
fall from **1,876 to zero** (616 field/radio and 1,260 utility-link observations);
changed-state candidates fall from **5,320 to zero**. These are repeated
configuration observations, not unique controls or conformance counts.

Across all 336 super-compact page conditions, **2,296 closed and 8,680
changed-state non-link control widths/heights are unchanged** against the prior
family matrix (using the approved reveal follow-up for icon gallery). The
**4,928 initial component-content root widths/heights** also match. Position
changes and intentional utility-link wrapping are excluded from that dimension
claim. Aggregate evidence is in `dist/reports/identity-gap-verification.json`.

All **1,008 text-spacing conditions pass**, with **12,936 exact control
restorations**, zero restoration differences and **4,704 changed-state
observations**. Keyboard traversal, focus visibility, projected link activation
and specimen scrolling/restoration remain checked independently of the pointer
editing results. The Chromium pilot failure remains open despite both passing
full matrices. Anchor identity, modified-module syntax, diff and the Nx
declarative architecture gate pass.

After this review, the next family is surface, media-preview and data-view.
Coverage registration remains 92/122 pages (30 remain). Preserve the earlier
Firefox native-select failure and separate keyboard evidence, Chromium editing
failures, canonical paginator findings and physical-device/spoken-AT limits.
No geometric inventory alone establishes conformance. Context may be cleared
after commit/push; resume from this report, `docs/todo.md` and the working tree.
