# Icon declaration ownership and first focus

**Two sibling icon buttons reproduce the registration error without the
gallery or Theme switch.** Moving the icon declaration to the test page
eliminated the error. Early focus still landed on a 0×0 control in 35
of 36 visits with that arrangement. No production change was made.

## What the fixture isolates

The [compiled fixture](../../../tools/cem-components/icon-declaration-ownership.mjs)
uses the public XHTML loader, theme CSS and native keyboard navigation.
It runs the Playground link alone, the Change theme button alone,
and both sibling orders. The button has the same glyph and accessible
name as the gallery trigger. There is no popup, slider or gallery
component. A native button after the examples marks the end of the
Tab sequence. The fixture makes no runtime, registry or CSS sizing
overrides.

Three declaration arrangements ran in rotating order, three times per
layout, in fresh 320×900 contexts in Chromium 148.0.7778.96 and Firefox
150.0.2. All 72 loads used light mode, normal spacing and super-compact
density.

- **Nested** uses the [original icon button](../src/components/cem-icon-button/cem-icon-button.xhtml#L9).
  Each instance emits a declaration for `cem-icon`.
- **Page** declares `cem-icon` once before `cem-icon-button`. Only the
  intercepted button XHTML response omits the one nested declaration.
- **Both** adds the page declaration and keeps the original button response.

## Registration

| Arrangement | Loads with duplicates, standalone | Loads with duplicates, siblings | Rejected declarations before challenge |
| --- | ---: | ---: | ---: |
| Nested | 0/12 | 12/12 | 12 |
| Page | 0/12 | 0/12 | 0 |
| Both | 12/12 | 12/12 | 36 |

Each original standalone control registered its own dependency. In
both sibling orders the first instance registered it and the second
received `cem-element.registry_same_scope_duplicate`. With both sources
present, the page registered it and every instance's nested declaration
was refused. Every load had exactly one accepted declaration.
The [registry rule](../../cem-elements/src/lib/cem-elements.ts#L1706)
applies to live declarations in the same scope. Changing which
declaration arrives first still leaves the others in that scope.

A page owner supplies the dependency explicitly even in the standalone
test. The result does not establish that existing applications which
load only `cem-icon-button` could drop its nested declaration safely.

## Native Tab and Shift+Tab

The collector started when the first native control was attached, without
waiting for size or glyph readiness. It sent one Tab per authored control
without reading the page between keys. A visit counts as usable when the
target has visible keyboard focus, positive dimensions and a center hit.
A visible text-only link and a rendered glyph are recorded separately.

| Arrangement | Intended visits | Text only | Visible glyph | 0×0 at focus | Absent at Tab |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nested | 36 | 13 | 0 | 22 | 1 |
| Page | 36 | 0 | 1 | 35 | 0 |
| Both | 36 | 0 | 0 | 36 | 0 |

All 18 page-owned link visits and 17 of 18 button visits were zero-size.
On the one usable page-owned visit, Firefox delivered Tab after the
glyph appeared. In Chromium's original `link-button-2-nested` trace,
the second Tab arrived about 3.6 ms before the button was observed.
Focus moved to the trailing button and stayed there through settlement.
The earlier [gallery failures](slider-trigger-startup.md#earlier-icon-declaration-and-keyboard-timing)
remain separate.

After settlement, each load reached the trailing button, traversed
the controls in reverse and then received an explicit second live
`cem-icon` declaration while the first control held focus. All 72
challenges received the expected duplicate diagnostic. Removing the
refused declaration left the registered constructor, control and glyph
identities, focus and forward Tab order intact.

The settled link measured 104.14×19 CSS pixels in Chromium and
104.10×19 in Firefox. The button measured about 13.97×16 in both.
Within each engine the sizes were identical across all arrangements
and layouts. The coupling and minimum height stayed at zero.

## Next review

Check how standalone, gallery and packaged consumers obtain `cem-icon`
before choosing a single owner. Preserve standalone loading and live
duplicate rejection. Keep the delay between control insertion and
visible content open as a separate focus issue.

## Reproduction

Use built playground dependencies and fresh output directories.

```sh
base=dist/reports/icon-owner
node tools/cem-components/icon-declaration-ownership.mjs "$base-chromium-02" chromium
node tools/cem-components/icon-declaration-ownership.mjs "$base-firefox-02" firefox
node tools/cem-components/icon-declaration-ownership-report.mjs "$base-chromium-02" "$base-firefox-02"
```

The [report](../../../tools/cem-components/icon-declaration-ownership-report.mjs)
prints the per-load results and exits 1 for startup duplicates or missed
usable focus. Incomplete evidence or a failed settled check stops the
report before the summary. Altered copies failed checks for untrusted Tab,
wrong focus, lost duplicate rejection, a second accepted owner, changed
height, lost focus during the challenge and replaced controls or constructor.

Local `dist/reports/icon-owner-*` records retain the separate 12-load
Chromium pilot, both 36-load collections, the audit, process logs and
checksums. The pilot predates the separate request count before the
challenge and is excluded from the totals.
