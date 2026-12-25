# MW-10 and MW-11 browser evidence

For the subsequent startup, slider and native input checks, see the
[software verification](mw-software-review.md). The results below retain the
original implementations and their observed failures.

Reviewed 2026-12-24. The [coverage ledger](mw10-coverage-review.md) accounts for
122 playgrounds. The fresh cross-engine comparison samples **18 pages**.
Use the boundaries below when deciding whether to rely on a feature. Physical
input and spoken feedback still require a person using the recorded device.

## Feature support and refusal matrix

Playwright 1.60.0 ran Chromium 148.0.7778.96 and Firefox 150.0.2 on Linux
under WSL2 and WebKit 26.4 on Windows 11 build 26300. The latter uses a
[supported Windows host](https://playwright.dev/docs/intro#system-requirements)
and the [Playwright WebKit build](https://playwright.dev/docs/browsers#webkit).
It provides no Safari, iOS or VoiceOver certification. Versions here identify
tested builds only. There is no inferred minimum version.

| Feature | Chromium | Firefox | WebKit | Interpretation and unsupported cases |
| --- | --- | --- | --- | --- |
| CSS scope root and lower boundary | Pass | Pass | Pass | Inner probe receives the declaration and the boundary excludes it. Require native scope for canonical scoped styling. Do not flatten private rules globally. |
| CSS anchor placement | Pass | Pass | Pass | Real anchor left and bottom align. Flip syntax parses. Keep shared fitting where native placement is unavailable. Collision avoidance still needs placement tests. |
| Native modal and autofocus | Pass | Pass | Pass | The dialog matches `:modal` and focuses its input. Require native modal semantics. Inert property presence alone cannot certify focus isolation. |
| Declarative popover and Escape | Pass | Pass | Pass | Keyboard opens and dismisses a native popup. A visible inline block cannot stand in for a top-layer menu. |
| Host `hidden="until-found"` | Pass | Pass | Pass | Fragment navigation dispatches trusted `beforematch` and reveals content. No find-in-page polyfill or automatic tab/panel selection. |
| Form-associated custom element | Pass | Pass | Pass | ElementInternals contributes a named value to FormData. Require native internals for the form-associated path. Do not add a second submission owner. |
| `plaintext-only` | Reflected | Reflected | Reflected | The editor retains its surface and text through highlight changes. No clipboard, IME, undo or rapid-tap guarantee follows. |
| `interestForElement` | Present | Absent | Absent | Keep supplemental tooltip behavior and accessible naming independent of this optional API. |
| Forced colors | Emulated | Emulated | Emulated | Active media query verified. [Autocomplete paint](autocomplete-forced-contrast.md) still requires physical palette checks. |
| Worker and WASM | Present | Present | Present | Compiled pages rendered. This does not verify every worker policy, network path or latency budget. |
| Settled header Tab route | Link first | Link first | Button first | Plain HTML reproduced the traversal difference. Preserve native settings and do not synthesize links or replay input. |
| Theme keyboard activation | Pass | Pass | Pass | On the settled slider gallery, Enter and Space reached Light, ArrowDown reached Dark, Escape returned to the same trigger. Startup is recorded separately below. |
| Split price range | Pass | Pass | Pass | End produced 75/75. Tab reached the second thumb, ArrowRight produced 75/80, and native reset restored 25/75. Tracks stayed vertically separate. Shared-track overlap remains open. |

The [runner](../../../tools/cem-components/mw-browser-review.mjs) also checked
`:has()`, `:focus-visible`, `checkVisibility`, `inert`, FormDataEvent and
`beforematch` exposure. API presence and syntax checks carry no behavioral
guarantee beyond the associated exercises. External icon-font requests were
blocked consistently. The [native calibration and control checks](../../../tools/cem-components/mw-control-calibration.mjs)
use real browser keyboard events in automation. There was no physical input.

## Layout profiles

The sample covers the bundle, index, LTR and RTL menu navigation, action and
slider galleries, and the slider, tooltip, dialog, autocomplete, textarea,
paginator, select, tabs, tree, source-editor, workspace and timepicker property
pages. The [profiles](../../../tools/cem-components/mw-profile-review.mjs)
apply Light, Dark, both contrast modes, Projector and Native under both system
schemes, each at normal, compact and super-compact density. The direct content
boundary owns each override. Standalone navigation uses its body. The native
header density and explicit nested examples stay intact.

| Independent measurement | Per engine | Scope |
| --- | ---: | --- |
| 320 CSS px | 378 | Document horizontal overflow |
| 320 CSS px with spacing overrides | 378 | Line height 1.5, paragraph margin 2em, letter spacing 0.12em and word spacing 0.16em |
| 1280 CSS px with 200% root font | 378 | Computed 32px root. This is a CSS stress test separate from [headed browser zoom and text resize](native-zoom-evaluation.md). |

All 3,402 independent conditions had zero document overflow. The desktop
runs used the working tree's existing text-scale opt-in. A separate Chromium
run served only the staged playground HTML with the existing built dependencies.
The ten repaired pages matched all 630 profiles and 30 default checks without
the unrelated metadata edits. No OS scaling or clean package rebuild is claimed.

Each browser used a fine pointer here. The computed D2 zone minimum was
3rem, 1.5rem and 0px respectively. The [canonical policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
retains the compact precision gate and explicit super-compact sizing. A zero
document overflow count alone cannot establish readability, internal clipping,
focus clearance, target spacing or physical input support. No D0 paint, D2
sizing, D6 typography or inherited public token changed.

A separate stress case doubled the CSS root **at 320px** on each initial page.
The initial horizontal overflow in CSS pixels was as follows. Preserve this evidence
independently of the three profiles above and the OS text-scale opt-in.

| Page | Chromium | Firefox | WebKit |
| --- | ---: | ---: | ---: |
| Source editor | 175 | 175 | 119 |
| LTR and RTL menu navigation, each | 95 | 95 | 32 |
| Bundle | 87 | 87 | 69 |
| Action gallery | 86 | 86 | 24 |
| Paginator | 78 | 78 | 69 |
| Index | 17 | 17 | 0 |
| Select and textarea, each | 11 | 11 | 0 |

The other nine pages showed zero document overflow in this extra case.

The demo repair lets headings, index entries and the source-editor introduction
break long words. On the paginator, the property grid and fieldsets can shrink
below their intrinsic minimum. The navigation pages share spare width between
the page insets after allowing four control heights for the native dropdown.
The bundle uses at most the existing gallery inset to give its content this
same clearance. A first bundle test with a scrolling table still overflowed by
48px at the dropdown. The final layout keeps the table in normal flow.

Across all three engines, **27 of 27** combined stress checks on the nine
affected pages now show zero document overflow. All 1,701 repeated standard
profiles match their original results, including root text size, pointer mode
and density minima. The comparison checks the document width and the settled
header route. It does not check every internal text range or popup.

The separate Firefox keyboard run also exposed 129px of overflow in the
paginator gallery's attribute table. That page is outside the 18-page sample.
Reusing the existing `demo-table` wrapping rule cleared this extra case.
All 189 additional profiles had zero document overflow. The Firefox
keyboard run before and after the two paginator repairs produced identical
focus, select value, page-size and page-index records.

On the initial source-editor page all three browsers reported a type error and
failed render expression for comparison of an absent highlight slice with
`"off"`. The [property page](../playgrounds/cem-source-editor.html) now uses the
same `"auto"` default for both radios and the editor. All three engines verified
automatic → plain → automatic, exactly one checked radio, the same editing node
and unchanged text without evaluation errors. Same-scope duplicate declaration
diagnostics are retained separately. No loader exception was added.

## Firefox paginator

The original [table repair](table-demo-layout-repair.md) retained two
tap → Home → Enter failures and 82 unattempted cases. The new collection
ran both widths, both pages, seven theme/scheme settings and three densities
with Firefox coarse input. **All 84 failed**. The native select received
Home and Enter but stayed at 25 instead of 10. Both collectors exit 1 and
retain every failed condition. They reload the page between failures.
This run preceded the extra narrow-layout repair. It does not overwrite
the two earlier failures or convert the 924 other historical outcomes into
a new run.

The separate keyboard comparison entered each select with Shift+Tab from
the first enabled page action. Home and Tab committed 10, then ArrowDown
and Tab restored 25 on both select and host in all 84 cases. Size restoration
does not imply index restoration. The first property case started at page
index 1, changed to 2 and ended at 0, consistent with retaining the first
visible item. The gallery started with an implicit zero.

In the [plain HTML diagnostic](../../../tools/cem-components/native-select-touch-diagnostic.mjs)
only Firefox with touch emulation missed the first option on tap → Home →
Enter and tap → Escape → Home → Tab. Tab out and back after Escape worked.
The four keyboard-only controls passed. Do not change native selection or
insert a synthetic delay on the strength of these results.

## Theme startup

The [host-order comparison](icon-gallery-dropdown-first.md) left 14 of 16
immediate action-gallery activations missed in each order. Adding only the
slider gallery's earlier page-level dropdown declaration to the action fixture
gave the following results across Chromium and Firefox, workspace and packaged
delivery. The visible Playground text and authored Unicode Theme fallback
remained in place. Native input timing was unchanged.

| Observation | Trigger first | Dropdown first |
| --- | ---: | ---: |
| Popup present at button insertion | 36/36 | 36/36 |
| Already bound at insertion | 0/36 | 0/36 |
| Immediate Enter and Space openings | 16/16 | 16/16 |
| Settled openings and Escape returns | 8/8 | 8/8 |
| Settled forward and reverse route | 4/4 | 4/4 |
| Early consecutive Tabs skipping Theme | 8/8 | 8/8 |

In both orders the page declaration registered before host creation. The
nested declaration still received the duplicate diagnostic. The popup preceded
the button, but binding followed insertion by 2–64.6ms across the two trials.
All 32 immediate activations reached bound triggers with zero menu buttons at
click time. Light received focus when the items arrived. Every opening returned
to Theme on Escape. In the 16 misses the second Tab landed before the native
button existed. Earlier registration added a second dropdown request on each
visit. Keep the fixture out of production given the remaining startup gap and
duplicate read. Retain native traversal. Do not intercept Tab or replay keys.

For URL and font-backed icons, require an independently visible authored fallback
and a separate accessible name before enabling independent early rendering.
Do not show a URL, font ligature name or guessed symbol as a substitute. Without
that fallback keep existing rendering and read authority. The [Unicode trial](icon-independent-review.md)
provides no permission to fetch additional resources or replace native controls.

## Remaining acceptance gates

A browser pass applies only to the exercised route. Keep each device or reader
result separate. Record the build, OS, browser, input device, active palette,
reader and voice, theme, density, viewport, precise steps, observed result
and raw trace for each run. Log misses before any retry.

| Gate | Required check | Current disposition |
| --- | --- | --- |
| Native inputs on hardware | On the 320px textarea, editor and workspace cases, tap the center twice at the recorded rapid timing, edit and undo. Compare deliberate taps separately. Tap the paginator size selector and choose 10 using the platform picker. | Keep [original editing evidence](target-spacing-demo-repair.md) and [workspace findings](mw10-coverage-review.md#raw-failures-and-separate-positive-evidence). No caret reset, selection override or delay. |
| Physical touch and pen | Repeat [45/50 and endpoint equality](slider-adjacency.md) on both tracks. Log input identity, direction, recipient and submitted pair for each device. Both values must be independently reachable and ordered. | Use the [split layout](slider-playgrounds.md) where independent access is required. No blanket shared-track acceptance. |
| Physical keyboard, hybrid and unknown pointer | From a cold load, Tab to Playground and Theme, use Enter, arrows, Escape and reverse Tab. Repeat after settlement and after changing input device. Record focus ring, scrolling, activation and return. | Native navigation retained. Super-compact sizes stay explicit. There is no automatic target exception. |
| Forced palettes | On a real high-contrast desktop, inspect enabled, hovered, selected, disabled, rich and grouped select and autocomplete labels in light and dark palettes. Capture actual text and background colors, selection and focus indicators. | Emulated results remain separate. |
| NVDA, VoiceOver and JAWS | Repeat [the table speech script](native-table-design.md#windows-nvda-verification) and record the actual speech for name, dimensions, cell context, sorting and source order. Also check the Theme menu name, checked state, disabled items, editor label and modal entry/return with NVDA and VoiceOver. | Existing NVDA table speech is retained. New NVDA coverage, VoiceOver and JAWS remain pending. A DOM role query cannot validate speech. |
| Safari and Apple input | Repeat the browser matrix and reader routes on the target Apple devices. Check system keyboard navigation preferences, touch and Back dismissal separately. | Windows WebKit does not certify any Apple device. |

For [remaining canonical target findings](mw10-coverage-review.md#canonical-and-contextual-findings-remain-open),
use normal density for touch-critical flows. Do not rely on an exception for
super-compact select/time rows, tabs, tree, paginator or workspace targets.
Require demonstrated equivalent operation on the same page before granting any
equivalence claim. Keep the [Priority pilot paused](priority-ps01-review.md#paired-work-paused)
and retain all rapid failures. No physical input was supplied during this run.
The Windows host enumerated input devices, but enumeration provides no
interaction evidence. No Apple host or active NVDA session was available.

## Reproduction

Use a built workspace, local Playwright browsers and a **new** output directory.
Run the WebKit commands under Node on Windows with the same built packages and
tools, then copy their result directories back. The collector serves packages
on a temporary loopback port and blocks external HTTP requests. Each visit is
saved before starting another. Timeouts below bound startup and settlement
only. They do not add a delay to activation or modify the raw pointer assertion.

```bash
d=dist/reports/mw-acceptance-fresh
mkdir -p "$d"
runner=tools/cem-components/mw-browser-review.mjs
pages=(cem-bundle.html index.html cem-menu-keynav.html cem-menu-keynav-rtl.html cem-action-gallery.html cem-slider-gallery.html cem-slider.html cem-tooltip.html cem-dialog.html cem-autocomplete.html cem-textarea.html cem-paginator.html cem-select.html cem-tabs.html cem-tree.html cem-source-editor.html cem-workspace.html cem-timepicker.html)
export MW_TIMEOUT=120000
node "$runner" "$d/chromium-profiles" chromium --profiles "${pages[@]}"
for n in 0 1 2; do
    node "$runner" "$d/ff$n" firefox --profiles "${pages[@]:n*6:6}"
done
for engine in chromium firefox; do
    node "$runner" "$d/$engine-checks" "$engine" --controls
    node "$runner" "$d/$engine-inventory" "$engine" --profiles cem-paginator-gallery.html
done
node "$runner" "$d/keyboard" firefox --keyboard
node tools/cem-components/native-select-touch-diagnostic.mjs "$d/select.json"

# On the WebKit host with the same pages array and directory layout
export MW_TIMEOUT=180000
node "$runner" "$d/profiles0" webkit --profiles "${pages[@]:0:6}"
for n in 2 3 4 5; do
    node "$runner" "$d/wk$n" webkit --profiles "${pages[@]:n*3:3}"
done
node "$runner" "$d/webkit-checks" webkit --controls
node "$runner" "$d/webkit-inventory" webkit --profiles cem-paginator-gallery.html

# Keep each failure exit and proceed to the other width.
for width in 320 1280; do
    node tools/cem-components/target-spacing-probes.mjs "$d/paginator-$width" \
        --tables --browser=firefox --pointer=coarse --pages=cem-paginator,cem-paginator-gallery \
        --widths="$width" --collect-failures
    echo "$?" > "$d/paginator-$width.exit"
done
node tools/cem-components/mw-acceptance-report.mjs "$d" > "$d/report.json"
```

The [audit](../../../tools/cem-components/mw-acceptance-report.mjs) verifies
each page, profile, device route and control sequence. Missing or duplicate
conditions fail the audit. A complete run with raw paginator failures exits 1.
To compare retained pre-repair data with the nine affected pages, preserve
the first batch and run the following after the repair on each host. The
ordinary fresh run above checks the current tree directly.

```bash
# Set engine to chromium, firefox or webkit on the corresponding host.
node "$runner" "$d/$engine-editor" "$engine" --profiles cem-source-editor.html
node "$runner" "$d/$engine-headings" "$engine" --profiles cem-action-gallery.html cem-select.html cem-textarea.html index.html
node "$runner" "$d/$engine-navigation" "$engine" --profiles cem-menu-keynav.html cem-menu-keynav-rtl.html cem-paginator.html
node "$runner" "$d/$engine-bundle" "$engine" --profiles cem-bundle.html
# After collecting the three engines, repeat the Firefox keyboard comparison
node "$runner" "$d/final-keyboard" firefox --keyboard
node tools/cem-components/mw-acceptance-report.mjs "$d" --layout-follow-up > "$d/follow-up.json"
```

For the separate header experiment, use the [saved package and trace prerequisites](icon-gallery-dropdown-first.md#reproduction).

```bash
g=tools/cem-components/gallery-header
b=dist/reports/icon-gallery
for order in trigger dropdown; do
    flags=(--page-dropdown)
    refs=("$b-activation-01" "$b-fallback-01")
    if [[ $order == dropdown ]]; then
        flags+=(--dropdown-first)
        refs=("$b-dropdown-first-01" "$b-dropdown-first-01")
    fi
    node "$g-review.mjs" "$d/page-$order" "$b-activation-01" 2 "${flags[@]}"
    node "$g-report.mjs" "$d/page-$order" 2 "$b-header-01" "${flags[@]}" "${refs[@]}"
done
```

Local evidence is under `dist/reports/mw-acceptance-01`. Initial WebKit
pilots include missing demo styles and declaration timeouts. A separate
collector error used a timeout variable outside its evaluation context.
The first long Firefox profile process and the Windows profile batch launcher ended with status 143.
Their incomplete outputs are retained separately. Only complete batches enter
the audit. The four historical header reports reproduced byte for byte.

The first four-page WebKit heading follow-up saved all observations and then
remained open with loopback connections. It was stopped after capture (exit
255). The collector now explicitly closes remaining HTTP connections on teardown.
A separate four-page WebKit run exited 0. It matched all 252 profiles,
the 12 default measurements and the four traversal records. Keep the
original status and the repeat separate.

The ledger recheck matched 585 inputs, including 550 failure files. The
separate icon and registry audit verified 169 checksum manifests and
reproduced the three earlier exit-1 logs exactly. Ten deliberately altered
copies were rejected, including missing conditions, changed focus or selection,
lost failure records and invalid dropdown ownership or registration evidence.
