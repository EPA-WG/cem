# MW-09 native-control evaluation

Evaluated 2026-12-04 against `dc469a7d` and the existing public contracts.
Status: staged migration accepted 2026-12-04 and implemented. Native headings and
normalized native spinner progress semantics preserve the existing disclosure,
switch and SVG/theme owners. Evaluation evidence below remains the pre-migration
baseline; implementation acceptance is recorded in TODO.

## Recommendation and decision boundary

| Area | Recommendation | Compatibility reason |
| --- | --- | --- |
| `cem-expansion` / `cem-accordion` disclosure | Retain the native button and shared `disclosure-panel` controller; do not substitute `details/summary`. | Per-section heading navigation, native disabled behavior, silent programmatic updates, collapse focus repair and sibling header actions are existing requirements. |
| Expansion heading | Prefer native `h1`–`h6` in a separate migration, keeping the validated `heading-level` API. | Removes redundant heading ARIA, but changing a live level changes the element tag. Retention of the focused header, summary, IDs and panel must be proven first. |
| `cem-switch` | Retain the checkbox with `role="switch"` for now. Revisit the native `switch` attribute after supported WebKit/physical-input acceptance. | Existing native form ownership works. Native appearance and drag handling are observable changes, and neither locally tested engine implements the attribute. |
| Linear `cem-progress` | Retain its existing native `<progress>`. | It already uses the proposed semantic owner and intentionally delegates numeric parsing to the browser. |
| Circular `cem-progress-spinner` | Prefer a native `<progress>` semantic owner in a separate migration, preserving normalization and the existing SVG visual. | Native semantics are feasible without a gradient rewrite, but the accessibility owner and its testing/consumer hooks change. |

**Accepted decision (2026-12-04):** stage the native heading/progress migrations
while retaining disclosure and switch behavior. No details substitution, switch
polyfill, theme-token change or SVG-to-gradient rewrite is included.

## Disclosure and heading compatibility

The [expansion contract](expansion-contract.md) supplies presence-only `expanded`,
`disabled` and `region`, a validated heading level (1–6, default 3), retained
summary/panel content, stable reciprocal IDs and an optional user-only
`cem-disclosure-toggle` notification. Programmatic expansion changes are silent.
The [accordion contract](accordion-contract.md) adds independent sections and
bounded panel scrolling; it does not add exclusivity or arrow-key navigation.

Native `details` retains its content and owns `open` and `toggle`. However,
`summary` has no native disabled control behavior. The probe's `summary disabled`
still opens with Enter, and programmatic `open` changes emit a non-bubbling
`toggle`. Adapting that to CEM would still require shared state synchronization,
event-origin policy, disabled activation suppression, focus repair and checkpoint
work. A `name` group would introduce unwanted exclusive behavior. These are not
reasons to replace the existing single activation owner. The relevant platform
behavior is specified in [HTML details](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element).

The guidance's `accordion` pattern explicitly allows a button inside a heading
when sections need heading navigation. Headings inside `summary` are not an
equivalent navigation contract across assistive technologies. The current ARIA
heading plus button follows the structural pattern described by the
[WAI accordion guidance](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/);
preferring a native heading is a semantic simplification, not evidence that the
current role/level combination is automatically inaccessible.

A native-heading migration must:

- Preserve level validation and live updates; do not freeze the level at creation
  or emit a fixed `h3` whose native rank disagrees with the requested rank.
- Preserve header/button, summary, panel and authored payload identity and focus
  when the heading wrapper's tag changes. If the renderer cannot do that, add a
  generic runtime capability before changing the component; no component script.
- Update the shared controller's `[role=heading]` activation guard, checkpoint
  validation, behavior identity and source-backed worker/fallback tests together.
- Reset native heading margins/typography through existing canonical tokens,
  preserving header targets, forced colors, fill layout and `header-actions`.
- Retain ordinary collapsed `hidden`; searchable disclosure is a separate
  beforematch/state policy, not an incidental effect of this migration.

## Switch compatibility

The [current declaration](../src/components/cem-switch/cem-switch.xhtml) already
uses a label-wrapped native checkbox, with native checked/default reset, form
submission, disabled/required behavior, input/change events and switch semantics.
It forwards naming/help attributes and consumes the shared indicator contract.

