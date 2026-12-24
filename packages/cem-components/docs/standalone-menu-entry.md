# Standalone menu entry review

**[Shared standalone entry](#shared-runtime-verification) now runs after
native opening.** All 252 compiled openings matched the approved fixture.
The [Theme startup check](slider-trigger-startup.md#shared-runtime-startup)
keeps early Escape and Tab skips separate. The earlier runtime and fixture
results below describe the versions tested at the time.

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

## Policy fixture results

**ArrowUp takes the last eligible item in the first available group.**
A group is the set of items available at one menu synchronization.
A batch of natively disabled buttons does not count. Enter, Space,
ArrowDown, mouse and tap take the first eligible item. Later arrivals
never cause a second move. There is no completion timer or key replay.

The [fixture](../../../tools/cem-components/standalone-menu-entry-policy.mjs)
patches built modules in Playwright responses only. The existing surface
resolver checks explicit targets and autofocus before asking for the
menu fallback. This avoids registering pending work for an untyped
`none` or a successful target. An invalid reference produces the
original diagnostic once and uses the directional fallback for that
opening. An item that later satisfies the reference gets no second turn.

The fixture associates a pending request with one native binding, panel
and registered standalone menu. The focused origin must still be the
trigger or the original empty menu. It consumes the request before
focusing the item and before removing temporary `tabindex`. A new
invocation cancels the previous request even if the new policy is `none`.

### Entry and targets

Chromium and Firefox ran the same two launcher placements as before
at 320px. Chromium also ran emulated taps. Of 492 cases, 484 passed
and eight retained the ARIA-disabled finding. Of the 404 cases shared
with the previous comparison, 396 passed. The new 88 covered early
autofocus outside the menu and a multi-item group with disabled edges.

| Check | Result |
| --- | --- |
| Native activation | 304 trusted clicks, 172 arrow openings without a click, 16 inactive arrow checks |
| Deferred transfers | 66 from a focused empty box and 74 from the trigger, each exactly once |
| Staged ArrowUp | 20 chose First when it arrived alone, eight chose Chosen when First and Chosen arrived together. Later Last never took focus |
| Explicit targets and autofocus | All valid choices held, including a typed ID named `none`. Untyped `none` suppressed shared entry while preserving native autofocus |
| Invalid references | 76 single diagnostics, including 52 named or typed references unavailable at opening |
| Escape | All 476 openings closed and ended on the launcher |

**Remaining finding.** On Enter and mouse activation, both engines
and both placements left focus on the launcher with an ARIA-disabled
first button. The menu includes the button in navigation but the
surface resolver rejects it. The [endpoint review](#aria-disabled-endpoints)
covers both ends, navigation and invocation. No shared change was made.
Generic panels, nested menus, physical input and spoken feedback remain
outside this result. The fixture did not change sizing or tooltips.

### Request lifetime

All 128 [lifetime checks](../../../tools/cem-components/standalone-menu-entry-lifetime.mjs)
passed in fresh runs. Of 148 requests, 120 were cancelled before test
cleanup and 28 fresh requests delivered after reopening or a second
arrow. Escape, Tab, blur and refocus, outside focus, disabling, menu
disconnection and replacement of the launcher, panel, menu or box
prevented stale delivery. Tab reached Outside. Explicitly focused
outside and replacement buttons kept focus. The binding's preview
method requested no entry. These checks assess cancellation only.
Removing a focused box or its focusability can still leave focus on
the body.

The first 128 lifetime records include 12 fixture assertion failures.
Eight replacements cloned the bound launcher's native popover attributes,
producing `interaction-control-unsupported`. The repeat created a new
button with only authored attributes. Four Chromium second clicks
resolved after the empty box appeared. The repeat verifies the focus
origin against the second lookup and requires a single transfer from
that origin. Both sets of raw records are retained separately.

## ARIA-disabled endpoints

**Opening missed the requested item even though arrow navigation
could focus it and activation guards worked.** The [endpoint fixture](../../../tools/cem-components/standalone-menu-endpoints.mjs)
ran 576 fresh documents at 320px across both launcher placements in
Chromium and Firefox. Each version had 168 entry cases, eight navigation
sequences and 112 activation cases. Chromium included emulated taps.
Corresponding launcher placements gave identical results. The tests
used the built menu and popup capabilities, native buttons and links,
and the runtime's `connectKeynav` with `handleMenuKeydown`. They did
not mount a full application, test nested submenus or measure spoken
feedback, physical touch, pen input or target sizes.

### Initial focus

For each version the [report](../../../tools/cem-components/standalone-menu-endpoints-report.mjs)
records the directional **focusable** endpoint and the first **enabled**
candidate in the same direction. The comparison flags a missed focusable
endpoint. In every miss with an enabled alternative, focus missed that
alternative too. No item was focused in the all-ARIA-disabled cases.

| Menu at opening | Cases per version | Built runtime misses | Policy fixture misses | Focus after a miss |
| --- | ---: | ---: | ---: | --- |
| Items ready | 104 | 52 | 52 | Launcher |
| Focused empty container | 32 | 32 | 16 | Body, including after Escape |
| Container missing | 32 | 32 | 16 | Launcher |
| Total | 168 | 116 | 84 | |

Ready cases used Enter, Space, mouse, tap and both vertical arrows,
plus explicit `auto` and invalid named references. All eight references
per version to ARIA-disabled items produced one diagnostic each and
entered the opposite, enabled endpoint as requested by the arrow.
For delayed entry, the two arrows opened before all three buttons
arrived together. The policy fixture delivered 32 requests and cancelled
32 at ARIA-disabled endpoints. Across its 84 misses, 46 menus had an
enabled alternative and 38 had only ARIA-disabled items. The 16 missed
Escape returns are included in those 84. The earlier eight observations
remain separate.

The [menu](../../cem-elements/src/lib/composite-menu-capability.ts)
keeps ARIA-disabled controls in `items()` and excludes natively disabled
buttons. The [surface resolver](../../cem-elements/src/lib/surface-references.ts)
rejects the ARIA-disabled endpoint after selection. The deferred fixture
also rejects that endpoint before transfer. Removing the empty box's
temporary `tabindex` then leaves focus on the body. Nested menu entry
already has a separate direct-focus path for an ARIA-disabled item
without an authored focus target.

### Navigation and invocation

These checks started at the enabled middle item via a valid named
target. Every activation attempt first reached its intended endpoint
by arrow key. No failed opening counted as a successful refusal.

- All 16 navigation sequences passed. Up twice and Down twice visited
  First, Last, First and the middle item. End and Home reached Last
  and First. With natively disabled endpoints, all six keys kept
  focus on the middle item.
- All 112 ARIA-disabled attempts kept the menu open and focus on the
  item. Enter and Space produced no clicks in 64 attempts. The other
  48 mouse and emulated touch attempts hit the item and produced a
  trusted click that capture cancelled before the item handler ran.
  There were no command events, fragment changes or dismissals.
- All 112 enabled controls activated once and dismissed the menu.
  Buttons delivered 56 native custom commands and links produced 56
  fragment navigations. Space on an enabled link used the existing
  menu handler's `click()`. The report distinguishes that event from
  a browser-generated click.

### Agreed automatic entry rule

**Focus the first or last focusable item even if it is ARIA-disabled.**
This applies to standalone menus, including ones with only ARIA-disabled
items. It matches the [keyboard design](../../../docs/cem-keyboard-navigation-design.md),
the [APG menu button directions](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
and the [APG distinction between focus and activation](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#keyboardinteraction).
The [interaction design](../../../docs/cem-interaction-design.md)
describes enabled entry for branches. Nested branch policy is outside
this experiment.

### ARIA-disabled entry fixture

The `aria` variant of the [Playwright fixture](../../../tools/cem-components/standalone-menu-entry-policy.mjs)
allows focus on an ARIA-disabled button or link only when menu lookup
chose it for automatic entry. The same test applies at opening and when
a waiting request receives the first group. The surface resolver still
checks explicit references and autofocus first. An invalid reference
keeps its diagnostic. Untyped `none` suppresses shared movement. No
production module, declaration, sizing, tooltip or activation handler
changed.

**Why projected buttons needed a second check.** The first version
passed with direct buttons and links. It rejected a button when its
immediate item also had `aria-disabled="true"`. The
[button declaration](../src/components/cem-menu-item/cem-menu-item.xhtml)
can mirror the host's state onto the control. In a separate external
launcher run, 84 of 170 cases missed focus. Some subsequent keys reached
the launcher instead of the intended item. These remain failures.

The revised fixture recognizes that one wrapper only for a direct
`part="control"` child of an item in the composite. The control must
itself be ARIA-disabled. Higher ARIA-disabled ancestors, native disabled
buttons, hidden and inert controls remain ineligible. The projected
fixture constructs the button structure directly. It does not compile
the XHTML or simulate the declaration's disabled link without an
`href`.

#### Final browser runs

Chromium and Firefox ran both launcher placements at 320px. Chromium
also ran emulated taps. Batches 13 and 14 exercised the revised fixture
in 1,440 fresh documents.

| Checks | Passed | What the checks establish |
| --- | ---: | --- |
| Entry and targets | 492 | Native activation, focus precedence, diagnostics and one move to the first available group |
| Cancellation and reopening | 128 | No stale delivery after interruption, replacement or a superseding request |
| Direct endpoints | 480 | Button and link focus, navigation, guarded activation and enabled controls |
| Projected buttons | 340 | The mirrored ARIA state allows focus without allowing invocation |

Of the 820 endpoint cases, 328 opened menus containing only ARIA-disabled
items. In 252 of those, the test tried Enter, Space, a mouse click or
an emulated tap directly on the automatically focused endpoint. Mixed
menus added 84 guarded attempts after arrow navigation. All 336 attempts
left the menu open and focus on the item. None reached the item handler,
delivered a command, followed a link or dismissed the menu. All 84
enabled comparisons activated once. Escape returned focus to the
launcher after guarded attempts.

These are fixture results. The shared runtime misses, the original
policy findings, the failed projected run, startup failures and early
Tab skips remain separate. The [compiled check](#compiled-declaration-verification)
below tests the actual declarations. The gallery has a separate
[Theme startup check](slider-trigger-startup.md#standalone-policy-during-theme-startup).

## Compiled declaration verification

**Automatic entry reached every ARIA-disabled button in the fixture.
It missed every disabled link.** The earlier direct links had an
`href` and no disabled wrapper. The [actual item declaration](../src/components/cem-menu-item/cem-menu-item.xhtml)
retains `disabled` on the host and removes the anchor's `href`.

The [collector](../../../tools/cem-components/standalone-menu-compiled.mjs)
uses the playground import map and the public runtime loader to compile
the [dropdown](../src/components/cem-dropdown/cem-dropdown.xhtml),
[menu](../src/components/cem-menu/cem-menu.xhtml) and item XHTML. The
loader connects the capabilities and keyboard navigation. The probe
uses Tab, native launcher input and Escape without assigning focus or
replaying input. For delayed entry it holds the item declaration until
the registered empty menu owns focus.

Chromium 148.0.7778.96 and Firefox 150.0.2 each tested internal and
external launchers, normal and super-compact densities, and a 320px
viewport. Chromium also ran emulated taps. Each version ran 164
openings across 52 documents. Repeated openings used the same menu
after dismissal. The [case list](../../../tools/cem-components/standalone-menu-compiled-cases.mjs)
separates entry-only observations from activation attempts.

| Requested endpoint | Openings per version | Built runtime reached | ARIA fixture reached |
| --- | ---: | ---: | ---: |
| Ready ARIA-disabled button | 92 | 0 | 92 |
| Delayed ARIA-disabled button | 8 | 0 | 8 |
| Ready disabled link | 40 | 0 | 0 |
| Delayed disabled link | 8 | 0 | 0 |
| Enabled middle button between native disabled buttons | 16 | 16 | 16 |

The 40 ready link misses kept focus on the launcher. For all eight
delayed links the fixture cancelled the pending transfer while the
container still had focus. Removing its temporary `tabindex` left focus
on the body, where it stayed after Escape. These eight return failures
are included in the 48 misses.

### Activation and sizing

In the fixture, arrow navigation reached the disabled anchor in all
36 independent attempts starting from a focused item. Its role was
`menuitem`, with `aria-disabled="true"` and `tabindex="-1"`. All 36 link
attempts and 44 ARIA-disabled button attempts kept focus on the item and
the popup open. Enter and Space produced no item click. Mouse clicks
and emulated taps hit the intended control and were cancelled. There
were zero item-handler calls, commands, fragment changes or dismissals
on those attempts. The enabled comparisons delivered 28 individual
host commands and eight fragment navigations. An attempt that missed
its intended control in the built runtime provides no guard evidence.

All 52 matched document pairs had identical item heights. The
`--cem-menu-row-height` token was `3rem` in normal density and `1lh`
in super-compact. The latter measured about 19.2 CSS pixels for both
buttons and links. No production CSS, XHTML or runtime code changed.
These checks do not cover physical touch, pen input, spoken feedback,
nested menu branches or Theme trigger startup.

### Separate template diagnostic

Both versions recorded identical diagnostics in 20 documents each.
The 28 button hosts per version without an authored `aria-disabled`
produced `cem.ql.type_error` and `cem.ql.render.eval_failed` for
`datadom.attributes.aria-disabled == "true"`. This included enabled
and natively disabled buttons. Explicit `true` and `false` controls
did not produce the comparison error. The rendered controls still
participated in the interaction checks.

The [button template](../src/components/cem-menu-item/cem-menu-item.xhtml)
now compares `(datadom.attributes.aria-disabled ?? "")` with `"true"`.
Only the literal true string projects `aria-disabled="true"`. The
[All Attributes play](../src/components/cem-menu-item/cem-menu-item.stories.ts)
checks the original button across omission, true, false, true again
and removal. It also checks that native `disabled` remains independent.
The added assertion reproduced the error before the repair. All 20
menu item, menu, dropdown and composite focus tests passed afterward.

The compiled checks used the same Chromium and Firefox cases before
and after the declaration change. The two rows cover different sets
of documents. Compare each row with its own earlier run.

| Configuration | Local batches before / after | Documents with diagnostics before / after | Opening findings after |
| --- | --- | --- | --- |
| Disabled-link fixture | 04 / 06 | 20 of 88 / 0 of 88 | 0 of 252 |
| Shared runtime | 03 / 07 | 20 of 52 / 0 of 52 | 148 of 164 |

Every opening retained its prior result. The recorded control attributes,
item heights, focus snapshots and clicks matched across all 140 document
pairs. Super-compact rows retained `1lh`. The fixture blocked 116 disabled
link attempts and 44 ARIA-disabled button attempts. All 44 enabled
comparisons activated once. The pre-adoption runtime still missed automatic
entry at unavailable endpoints. Its missed targets provide no activation
guard evidence.

The comparison reports still exit 1 because they include earlier
failures. Local records under `dist/reports/standalone-compiled-*`
retain the original batches. The first failed story assertion and
the passing repeat are under `dist/reports/standalone-attribute-stories-*`.

```sh
yarn nx run cem-elements:test --args='cem-menu-item.stories.ts cem-menu.stories.ts cem-dropdown.stories.ts composite-menu-focus.stories.ts'
```

### Disabled link exception

**The `links` fixture passed all 252 opening checks.** It let automatic
menu entry focus a disabled link that arrow navigation already reached.
The exception applies to an anchor with `part="control"`, `role="menuitem"`,
`aria-disabled="true"`, `tabindex="-1"` and no `href` or `disabled`
attribute of its own. It must be projected directly by a disabled
`cem-menu-item` with a source `href` into the menu composite. Only that
immediate host is exempt from the disabled-ancestor check. The
[fixture](../../../tools/cem-components/standalone-menu-entry-policy.mjs)
leaves explicit target resolution and invocation guards unchanged.

#### Matched results

Each version ran 88 compiled documents at 320px with both launcher
placements and normal and super-compact densities. Chromium and Firefox
ran keyboard and mouse cases. Chromium also ran emulated taps. The
comparison used the previous `aria` fixture on the same expanded case
list. Its 136 misses include the original 48 cases, which remain in
their own raw collection.

| Automatic destination | Openings | Previous fixture reached | Link exception reached |
| --- | ---: | ---: | ---: |
| Ready disabled link | 112 | 0 | 112 |
| Delayed disabled link | 24 | 0 | 24 |
| ARIA-disabled button | 100 | 100 | 100 |
| Enabled button between native disabled buttons | 16 | 16 | 16 |

The 96 link-only openings included 72 with every link disabled and 24
with an enabled middle link. Across all 24 delayed disabled-link cases,
the first group contained just First. That included eight ArrowUp
openings with three links by settlement. Focus moved once from the
empty container to First and stayed there as the other links arrived.
The previous fixture cancelled those transfers and left focus on the
body after Escape.

All **116 disabled-link activation attempts** kept the menu open and
focus on the intended item. Enter and Space produced no item click.
All 32 mouse clicks and 12 emulated taps hit the intended anchor and
were cancelled. No disabled link gained an `href`, invoked a handler,
dispatched a command, navigated or dismissed the menu. The other 44
disabled-button attempts were blocked. Enabled controls delivered 28
commands and 16 fragment navigations. All openings ended with focus
on the launcher. Recorded item heights matched across all 88 document
pairs, including the super-compact `1lh` rows.

The [boundary tests](../../../tools/cem-components/standalone-menu-link-boundaries.test.mjs)
ran 12 isolated cases in each browser. They checked the projected shape,
an unexpected live `href`, missing source `href`, a disabled control,
disabled or ARIA-disabled ancestors, hidden and inert hosts, `none`,
a valid named target, autofocus and invalid-target fallback. The first
test harness rejected its own root URL before loading a document.
The repeat fixed the local route and passed both browser tests.

Before the [attribute repair](#separate-template-diagnostic), the same
20 documents per version recorded diagnostics. Those original results
remain separate from the post-repair checks. The
[Theme startup results](slider-trigger-startup.md#standalone-policy-during-theme-startup)
distinguish native request processing from focus delivery.

#### Reproduce the link comparison

Use the pre-adoption build at `57a2ebd9` for the historical response
patches below. For current builds use the shared commands at the end.

The local records under `dist/reports/standalone-compiled-*` use 04 for
the link exception and 05 for the previous fixture. Boundary runs 01
and 02 are stored separately. Use fresh collection directories.

```sh
base=dist/reports/standalone-compiled
for engine in chromium firefox; do
  node tools/cem-components/standalone-menu-compiled.mjs "$base-$engine-10" "$engine" links --links
  node tools/cem-components/standalone-menu-compiled.mjs "$base-$engine-11" "$engine" aria --links
done
node --test tools/cem-components/standalone-menu-link-boundaries.test.mjs
node tools/cem-components/standalone-menu-compiled-report.mjs dist/reports 10 11 --links
```

### Reproduce the compiled comparison

Local `dist/reports/standalone-compiled-*` records retain the initial
Chromium observations in 01, the fixture in 02 and the unmodified
runtime in 03. The [report](../../../tools/cem-components/standalone-menu-compiled-report.mjs)
reads both collections and exits 1 for retained findings, including
diagnostics. Use fresh directories for collection.

```sh
base=dist/reports/standalone-compiled
for engine in chromium firefox; do
  node tools/cem-components/standalone-menu-compiled.mjs "$base-$engine-08" "$engine" aria
  node tools/cem-components/standalone-menu-compiled.mjs "$base-$engine-09" "$engine" runtime
done
node tools/cem-components/standalone-menu-compiled-report.mjs dist/reports 08 09
```

## Reproduction

Use built local dependencies and fresh batch identifiers. The
[collector](../../../tools/cem-components/standalone-menu-entry-review.mjs)
saves raw events. The [report](../../../tools/cem-components/standalone-menu-entry-report.mjs)
exits 1 for outstanding findings. Lifetime assertions run in the collector.
Under `dist/reports/standalone-*`, 01 and 02 retain the original runtime
and Theme fixture, 03 and 04 hold policy entry, targets and first lifetime
observations, and 05 and 06 hold the corrected lifetime runs. Endpoint
batches 07 and 08 are separate. The first ARIA-disabled fixture used
09 and 10 for direct checks and 11 for the failed projected check.
Batches 13 and 14 hold the revised fixture results. Odd batches used
external launchers and even batches used internal ones.

```sh
base=dist/reports/standalone
for batch in 15 16; do
  placement=
  if test "$batch" = 16; then placement=--internal; fi
  for engine in chromium firefox; do
    for group in entry targets lifetime; do
      option=
      if test "$group" != entry; then option=--$group; fi
      node tools/cem-components/standalone-menu-entry-review.mjs "$base-$group-$engine-policy-$batch" "$engine" policy $placement $option
    done
  done
  node tools/cem-components/standalone-menu-entry-report.mjs dist/reports "$batch" policy
done
```

To reproduce the previous comparison, collect `entry` and `targets` for
both `runtime` and `fixture` in place of `policy` with fresh batch IDs.
Omit the final `policy` argument to the report. The original comparison
still uses its historical final-item expectation for delayed ArrowUp.

For the endpoint review, collect both versions under a fresh batch
per placement. The endpoint report exits 1 for the recorded focus
findings. Its JSON includes each observation's comparison and findings.

```sh
base=dist/reports/standalone-endpoints
for batch in 17 18; do
  placement=
  if test "$batch" = 18; then placement=--internal; fi
  for engine in chromium firefox; do
    for arm in runtime policy; do
      node tools/cem-components/standalone-menu-entry-review.mjs "$base-$engine-$arm-$batch" "$engine" "$arm" $placement --endpoints
    done
  done
  node tools/cem-components/standalone-menu-endpoints-report.mjs dist/reports "$batch"
done
```

For the revised ARIA-disabled fixture use these five collections. The
projected report checks the wrapper and its control independently.

```sh
base=dist/reports/standalone
for batch in 19 20; do
  placement=
  if test "$batch" = 20; then placement=--internal; fi
  for engine in chromium firefox; do
    for group in entry targets lifetime endpoints projected; do
      option=
      if test "$group" != entry; then option=--$group; fi
      node tools/cem-components/standalone-menu-entry-review.mjs "$base-$group-$engine-aria-$batch" "$engine" aria $placement $option
    done
  done
  node tools/cem-components/standalone-menu-entry-report.mjs dist/reports "$batch" aria
  node tools/cem-components/standalone-menu-endpoints-report.mjs dist/reports "$batch" aria
  node tools/cem-components/standalone-menu-endpoints-report.mjs dist/reports "$batch" aria --projected
done
```

## Shared runtime verification

The [runtime contract](../../cem-elements/docs/composite-menu-contract.md#standalone-popup-entry)
applies the entry policy after the native binding processes opening.
The surface resolver checks explicit targets and autofocus before the
menu looks for an endpoint. The menu owns the pending direction and
focus origin. It releases the request before moving focus. The native
binding still owns activation, dismissal and return focus.

The fixture used the literal `cem-menu-item` tag. The
[declarative boundary](../../../docs/declarative-ui-principle.md)
requires reusable capabilities. The runtime verifies that the immediate
owner has a live `action-control` guard and checks the same disabled
anchor shape. Matching markup with no connected guard cannot claim the
exception. CSS, menu row dimensions and activation handlers are unchanged.

Chromium and Firefox used built modules. The shared collectors added
trace calls at request, resolution, cancellation and delivery. The
[boundary test](../../../tools/cem-components/standalone-menu-link-boundaries.test.mjs)
and [browser stories](../../cem-elements/src/lib/composite-menu-focus.stories.ts)
ran without trace patches.

| Check | Result |
| --- | --- |
| Shared entry and focus targets | 492 passed |
| Cancellation, replacement and reopening | 128 passed |
| Direct endpoints and projected buttons | 480 and 340 passed |
| Disabled-link boundaries | 14 per browser passed, including absent and disconnected guards |
| Compiled declarations | 252 openings in 88 documents, zero diagnostics |
| Focused Storybook suite | 57 passed across eight files |

The compiled results matched fixture batch 06 for every recorded
attempt and geometry comparison. All 116 unavailable-link attempts and
44 ARIA-disabled button attempts remained blocked. The 44 enabled
comparisons each activated once. Normal and super-compact rows retained
`3rem` and `1lh` respectively. These runs exclude physical touch, pen
and spoken feedback. The original failures stay in their own batches.

The new stories first reproduced three misses on the previous build,
covering a ready ARIA-disabled button, delayed ArrowUp to a disabled
link and a missing container. Other cases check blur followed by refocus,
`none`, replacement and Escape. The local logs use
`dist/reports/standalone-adoption-*`. Shared batches 15 and 16 use
external and internal launchers. Compiled batch 08 compares to the
saved link fixture in 06.

### Reproduce shared entry

Build with `yarn nx run cem-elements:build`. Use fresh output directories.
Run the five collections above with `shared` in place of `aria` for both
collectors and reports. The following comparison requires the saved
fixture batch. The boundary test and browser stories run independently.

```sh
node --test tools/cem-components/standalone-menu-link-boundaries.test.mjs
for engine in chromium firefox; do
  node tools/cem-components/standalone-menu-compiled.mjs "dist/reports/standalone-compiled-$engine-09" "$engine" shared --links
done
node tools/cem-components/standalone-menu-compiled-report.mjs dist/reports 09 06 --shared
yarn nx run cem-elements:test --args='cem-menu-item.stories.ts cem-menu.stories.ts cem-dropdown.stories.ts composite-menu-focus.stories.ts surface-references.stories.ts native-surface.stories.ts menu-task-relay.stories.ts cem-theme-switch.stories.ts'
```
