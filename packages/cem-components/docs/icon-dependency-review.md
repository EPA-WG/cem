# Who loads the icon button's dependencies?

**Keep automatic standalone loading.** A single button loads its icon
from either public entry point. Two sibling buttons fetch that same icon
file once, yet each renders a live declaration. The registry rejects the
second one. Giving the page an additional declaration leaves both nested
attempts in place. Removing the nested declaration alone would break
standalone consumers and leave 117 of 120 shared-header pages without
an explicit icon provider.

## Dependency paths

- The [icon-button contract](icon-button-contract.md) promises automatic
  loading. The [declaration](../src/components/cem-icon-button/cem-icon-button.xhtml#L9)
  emits a relative `cem-icon` declaration **per rendered button or link**.
- The [package exports](../package.json) expose individual XHTML under
  `./components/*` and the generated `./components.xhtml`. The
  [installed import map](../playgrounds/bundle.importmap.package.json)
  resolves expanded individual URLs to `src/components/`. Selecting
  `components.xhtml#cem-icon-button` loads that fragment. Its
  [section base](../build/README.md) preserves the individual file's
  relative URL, so the next request goes to
  `src/components/cem-icon/cem-icon.xhtml`. The presence of another
  fragment named `cem-icon` in the bundle does not register it.
- The [shared header](../playgrounds/cem-gallery-page.xhtml) declares
  the button and Theme switch. The [switch](../src/components/cem-theme-switch/cem-theme-switch.xhtml)
  declares the button again and renders a trigger and six choices.
  Together with the index link that yields eight icon declarations.
  [Navigation](../src/components/cem-nav/cem-nav.xhtml) also declares
  the button. The button dependency therefore has its own collisions.
- The [standalone story](../src/components/cem-icon-button/cem-icon-button.stories.ts#L11)
  rewrites the nested icon URL when importing raw XHTML.
  [Theme](../src/components/cem-theme-switch/cem-theme-switch.stories.ts),
  [navigation](../src/components/cem-nav/cem-nav.stories.ts) and
  [app bar](../src/components/cem-app-bar/cem-app-bar.stories.ts)
  stories load both explicitly. [Studio](../../cem-studio/src/shell.js#L477)
  installs bundle declarations through a custom declaration tag. These are
  source observations only. The browser results below cover the normal
  playground runtime.

## Authored playgrounds and package contents

The [collector](../../../tools/cem-components/icon-dependency-review.mjs)
compared the selected CEM-ML declaration tags and sources in all 122
authored HTML pages with their extracted `dist/` copies. All 120 pages
using the shared header have playground exports. The two menu keyboard
fixtures have neither that header nor individual exports.

| Explicit page declarations | Shared-header pages |
| --- | ---: |
| Button only | 85 |
| Neither | 32 |
| Icon only, the icon property page and gallery | 2 |
| Both, the bundle page | 1 |

The local npm archive also contained a legacy Material `dist/icon.html`
outside this inventory. It has no matching authored playground or public
playground export. This review used existing build outputs and makes no
claim about its presence in a clean release build.

## Observed registration and focus

Chromium 148.0.7778.96 and Firefox 150.0.2 each loaded the workspace
and a separate installation extracted from five local npm archives.
Each visit used a fresh 320×900 context with external requests blocked.
Standalone consumers declared only the button. The sibling fixture
placed a Playground link before the Theme button. Each completed case
had the same owners and rejection counts across both browsers and both
delivery paths.

Counts below are per visit. Both tags had exactly one accepted live
declaration each. Every other connected declaration of these tags had
`cem-element.registry_same_scope_duplicate`. The request column counts
individual icon XHTML requests, excluding bundle requests.

| Consumer | Icon owner | Icons rejected | Button owner | Buttons rejected | Icon requests |
| --- | --- | ---: | --- | ---: | ---: |
| One button, individual or fragment | Button | 0 | Page | 0 | 1 |
| Siblings, individual or fragment | Button | 1 | Page | 0 | 1 |
| Index | Header button | 7 | Shared header | 1 | 3 |
| Slider gallery | Header button | 7 | Page | 2 | 3 |
| Icon gallery | Page | 8 | Shared header | 1 | 4 |
| Icon-button gallery, extended observation | Header button | 249 | Page | 2 | 5 |
| Bundle page | Page | 15 | Page | 3 | 4 |

The first collection completed 32 of 36 visits. All four icon-button
gallery visits timed out waiting 15 seconds for the Theme glyph. A
separate run of that gallery and the bundle page completed 8 of 8.
All four gallery visits again exceeded 15 seconds. The follow-up saw the
glyph 18.1–22.4 seconds after starting the wait. These are test observations,
with browser workloads running concurrently. They do not establish the
cause of the delay.

After render and declaration settlement, native Tab reached the single
button in all eight standalone visits. Tab, Tab, Shift+Tab reached link,
button, link on both sibling paths and all four non-bundle pages with
completed observations. Focus was visible and the controls passed center
hit tests. The super-compact link measured about 104.1×19 CSS pixels and
the trigger about 14×16, with zero minimum height and coupling zone.

On the full bundle page Chromium followed the header sequence. Firefox
missed it in both deliveries in both collections. The follow-up recorded
`body` as the initial active element, then “Open bundled task”, “Open
bundled shell” and “Open bundled task”. Keep this settled navigation
finding separate from the [early zero-size visits](icon-declaration-ownership.md).
No script moved focus, replayed keys or adjusted sizes.

## Next review

Evaluate whether one live button declaration can acquire a scoped icon
dependency for all its instances, using the declaring source's base URL.
Check existing loader APIs first. Cover a compatible explicit page owner
in either order, conflicting identities, two consumers, owner removal,
remount and scope disposal. Include the separate button dependency of
Theme and navigation. A browser constructor lookup or a URL cache alone
cannot establish [logical scope and ownership](../../../docs/cem-element-design.md#L90).
Ordinary concurrent duplicate declarations must continue to fail.
Stop before adding syntax or adopting runtime or package changes.

## Reproduction

Use built playground dependencies and a fresh directory under
`dist/reports`. The optional second collector argument reuses a saved
archive directory with a SHA256SUMS manifest. Additional arguments
select individual cases for a separate follow-up.

```sh
d=dist/reports/icon-dependencies-fresh
node tools/cem-components/icon-dependency-review.mjs "$d"
node tools/cem-components/icon-dependency-report.mjs "$d"
```

The [report](../../../tools/cem-components/icon-dependency-report.mjs)
exits 1 for retained errors, late glyphs, rejected declarations or missed
focus destinations. Invalid evidence fails assertions. Altered copies
failed checks for duplicate acceptance, wrong source, changed sizing or
density, missing reverse Tab, changed diagnostic and failed hit testing.

Local `dist/reports/icon-dependencies-*` records retain the five saved
archives, the initial collector assertion about attribute order (01),
the original 15-second run (02), the extended two-page follow-up (03),
process logs, independent reports and checksums. The current collector
records the 15-second miss before allowing a further 45 seconds.
