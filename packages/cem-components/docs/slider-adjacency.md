# Native range thumb adjacency

The [midpoint follow-up](mw-software-review.md#native-range-inputs) tests
the repaired rail. This report retains the original unpartitioned hit areas.

**MW-10 remains open.** At 100/100, all 84 leftward mouse drags from
the shared center reached the end input. The non-crossing constraint
kept the end at 100. None moved the start, the only thumb that could
open the range. Keyboard users could move the start to 95 in every
profile. No runtime, CSS, sizing or native event behavior changed.

## What received input

The [gallery form](../playgrounds/cem-slider-gallery.html) has two
projected native inputs named minimum and maximum, in that order, with
a step of five. The [contract](slider-contract.md#state-and-range-contract)
permits equal values. The end input received every shared-center press
in this fixture. No integer sample along the shared horizontal centerline
hit the start thumb at equality. This does not map the entire painted area.

| Starting values | Mouse drag | Emulated touch tap |
| --- | --- | --- |
| 25/75 | All 168 center drags moved the intended thumb | All 168 center taps reached the intended thumb |
| 45/50 at 1280px | Both centers worked in 42/42 profiles | Both centers worked in 42/42 profiles |
| 45/50 at 320px | 28/42 start-center drags moved the end to 45. All 42 end-center drags worked | 28/42 start-center taps moved the end to 45. All 42 end-center taps reached the end |
| 50/50 | 84/84 left drags left both at 50. All 84 right drags moved the end | All 84 taps reached the end |
| 0/0 | All 84 right drags moved the end | All 84 taps reached the end |
| 100/100 | All 84 left drags left both at 100 | All 84 taps reached the end |

The **224 failures** comprise 56 wrong recipients at 45/50 and 168
blocked left drags at equality. A shared tap has no directional intent,
so its recipient is recorded without scoring it as a start or end attempt.
These are repeated interactions across profiles, not 224 distinct controls.

## Close values at 320px

The input spans 238 CSS px at 320px and 1,198 at 1280px. For a five-unit
gap the expected separation is 5% of the travel left after subtracting
the native thumb extent. The wide profiles had 57.5–58.9px between
centers. At 320px, measured geometry and trusted press routing agreed.

| Density and pointer | Thumb extent | Center separation | Start-center recipient |
| --- | ---: | ---: | --- |
| Normal, either pointer | 48px | 9.5px | End |
| Compact, emulated touch | 48px | 9.5px | End |
| Compact, mouse | 24px | 10.7px | End |
| Super-compact, either pointer | 20px | 10.9px | Start |

These are measurements of existing CEM theme sizes. The exposed start
segment contained 9–11 integer samples on the horizontal centerline.
Pressing halfway across that segment reached start in all 42 mouse and
42 emulated touch trials. In 28 taps the start moved to 35. Reaching
that edge does not establish an adequate target or an exception.

Two Firefox Contrast Light edge drags (normal and super-compact) showed
trusted start input and a changed form value without a captured
`pointerup` or `change` at the immediate snapshot. Keep both incomplete.
A separate check of those two profiles captured release and change in all
20 immediate snapshots. It did not establish why the earlier events were
absent. The original strict audit stopped on missing release. The report
now lists incomplete traces separately and still exits nonzero.

## Evidence boundaries

- Chromium 148.0.7778.96 and Firefox 150.0.2 ran 168 profiles across 320
  and 1280 CSS px, mouse and emulated touch, three densities, Light, Dark,
  Contrast Light, Contrast Dark, Projector and Native with both system schemes.
  The working gallery already included the page's text-scale opt-in.
- Each trial starts from form reset and native keys. The probe uses the
  actual LTR input rectangles, scans the horizontal hit map and drives
  absolute coordinates without locator retries. Mouse drags move outward
  by 15% of native travel. It records trusted down, release and value events,
  input identity, focus and native form entries. No script sets range values.
- All 1,344 keyboard attempts entered via Tab or Shift+Tab, moved the
  intended endpoint one step outward and delivered trusted input and
  change. All observed pairs stayed ordered, on step and consistent with
  form serialization. Keyboard success does not resolve pointer failures.
- Retain the [original narrow failure and 504 trusted hits](collection-picker-target-ownership-review.md#native-range-thumbs-separate-evidence-and-limits).
  Touch here means emulated taps only. Physical touch and pen dragging
  each need separate hardware verification. No RTL, arbitrary-step or
  conformance claim follows.
- The initial 24-profile Light pilot inherited the gallery toolbar's
  super-compact minimum in coarse compact, yielding 20px. Keep it separate.
  The full run restores the existing pointer matrix's normal parent before
  applying each content density and checks the resulting extents.

## Reproduction

Use the built playground dependencies and fresh output directories.
The runner records all profiles. The independent audit checks 714 mouse
attempts and 630 emulated taps and exits 1 for retained failures or
incomplete traces. Inspect the JSON even on failure.

```sh
d=dist/reports/slider-adjacency-02
node tools/cem-components/slider-adjacency.mjs "$d"
node tools/cem-components/slider-adjacency-report.mjs "$d" > "$d/audit.json"
```

Run the focused release check independently.

```sh
node tools/cem-components/slider-adjacency.mjs dist/reports/slider-adjacency-release-02 --release-check
```

Local `dist/reports/slider-adjacency-01`, `slider-adjacency-pilot-01`
and `slider-adjacency-release-01` retain the main, preliminary and
focused records respectively, with SHA-256 manifests. The audit reproduced
byte for byte and rejected altered trust, coordinates, ordering, form,
focus, sizing and missing-trial evidence.

## Follow-up

The [two-track fixture](slider-split-tracks.md) led to an
[opt-in split layout](slider-split-layout.md). Its [packaged verification](slider-firefox-traces.md#standard-runner-verification)
covers a separate price form. The [original form pilot](slider-playgrounds.md#original-price-form-pilot)
adds a checkbox to change layout on the same inputs. It starts on the shared
track and its original pointer failures remain open.