[WebKit's native switch design](https://webkit.org/blog/15054/an-html-switch-control/)
adds OS presentation and thumb interaction while retaining checkbox form APIs;
unsupported browsers render a checkbox. That supports progressive adoption,
but not a claim of uniform appearance or pointer behavior. The skill recommends
a feature-detected polyfill for unsupported engines. Adopting that fallback
would add appearance and drag behavior beyond this evaluation and must be an
explicit decision, implemented through the shared runtime if needed.

Before adoption, verify actual supported WebKit rendering, role/name/state,
keyboard, reset/external forms, touch scrolling/drag, indicator paint, inherited
tokens, forced colors and target geometry. Keep the current semantic fallback
until that evidence exists. Browser property detection alone does not establish
VoiceOver behavior. This acceptance belongs with MW-11, not an assumed pass here.

## Progress compatibility

The [spinner contract](progress-spinner-contract.md) normalizes in `progress-status`:
invalid/nonpositive max becomes 100; a present invalid value becomes 0; finite
values clamp to the range. Absence alone selects indeterminate mode. Author
attributes are retained. The graphic is a persistent SVG, not a live region or
focus target; reduced motion leaves a static incomplete arc. Forced colors use
canonical GrayText/Highlight mappings with automatic system adjustment.

[Native progress](https://html.spec.whatwg.org/multipage/form-elements.html#the-progress-element)
has a default maximum of 1. Passing raw spinner attributes through would change
the contract. For example, `value="5" max="0"` currently means 5/100 in the
spinner; native progress reports 1/1 in both probed engines. For
`value="bad" max="0"`, both return value 0/max 1, but Chromium reports position 0
and Firefox reports -1 (indeterminate). The existing native linear component
continues to delegate that behavior to its browser; this evaluation does not
silently unify the two contracts.

The implemented spinner migration keeps the root wrapper/SVG and adds one native
progress node as its semantic owner, with the SVG remaining hidden from AT.
Bind **normalized** `max`/`value`, omit value only for indeterminate mode, and
forward `label`/`describedby` to that node. Remove the wrapper's progress role and
range ARIA so there is exactly one progressbar. Keep the semantic node accessible
while visually hiding the native linear painting; do not use `hidden`,
`display:none` or `aria-hidden` on it, or place the visible SVG in native progress
fallback contents. Review the new part hook and update contract/tests before
shipping. Owner/SVG identity, range values, tab skipping, event neutrality,
reduced motion, theme inheritance and forced colors must remain covered.

The guide's conic-gradient ring is a separate visual rewrite. It assumes a
percentage unless adapted for arbitrary max, needs fallbacks for typed `attr()`
and `background-clip:border-area`, and opts out of automatic forced colors for
the gradient. None is needed to adopt native semantics while retaining the SVG.
No theme owner or forced-color policy changes are proposed.

## Evidence and reproducibility

The checked-in [platform probe](../../../tools/cem-components/native-control-probes.mjs)
uses actual browser keyboard input and emits an explicit JSON observation report.
It is not a component implementation, a polyfill or a full acceptance suite.

| Probe, 2026-12-04 | Chromium 148.0.7778.96 | Firefox 150.0.2 |
| --- | --- | --- |
| Native input `switch` property | absent | absent |
| Details `name` / `::details-content` | present / supported | present / supported |
| Typed CSS `attr()` / border-area clipping | supported / unsupported | unsupported / unsupported |
| `summary disabled` opens via Enter | yes | yes |
| Programmatic details close emits toggle | yes, non-bubbling | yes, non-bubbling |
| Details retains draft input across close | yes | yes |
| Switch fallback Space/reset/FormData | unchecked/omitted, then checked/yes | same |
| Native and ARIA heading snapshots | level 3 + child button | level 3 + child button |
| Invalid progress value position | 0 | -1 |

Run from the repository with its configured Node/Yarn environment:

```sh
node tools/cem-components/native-control-probes.mjs
VITEST_MAX_WORKERS=4 yarn nx run cem-elements:test --excludeTaskDependencies --skipNxCache -- cem-expansion.stories.ts cem-accordion.stories.ts cem-switch.stories.ts cem-progress.stories.ts cem-progress-spinner.stories.ts progress-status.stories.ts
```

All **25 stories in six files passed** against current production declarations
and runtime. Reports are in `dist/reports/native-control-evaluation-2026-12-04/`.
These establish the current baseline, not acceptance of an unimplemented owner
migration. The probe's ARIA snapshots are automation observations, not physical
screen-reader results. WebKit, physical touch, NVDA/VoiceOver and the MW-10
theme/density target/reflow matrix remain outstanding.

Guides consulted through Modern Web Guidance: `accordion`, `switch`, `progress`,
`progress-ring`, `html`, and `accessibility`. The recommendations above distinguish
their native-first defaults from the existing CEM API and theme contracts.

## Migration delivery (2026-12-04)

Expansion now renders a native heading at the validated level. The shared
controller checks its native tag; disclosure behavior identity is v2. Render
engine 1.8.0 uses stable source-site identities for structural containers and
retains child nodes through wrapper replacement in direct and targeted patch
publication. Old explicit engine frames are refused before mutation. Tests cover
focused controls, draft edits, native and fallback moves, produced-child styles,
new identities and form-owner replacement boundaries.

Spinner semantics now belong to `progress[part=progress]`; `part=root` still owns
visual geometry and the persistent SVG. Shared normalization supplies native
value/max, and absent value is the only indeterminate state. There is one
progressbar with the original name/description API and no new focus or live region.
The [expansion](expansion-contract.md) and [spinner](progress-spinner-contract.md)
contracts document the updated hooks and retention rules.

The focused delivery gate includes source and isolated package archives,
canonical galleries/bundle, real keyboard input, live heading levels, invalid
progress values, forced colors and reduced motion:

```sh
yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --skipNxCache -- --native-controls-only --browser=chromium
yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --skipNxCache -- --native-controls-only --browser=firefox
```

Final acceptance and logs are recorded in [TODO](../../../docs/todo.md).
