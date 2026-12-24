# Slider gallery theme trigger during Chromium startup

**Keyboard access can fail before the first usable theme button appears.**
Tab can pass a missing button, focus can land on a 0×0 button, and a
trusted click can arrive before the popup exists. The [slider gallery](../playgrounds/cem-slider-gallery.html)
used the previous runtime for the original trace. See the
[shared runtime check](#shared-runtime-startup) for the adopted menu policy.
The original page inset and super-compact header were retained.

## From first paint to a usable button

The [probe](../../../tools/cem-components/slider-trigger-startup.mjs)
recorded 18 fresh Chromium loads without artificial delays. All showed
a zero-width theme host in the first frame sampled with the Theme label
visible. The first content link was already visible. Each native button
was inserted once. Its box acquired width as the nested icon rendered.

| Milestone | Observed time across the 18 loads |
| --- | ---: |
| Browser first paint, from navigation | 24–44 ms |
| Browser first contentful paint, from navigation | 1,756–2,012 ms |
| Native button inserted, from first visible label sample | 777–995 ms |
| Popup inserted, from button insertion | 22–45 ms |
| Glyph inserted, from button insertion | 70–135 ms |
| Button center first hit in a frame, from first visible label sample | 855–1,144 ms |

These are local measurements rounded to the nearest millisecond. Chromium
paint entries describe the page. Frame samples check layout, visibility
and hit testing before paint. They cannot identify the exact presentation
time for an individual element. Mutation records mark the first callback
observing each insertion. Resource timing, keyboard events and these
samples all use the document's performance clock. The page remained
foregrounded. No inference about production latency follows from the
instrumented headless timings.

The [page](../playgrounds/cem-gallery-page.xhtml) renders the Theme label
and a switch host. The [switch](../src/components/cem-theme-switch/cem-theme-switch.xhtml)
then renders an icon button and dropdown as separate children. The
super-compact button has zero minimum height and depends on its content.
The popup and glyph can become available at different times.

## Keyboard observations

Each group used three mouse-capable contexts and three with touch
emulation. All navigation and activation used real browser keyboard
input. The first two Tabs started from the document without assigning
focus. The probe used Enter only when the second Tab reached Change theme.

| When the second Tab was sent | Outcome |
| --- | --- |
| Immediately after the first Tab at the visible Playground link | All six skipped to the cem-field link. Focus stayed there as the trigger appeared. Shift+Tab then reached the trigger in all six. |
| After observing the native button attached | All six reached the button. Four focused it at 0×0. Two of those four failed to open the menu. |
| After the earlier inset probe's resize and price readiness checks | All six reached the visible button and opened the menu. |

In the two failed Enter attempts, the browser delivered a trusted click
to the correctly named button 15ms and 13ms before popup insertion. No
menu appeared within two seconds. Two other 0×0 clicks arrived 42ms and
30ms after popup insertion and opened the menu. A visible glyph alone
cannot establish keyboard readiness.

The last group started at 1280×720 and resized to 320×900 after network
idle. Its price checks finished 242–281ms after the first positive button
hit. These six repeats did not reproduce the [earlier zero-width observation](slider-gallery-insets.md#density-on-the-price-demo)
at that checkpoint. Reset itself was inserted before the theme button
in all 18 traces. Waiting for price controls cannot establish header
readiness.

## Controlled delays and settled checks

Separate 320px runs held all requests for one declaration, once per
pointer profile. Each response was released unmodified. The screenshots
in the local output show focus before release.

| Held declaration | Result in both runs |
| --- | --- |
| Theme switch | Tab went to the field link before the switch rendered its trigger. |
| Icon | Tab focused a 0×0 button. Enter arrived after popup insertion and before the glyph, and the menu opened. |
| Dropdown | A visible, focused 13.97×16px button received Enter. Its trusted click preceded popup insertion by 77ms or 94ms. The menu stayed closed after release. |

The report records findings in **10 of 18 ordinary runs** and **six of
six delayed runs**. All 24 separate settled checks passed. Starting from
Playground, Tab reached the button, Enter opened the menu, Escape returned
focus, Tab moved to the field link and Shift+Tab returned to the trigger.
All final buttons measured 13.96875×16 CSS pixels with a zero zone minimum.
This preserves the earlier failures and does not establish target-size
conformance or physical touch behavior.

## Fixture-only readiness guard

The guard prevented zero-size focus and premature activation in two
Chromium batches. **Early Tab still bypassed the trigger, and two menus
lost focus before Escape.** Production behavior remains unchanged.

With `--guard`, the fixture makes the newly inserted, unfocused button
inert and transparent. It keeps the layout measurable. A frame check
requires a rendered glyph, positive button and glyph dimensions, an
enabled button and a native toggle target matching the auto popover and
`aria-controls`. The fixture clears its inert state without moving focus.
The report checks the visible glyph, accessible label, button center hit,
native binding and unchanged focus at that point. Every admitted button
measured 13.96875×16 CSS pixels in super-compact density.

Each batch used the original 18 ordinary and six delayed scenarios.
The two numbers in each cell are the counts for batch 01 and batch 02,
respectively. A skip means the second Tab reached the cem-field link.
The button state at keydown distinguishes the two reasons.

| Second Tab timing | Runs per batch | Button absent | Button inert | Reached ready trigger |
| --- | ---: | ---: | ---: | ---: |
| Immediately after first Tab | 6 | 6 / 6 | 0 / 0 | 0 / 0 |
| After button insertion | 6 | 0 / 0 | 2 / 5 | 4 / 1 |
| After resize and price checks | 6 | 0 / 0 | 0 / 0 | 6 / 6 |
| Switch held | 2 | 2 / 2 | 0 / 0 | 0 / 0 |
| Icon held | 2 | 0 / 0 | 2 / 2 | 0 / 0 |
| Dropdown held with glyph present | 2 | 0 / 0 | 2 / 2 | 0 / 0 |

Focus stayed on the field link through readiness in all 14 skips in
batch 01 and all 17 in batch 02. Shift+Tab reached the ready trigger
in each case. The guarded probe then pressed **a fresh Enter**. The
original probe only checked reverse focus at this point. No key was
intercepted or replayed. Each Enter generated one trusted trigger click
and opened the menu, including the later settled checks (47/47 and 48/48).

### Focus loss before Escape

- Batch 01, `early-mouse-2`. After the reverse Tab and Enter, the
  popup received focus as Theme. By the open-menu sample, focus was
  on the document body. Escape closed the menu, but the trigger did
  not regain focus within two seconds. This terminated that trace.
  The other 23 settled checks passed.
- Batch 02, `created-mouse-2`. All 17 reverse-navigation activations
  returned focus. In the separate settled sequence this case showed
  the same Theme → body transition before Escape and the same timeout.
  The collector recorded the failure and continued without restoring
  focus. Tab reached the field and Shift+Tab reached the trigger.
  The other 23 settled checks passed.

The two primary collectors and both guarded reports exited 1. Both
delayed-dropdown collectors exited 0. The enclosing shell for batch 01
reported 143 after the observers recorded the child exits. All 24 raw
records are present for each batch. The original 16 findings reproduce
unchanged. The different activation sequences leave causality open.

## Matched popup focus traces

**The empty Theme menu lost focus when its temporary `tabindex` was
removed.** This happened with and without the trigger guard. All 22
new losses occurred before Escape. The previous two failures have the
same visible sequence, but their traces lack the blur stacks needed
to confirm the cause individually.

Each batch paired 16 unguarded and 16 guarded Chromium loads at 320×900.
Each arm used eight mouse-capable and eight touch-emulated contexts.
All input was keyboard input. In all 96 loads the second Tab passed an
**absent** button, with zero inert skips. Focus stayed on the field link
until Shift+Tab. Both arms checked glyph visibility, trigger hit testing
and native binding before reverse navigation. Ready buttons measured
13.96875×16 CSS pixels with super-compact density and a zero zone minimum.

After Shift+Tab, Enter opened the menu and Escape closed it. The probe
then waited for network idle, focused Playground and used Tab, Enter
and Escape again. This second sequence retains the earlier “settled”
label. Network idle can precede menu rendering. The final Tab and
Shift+Tab reached the field and trigger in every load.

| Timing | Unguarded focus losses | Guarded focus losses |
| --- | ---: | ---: |
| 01 · Wait for glyph locator, then dismiss on open | 1/32 openings, on reopening | 0/32 openings |
| 02 · Check readiness every frame, dismiss on open | 0/32 openings | 0/32 openings |
| 03 · Keep first opening through button arrival | 4/8 first openings | 1/8 first openings |
| 03 · Keep reopening through button arrival | 8/8 reopenings | 8/8 reopenings |

Batch 02 sent all 64 Escapes before any menu button appeared. In 15
of those openings, the empty menu held focus and Escape returned it.
Batch 03 alternated which opening waited for a button to attach.
The other 32 immediate dismissals had no focus losses. In the 11
delayed openings without a loss, the menu container was absent at
Enter and focus **stayed on the trigger** through button arrival and
Escape. That is a separate menu-entry problem. The batches deliberately
vary timing and cannot estimate real-world failure rates.

### What removed focus

In batch 01, unguarded `early-mouse-2`, the second Enter opened an empty
menu. Times below are milliseconds from navigation on the page clock.

| Time | Observation |
| ---: | --- |
| 3380.5 | The dropdown focused the Theme container with `tabindex="-1"`. |
| 3383.3 | The observer saw the Light button arrive while Theme held focus. |
| 3393.8 | Synchronous blur ran in composite menu synchronization, inside removal of `tabindex`. Theme was connected, the popup was open and there was no related focus target. |
| 3398.9 | The attribute observer reported the change from `-1` to absent. |
| 3443.7 | Escape reached the document body with the popup still open. |
| 3444.0 | Native closing began. The popup was closed by keyup. Focus remained on the body for the two-second check. |

All 22 losses showed that sequence. Across 192 openings the trigger,
panel, menu host and container retained their identities once inserted.
All 192 trusted activations opened the popup and Escape closed it.
The trace uses per-document node identities, capture listeners and
mutation records. It leaves native focus, key delivery and rendering intact.

The [dropdown entry handler](../../cem-elements/src/lib/popup-capability.ts)
asks for a menu target once and calls `focusSurface`. The
[composite menu](../../cem-elements/src/lib/composite-menu-capability.ts)
can supply the empty container. Its nested submenu path records a pending
entry and tries to focus the arriving item before removing `tabindex`.
The standalone dropdown path has no corresponding pending request.

## Fixture-only empty menu handoff

**All 23 focused empty menus transferred focus to Light before losing
`tabindex`.** All 64 gallery activations opened the popup and all 64
Escapes closed it with focus on Change theme. No new focus loss to the
document body occurred. Nine openings still had focus on the trigger
after buttons arrived.

The [fixture](../../../tools/cem-components/slider-menu-handoff.mjs)
changes only Playwright's response for the built composite menu module.
It remembers a first-item request when a standalone Theme popup opens
with an empty focusable container. Blur or native closing cancels the
request. Immediately before removing `tabindex`, it focuses the first
eligible item only if the same container still has focus inside the same
open popup. It uses the runtime's item order and leaves native keyboard
delivery, activation and dismissal intact. No shared code or built file
changed.

The two arms repeated batch 03's keyboard timing on fresh gallery loads.
Each load had one opening held through button arrival and one immediate
dismissal. The table covers only the held openings.

| Trigger guard | Handoffs after Shift+Tab | Handoffs on reopening | Focus stayed on trigger |
| --- | ---: | ---: | ---: |
| Off | 3/8 | 8/8 | 5/16 |
| On | 4/8 | 8/8 | 4/16 |

In every handoff, Light received focus while the container still had
`tabindex="-1"`, held focus through its removal and received Escape.
The nine other held openings lacked a container at Enter. They never
focused the empty menu and remain separate from the 11 earlier cases.
These are fresh timing observations. The original 22 losses remain
recorded in the earlier batches.

**Early Tab** passed an absent button on all 32 loads. Focus stayed on
the field until reverse navigation. There were no inert skips. The
super-compact trigger remained 13.96875×16 CSS pixels at 320px with
zero zone and minimum height.

### Cancellation controls

The [isolated checks](../../../tools/cem-components/slider-menu-handoff-check.mjs)
connected the real popup and menu capabilities to an empty menu. After
keyboard entry, each case inserted a disabled button followed by Light
and Dark. The original and candidate ran separately. Explicit blur and
outside focus used DOM methods to control the exact point of departure.

| Before the items arrived | Original | Candidate |
| --- | --- | --- |
| Empty menu focused | Focus dropped to body | Light received focus, then Escape returned to trigger |
| Escape | Trigger retained focus | Trigger retained focus |
| Explicit blur | Body retained focus | Body retained focus |
| Outside button focused | Popup closed with focus outside | Popup closed with focus outside |
| Escape and fresh Enter | Focus dropped to body | New opening transferred focus to Light, then Escape returned to trigger |

## Entry before the menu container exists

**The dropdown consumes the keyboard entry request before it has a
focus target.** In the new Chromium traces the menu host was registered
at Enter. The focusable container and Light button appeared later.
Neither arrival triggered another lookup. The earlier fixture can only
transfer focus from a container that already holds it.

### The nine saved cases

All nine occurred on the first opening after Shift+Tab. The five
unguarded cases were `early-mouse-5` and `early-touch-1/3/5/7`. The four
guarded cases were `early-touch-1/3/5/7`. In each case, the same popup
and menu host stayed connected, and focus stayed on Change theme
through Escape. The saved traces show DOM events and mutations. Only
the new batch records internal calls.

| Observation after Enter | Nine saved cases | Eleven fresh cases |
| --- | ---: | ---: |
| Native opening began | 1.9–3.5 ms | 1.8–3.3 ms |
| Entry callback finished without a target | Unobserved | 10.2–27.7 ms |
| Container insertion observed | 15.8–31.0 ms | 13.4–34.0 ms |
| First button insertion observed | 113.7–140.6 ms | 86.0–167.5 ms |
| Temporary container `tabindex` removal observed | 128.3–155.7 ms | 93.9–182.2 ms |

### Request lifetime

The [trace hooks](../../../tools/cem-components/slider-menu-entry-trace.mjs)
run only in JavaScript responses served by Playwright. They record
the existing branches without changing focus or replaying input.

1. The [native binding](../../cem-elements/src/lib/native-popup-binding.ts)
   marked entry requested on the trusted click. Its open-state
   synchronization cleared the flag and called the entry handler.
2. The [dropdown](../../cem-elements/src/lib/popup-capability.ts)
   found the registered menu, but it had no container or items.
   [Surface focus](../../cem-elements/src/lib/surface-references.ts)
   resolved no target. In each fresh case the callback had finished
   roughly 3–6 ms before the container insertion was observed.
3. The [menu](../../cem-elements/src/lib/composite-menu-capability.ts)
   synchronized the empty container and later recognized the first
   eligible button. Both times there was no pending entry or handoff.
   Focus stayed on Change theme until Escape closed the popup.

The fresh batch had six cases without the trigger guard and five with it.
The other 21 held openings transferred focus from the empty container
to Light. All 64 activations opened and closed normally, and Escape
left focus on the trigger. Separately, all 32 early Tabs passed an
absent button and left focus on the field until reverse navigation.
The super-compact trigger remained 13.96875×16 CSS pixels at 320px.

The [isolated controls](../../../tools/cem-components/slider-menu-entry-check.mjs)
used a registered menu and external trigger, then inserted the container
and added Light on the next animation frame. With the original runtime and the earlier
handoff fixture, dismissal kept the popup closed, deliberate blur left
focus on the body, and outside focus stayed outside. The external trigger
is outside the dropdown host, so moving focus from it to the outside
button left the popup open until Escape. A fresh Enter after dismissal
and item arrival focused Light. These checks confirm the observed
behavior. They do not establish a cancellation policy for a future fix.

## Fixture-only deferred menu entry

The [candidate](../../../tools/cem-components/slider-menu-deferred.mjs)
holds a first-item request when the registered Theme menu lacks a
container at entry. The trigger keeps focus until an eligible item
appears. The request belongs to that menu, its native popup binding and
the first container observed. The fixture clears the request before
moving focus and cancels it on blur, native closing or replacement.
The existing empty-container handoff still handles an already focused
menu. No keys are intercepted or replayed.

Only Playwright responses change. The fixture uses a trusted click with
`detail === 0` as a proxy for keyboard activation. This includes the
Enter activations tested here. It cannot distinguish every input source.

### Matched gallery results

Each Chromium batch paired 16 guarded and 16 unguarded loads. Each load
had one opening held through item arrival and one immediate dismissal.
**Light received focus in every held opening.** The table distinguishes
the three ways focus reached Light. The last column counts only the
requests cancelled by early Escape in the separate immediate checks.

| Batch | Deferred from trigger | From focused container | Item already present | Early cancellations |
| --- | ---: | ---: | ---: | ---: |
| 01 | 9 | 22 | 1 | 8 |
| 02 | 8 | 24 | 0 | 11 |

Batch 02 also cleared the activation marker on native closing. In each
batch, all 64 Enter activations opened the popup and Escape closed it
with focus on the trigger. Neither batch lost focus to the body or left
focus on the trigger through item arrival in a held opening.

Separately, the early Tab passed an absent button on all 32 loads per
batch. Focus stayed on the field until reverse navigation. There were
no inert skips. The 320px gallery retained its super-compact
13.96875×16 CSS pixel trigger and zero zone minimum. These keyboard
checks leave physical input and target-size acceptance open.

### Cancellation and replacement

The final isolated run passed all 12 scenarios. A disabled button
arrived before the eligible Light and Dark buttons in every case.

| Situation | Observed result |
| --- | --- |
| Ordinary entry | Light received focus once. Escape returned focus to Change theme. |
| Escape before arrival | The menu stayed closed and focus stayed on the trigger. |
| Blur, outside focus, or blur followed by refocus | No late transfer. Focus stayed on the body, Outside or the refocused trigger respectively. |
| Trigger, panel, menu host or container replaced | Each replacement cancelled the old request. No arriving item took focus. |
| Close and reopen with Enter | The old request was cancelled before the fresh request. Only the fresh request focused Light. |
| Mouse click, including reopening after keyboard dismissal | Neither mouse activation created a deferred request. |

The first control run retained four failed assertions. For blur, outside
focus, menu replacement and mouse activation, the last recorded event
was the closing `beforetoggle`, when the panel was still open. Sampling
after the native close confirmed dismissal in all 11 scenarios in run
02. Run 03 added the keyboard-to-mouse reopening check. The original
and handoff-only comparisons retained their previous outcomes.

The [standalone menu review](standalone-menu-entry.md) found gaps in
arrow and pointer entry and an override of `focus-target="none"`.
The [standalone policy fixture](standalone-menu-entry.md#policy-fixture-results)
tested one ArrowUp move to the last eligible item in the first available
group. The original startup evidence and early Tab skips remain separate.

## Standalone policy during Theme startup

The [disabled-link policy](standalone-menu-entry.md#disabled-link-exception)
ran in Playwright responses for the existing slider gallery. The Theme
menu contains enabled buttons. This checks compatibility with startup.
The compiled menu tests cover disabled links and their activation guards.
The readiness guard only changes when the trigger becomes available.
Neither arm used the earlier Theme-specific handoff or replayed keys.

Chromium 148.0.7778.96 ran 16 fresh 320×900 loads per arm in each
batch, split evenly between mouse-capable and touch-emulated contexts.
Input was keyboard only. Each load opened twice, once after Shift+Tab
and once after network idle and Tab. The probe alternated which opening
waited for an attached button before Escape. It dismissed the other as
soon as it observed an open popup.

### One missed entry before native processing

In batch 01, **31 of 32 openings held for an item reached Light**.
The unguarded `early-touch-4` reopening already had one button at
Enter. Relative to Enter, the native click requested entry at 0.4 ms,
`beforetoggle` signalled opening at 1.4 ms and the item check returned
at 9.3 ms. Escape arrived at 10.3 ms. The only recorded `toggle` was
for closing at 22.4 ms. Focus stayed on Change theme. The native
binding never consumed this request, so the standalone policy had no
opportunity to move focus. The held check still fails and its report
exits 1. This one observation cannot establish an effect of the guard.

The 32 immediate dismissals in batch 01 included 14 before consumption,
13 cancellations of pending transfers and five direct entries to Light.
An immediate Escape tests dismissal and cancellation independently of
the held entry requirement.

### Separate processing control

Batch 02 also waited for the binding's `consumed` trace for the current
Enter on held openings. It never waited for a particular focus target.
This extra observation adds time and leaves batch 01 unchanged.
All 32 held openings in the control reached Light. Its 32 immediate
dismissals included 14 before consumption, 15 cancellations and three
direct entries.

| Held openings | From trigger | From empty container | Direct to Light | Closed before consumption |
| --- | ---: | ---: | ---: | ---: |
| 01 unguarded | 5 | 10 | 0 | 1 |
| 01 guarded | 5 | 11 | 0 | 0 |
| 02 unguarded | 5 | 11 | 0 | 0 |
| 02 guarded | 5 | 10 | 1 | 0 |

Across both batches, all 128 Enter activations opened the popup
through a trusted click. All 128 Escape checks closed it with visible
focus on the trigger. No transfer occurred after dismissal. Every
deferred move reached Light once before the container lost its temporary
`tabindex`. No opening lost focus to the body before Escape.

### Early Tab and sizing

On all 64 loads, Tab passed an **absent** trigger. There were zero
inert skips. Focus remained on the field link until Shift+Tab reached
the ready trigger. The final Tab and Shift+Tab reached the field and
trigger respectively. The readiness guard cannot address a missing
button. Super-compact sizing retained the 13.96875×16 CSS pixel trigger,
zero coupling minimum and zero minimum height in both input profiles.

The [shared policy](standalone-menu-entry.md#shared-runtime-verification)
now applies once the native binding processes an open request. The
pre-consumption Escape failure and early Tab skips remain open separately.
Native timing is unchanged. The readiness guard remains fixture-only.

## Shared runtime startup

The shared collectors traced the built menu without the old entry
replacement. The report distinguishes Tab to a ready trigger from a
skip followed by Shift+Tab. Direct visits require visibility, hit testing
and native binding at the second Tab. The same activation and dismissal
checks apply on both routes.

In batch 03, 30 of 32 loads skipped an absent trigger. The other two
reached the ready button directly on unguarded loads. One of these,
`early-touch-7`, had no recovery phase to hold, so both of its openings
were immediate. All **31 held openings** reached Light. Of the other
33 openings, seven reached Light directly, 12 cancelled pending work
and 14 closed before native processing. All 64 Escape checks passed.

In batch 04, the separate processing control, all **32 held openings**
reached Light. The 32 immediate dismissals included six direct entries,
13 cancelled transfers and 13 closures before processing. All 64 Escape
checks passed. Tab skipped an absent trigger on all 32 loads.

Together the shared runs recorded 62 absent-trigger skips, two direct
visits and zero inert skips. The super-compact trigger retained its
13.96875×16 CSS pixel size and zero minima. No late transfer or loss
of focus to the body was observed. These runs leave the earlier
`early-touch-4` miss open. The [rapid key check](#rapid-keys-and-immediate-reopening)
below identifies the recipient of an immediate ArrowDown.

## Rapid keys and immediate reopening

**ArrowDown reached the launcher before native processing in 61 of 64
rapid pairs.** It focused Light once. In the other three, Light already
had focus and ArrowDown moved to Dark. This follows the
[launcher contract](standalone-menu-entry.md#entry-contract). The
recipient matters even on a fully rendered menu. All six buttons were
present in 45 of the 61 early cases.

The [collector](../../../tools/cem-components/slider-trigger-startup.mjs)
used Chromium 148.0.7778.96 at 320×900. Each batch had 16 unguarded
and 16 guarded loads, split evenly between mouse-capable and
touch-emulated contexts. All input was keyboard input. The first
sequence alternated across loads. The other ran after network idle
on the same page.

- Enter → ArrowDown, observe the menu, then Escape → Enter → ArrowDown.
- Enter → Escape → Enter → Escape → Enter. The last opening stayed open
  through item arrival so the trace could detect delayed or duplicate moves.

Batch 01 issued consecutive trusted key presses without intermediate
page reads in each sequence. In the separate batch 02 control, the
driver waited for the binding to process Enter and all six buttons
to exist before the second key. It never waited for a focus result.
Escape → Enter stayed uninterrupted in both batches. The
[probes](../../../tools/cem-components/slider-menu-entry-trace.mjs)
recorded the pending entry flag, callback identities and event order
in Playwright responses. They preserved timer delays and native handlers.
The timings below are local observations with tracing overhead.

| Second key | Before processing on first pair | Before processing on immediate repeat | Recipient and outcome |
| --- | ---: | ---: | --- |
| Rapid ArrowDown | 30/32 | 31/32 | Trigger → Light in 61, Light → Dark in 3 |
| Rapid Escape | 32/32 | 32/32 | Trigger kept focus, popup closed in all 64 |
| Control ArrowDown | 0/32 | 0/32 | Light → Dark in all 64 |
| Control Escape | 0/32 | 0/32 | Light → trigger in all 64 |

Rapid ArrowDown reached the trigger 3.8–12.9 ms after Enter. The
[popup handler](../../cem-elements/src/lib/popup-capability.ts)
requested opening without another click. That cleared the pending Enter
flag before the directional lookup. Five transfers used the temporarily
focusable empty container before reaching Light. None moved to a second
item. The three rapid keys that arrived after processing took 21.3–36.8 ms.
There was one normal move from Light to Dark in each case.

### What survived Escape

All 64 rapid Escape presses arrived 2.1–9.2 ms after Enter. Each closed
the popup before the [native binding](../../cem-elements/src/lib/native-popup-binding.ts)
consumed the click request. No menu lookup or item focus occurred for
those dismissed openings. The pending flag was still true immediately
before each next click wrote true again. In the processing control the
flag was clear at every click.

In all 32 rapid sequences, callbacks scheduled by earlier transitions
ran while the final popup was open. In 20, one of those callbacks was
the last recorded event before entry processing. Each final opening
processed once and focused Light once. The 32 control sequences also
finished on Light. There was no observed duplicate or late item focus.
Both Enter requests seek Light. The [ArrowUp check](#immediate-arrowup-reopening)
below distinguishes the pending first-item request from a new last-item
request.

All 320 openings closed with focus on Change theme. Across 64 loads
the initial Tab skipped an absent trigger 64 times, with zero inert
skips. Shift+Tab recovered the trigger. Super-compact density retained
the 13.96875×16 CSS pixel button and zero coupling and height minima.
The earlier missed reopening and Tab skips remain open. No native
timing, readiness or sizing policy changed.

## Immediate ArrowUp reopening

**All 32 uninterrupted Enter → Escape → ArrowUp sequences focused System
exactly once.** Escape closed the first opening before the binding processed
Enter. The pending flag was still set when ArrowUp reached Change theme.
The [native request](../../cem-elements/src/lib/native-popup-binding.ts)
cleared it before reopening, and the
[popup handler](../../cem-elements/src/lib/popup-capability.ts) requested
the last item. Neither callback from the earlier opening and dismissal
moved focus back to Light.

Chromium 148.0.7778.96 ran 16 unguarded and 16 guarded gallery loads at
320×900. Each arm split evenly between mouse-capable and touch-emulated
contexts. All input was keyboard input. The probe waited until the six
enabled menu radio buttons were present with programmatic focus available.
ArrowUp alone established the identity of the last button. Each load then
ran both reopening sequences, alternating their order across loads.

| Sequence | Initial Enter destination before Escape | Pending at ArrowUp | System focused once |
| --- | --- | ---: | ---: |
| ArrowUp alone | No Enter | 0/32 | 32/32 |
| Enter → Escape → ArrowUp | Trigger retained focus | 32/32 | 32/32 |
| Wait for Enter processing, then Escape → ArrowUp | Light | 0/32 | 32/32 |

The uninterrupted sequence used consecutive trusted key presses with no
intermediate reads, waits or replay. Escape followed Enter by 3.8–9.4 ms.
ArrowUp followed Escape by 1.2–4.7 ms. These are observed keydown intervals
under local tracing. The control waited for the current Enter request to
finish processing, then sent Escape and ArrowUp consecutively.

The report checked the same trigger, popup and last button on each opening.
ArrowUp generated no click. Focus remained on System through all 64 earlier
callbacks in the rapid sequences and all 32 earlier callbacks in the
processed comparisons. The probe sampled after outstanding callbacks and
two animation frames, without waiting for focus success. Each final Escape
returned visible focus to Change theme. The test found no reason to change
native timing or replay keys on this route.

On all 32 loads the second Tab passed an absent trigger. Shift+Tab reached
it after readiness. These skips and the earlier missed opening remain open.
The super-compact trigger retained its 13.96875×16 CSS pixel size and zero
coupling and height minima. The results cover fully rendered menus in
Chromium. They do not establish physical input or spoken feedback coverage.

## Early Tab timing and the render queue

**The second Tab passed an absent button on 158 of 160 saved loads.**
In both direct visits the first Tab arrived after the button was usable.
The interval between keys was typical for the original batch. The new
measurements locate a long wait in the Theme trigger's first stylesheet
installation. The early keyboard failure remains open.

### Saved browser events

Times below are milliseconds since the mutation observer first saw the
index anchor. Each column gives a median for groups and the recorded
value for individual visits. The final column is the first sampled frame
with a visible glyph and a bound, non-inert button that passed hit testing.

| Chromium loads | Last icon-button response | First Tab | Second Tab | Between keys | Button inserted | Usable frame |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Standalone 03–04, 62 skips | 149.9 | 384.3 | 411.9 | 22.4 | 716.0 | 854.3 |
| Plain 03, early-touch-2, direct | 57.4 | 1656.0 | 1678.5 | 22.5 | 1142.9 | 1319.7 |
| Plain 03, early-touch-7, direct | 75.1 | 1054.8 | 1076.4 | 21.6 | 896.8 | 1014.8 |
| Rapid and ArrowUp batches, 96 skips | 134.2 | 338.3 | 355.9 | 13.8 | 628.7 | 752.9 |

All first Tabs reached the index. On the 158 skips the next trusted Tab
reached the field link 107–1622 ms before button insertion, measured
from keydown. Shift+Tab recovered visible trigger focus after readiness.
The two direct visits used touch emulation with a keyboard. These traces
record browser delivery only. They cannot explain why the first Tab
arrived later on those visits.

In 157 skips the last icon-button response had already finished. In
plain 03 early-mouse-8, Tab arrived at 595.4 ms, the nested host
appeared at 667.5 ms, the response ended at 679.6 ms and the button
appeared at 1617.9 ms. Even here another 938.3 ms elapsed after the
response. The fixture guard can only act once a button exists.

### Instrumented startup

[Response probes](../../../tools/cem-components/slider-startup-probes.mjs)
followed the trigger instance, its stylesheet job, the associated
compile request and dispatches on the same worker slot. The page used
the existing text-scale meta tag. Both arms used the built runtime,
local Playwright responses and a 320×900 viewport. Each arm used
eight mouse and eight touch-emulated contexts in Chromium 148.0.7778.96.
The collector waited for the index locator and sent consecutive Tabs.
It added no inter-key page reads, focus calls, replay or intentional delay.

| Stage, relative to index observation | Median ms | Range ms |
| --- | ---: | ---: |
| Trigger icon-button host connects | 9.0 | 6.7–11.8 |
| Stylesheet preflight compile enters queue | 13.8 | 10.5–18.8 |
| Last icon-button response ends | 129.7 | 84.4–158.6 |
| Nested declaration loader returns parsed document | 314.8 | 288.1–379.4 |
| First Tab keydown | 326.2 | 288.3–374.0 |
| Second Tab keydown | 337.4 | 301.4–397.7 |
| Preflight compile dispatched | 522.4 | 469.1–629.4 |
| Stylesheet ready | 553.6 | 502.1–675.9 |
| Trigger render submitted | 555.1 | 503.3–677.4 |
| Native button observed | 622.6 | 568.0–745.6 |
| First usable frame | 737.4 | 668.1–858.5 |

The gallery, Theme switch, icon button and dropdown had respectively
one, two, three and two resource entries per load in the saved and
instrumented batches. The outer declaration list, gallery page and Theme
switch requested the same icon-button URL through three distinct
[source cache keys](../../cem-elements/src/lib/cem-elements.ts#L3264).
The module specifier and two relative paths have different resolution
contexts. A response ending does not imply parsing or registration has
finished. The local routes do not measure production network transfers.

The [initial render](../../cem-elements/src/lib/cem-elements.ts#L5607)
waits for retained styles. The [processing host](../../cem-elements/src/lib/internal/runtime-support/processing-host-runtime.ts#L1002)
checks the compiled artifact before beginning stylesheet work. On all
32 loads **the second Tab arrived while that compile was queued**.
In 28 cases the nested declaration loader had already returned. All
32 showed 31 intervening dispatches on the same slot, including 27
slider renders and one action render already queued before the compile.
The median queue wait was 505.5 ms out of a 539.5 ms median stylesheet
wait. Button insertion followed stylesheet readiness by a median 71 ms.
These are elapsed intervals. Main-thread work and worker processing
can overlap, so they do not measure worker CPU time.

The driver issued the first Tab about 317 ms after index observation.
Estimated median delivery times were 10.4 ms and 2.1 ms using the
driver clock and browser time origin. The ordering above uses the page
clock alone. All 32 skips reached the field link and recovered on
Shift+Tab. None involved an inert button. The trigger retained
13.96875×16 CSS pixels and zero coupling and height minima.

## Full and reduced slider rendering

**Removing 20 matrix examples shortened the wait for Theme in all 32
pairs. Only one reduced load received usable Theme focus on the second
Tab.** Button creation and visible focus depended on different work.

The [fixture](../../../tools/cem-components/slider-startup-probes.mjs)
replaced only the four sliders and their inputs in each of five theme
wrappers with equal-length whitespace. Each response was 20,210 bytes.
The declarations, header, field link, other demos and forms stayed
intact. The two responses produced 28 and eight distinct slider render
jobs respectively. This comparison includes the cost of parsing,
rendering and laying out the omitted controls.

Each pair used adjacent fresh Chromium 148.0.7778.96 contexts at
320×900 with alternating workload order. Each of the plain and guarded
launches included eight mouse and eight touch-emulated pairs. Both used
the same index locator, consecutive native Tabs and separate reverse Tab
after a skip. The guard remained fixture-only. The working copy included
the existing text-scale meta tag.

### Timing and focus

Medians in milliseconds. Queue wait is a duration. Other times start
at first observation of the index anchor. A usable frame requires a
bound, non-inert trigger with a visible glyph and a successful hit test.

| 16 loads each | Compile queue wait | First Tab | Second Tab | Button | Glyph | Usable frame | Theme focus on second Tab |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain full | 474.5 | 313.5 | 328.2 | 585.6 | 684.4 | 696.2 | 16 absent skips |
| Plain reduced | 71.3 | 370.8 | 385.5 | 155.8 | 480.5 | 492.3 | 15 zero-size visits, one usable |
| Guarded full | 535.8 | 336.1 | 353.9 | 654.5 | 748.3 | 763.8 | 16 absent skips |
| Guarded reduced | 74.2 | 389.0 | 400.3 | 169.6 | 515.5 | 527.6 | 16 inert skips |

The number of already queued render jobs dispatched ahead of the
stylesheet prerequisite fell from 28 to eight in every pair. The
median paired reductions were 444 ms for queue wait, 461 ms for button
insertion and 227 ms for the first usable frame. Measured from
navigation, the usable frame arrived 360 ms earlier at the median.
These differences use individual pairs before taking the median.

The second Tab arrived later relative to the index in 31 pairs, by a
median 53 ms across all pairs. On the single usable visit, plain
early-mouse-1-reduced, the first Tab arrived at 839 ms and the second
at 847 ms, well after the usable frame at 449 ms. In the other 31
reduced loads the second Tab preceded the glyph. In plain
early-touch-6-reduced, focus reached the 0×0 button at 389 ms before
the popup appeared at 429 ms. The glyph arrived at 482 ms. All 48
skips reached the field link and recovered visible Theme focus on
Shift+Tab. Ready triggers remained 13.96875×16 CSS pixels with zero
coupling and height minima.

### Both header icons

The first Tab reached the index in all 64 loads. The link measured
0×0 at focus in 27 full and 31 reduced loads. Each of those 58 links
had been visible in an earlier frame and was visible again by Theme
readiness. The same sequence occurred on 27 of the 32 saved timing
loads in batch 03. This issue predates the reduced fixture.

The [index and Theme controls](../playgrounds/cem-gallery-page.xhtml#L68)
both use icon buttons. The [nested icon declaration](../src/components/cem-icon-button/cem-icon-button.xhtml#L9)
reached the browser registration decision before Theme button insertion
in every full load and after insertion in every reduced load. In the
plain reduced batch, the median gap from button insertion to glyph
appearance was 314.5 ms, compared with 97.2 ms in the full batch.
The timing supports testing an earlier icon declaration in a fixture.
It does not establish that earlier registration alone restores both
focus targets. Keep both failures open. No gallery or runtime behavior
changed.

## Earlier icon declaration and keyboard timing

**Keep the additional declaration in the fixture.** Defining
`cem-icon` earlier changed when the index link first acquired size.
That changed when Playwright sent Tab in the visibility-based test.

The [fixture](../../../tools/cem-components/slider-startup-probes.mjs)
added one outer `cem-icon` declaration immediately before the outer
`cem-icon-button` declaration. It retained the icon button's own nested
declaration. The control kept the original gallery declaration list.
Each comparison used both [slider workloads](#full-and-reduced-slider-rendering)
and both plain and guarded buttons. Each group of eight visits used four
mouse and four touch-emulated contexts with real keyboard input. Adjacent
pairs alternated which workload ran first and balanced declaration order
within each pointer profile. Chromium 148.0.7778.96 used a 320×900 viewport.

The collector observed the successful return from `customElements.define`
and the declaration that supplied it. At first focus, the index had to be
visible, pass a center hit test and match `:focus-visible`. Its text can
appear before the glyph, so the report also records glyph visibility.
Theme needed visible focus, an enabled, non-inert button, a visible glyph,
a successful center hit and the native popup binding. The first two Tabs
ran consecutively without assigning focus, replaying keys or reading the
page between them. Shift+Tab recovery after readiness was separate.

### Waiting for the index to be visible

The first sampled index frame had a positive area on all 32 original
loads. The outer declaration started all 32 at 0×0. On the full gallery,
the first visible, hittable index frame arrived a median 641 ms later
with the outer declaration. The second Tab arrived 514 ms later. The
first usable Theme frame moved only 28 ms earlier at the median and
arrived later in three of the 16 pairs. These are paired differences
relative to index insertion.

| Gallery | Usable index at focus | Usable Theme at focus | Both usable |
| --- | ---: | ---: | ---: |
| Full, nested | 3/16 | 0/16 | 0/16 |
| Full, outer | 16/16 | 16/16 | 16/16 |
| Reduced, nested | 1/16 | 1/16 | 1/16 |
| Reduced, outer | 16/16 | 9/16 | 9/16 |

The full nested runs skipped an absent button 16 times. On the reduced
gallery the nested runs had seven 0×0 Theme visits and eight inert skips.
The outer runs had four 0×0 visits and three inert skips. The usable
Theme frame came 72 ms earlier at the median in the reduced comparison.
The index visibility wait still affected delivery. In the reduced outer
runs the second Tab ranged from 345 to 914 ms after index insertion.

### Waiting only for index attachment

This separate control removed the visibility requirement from the
initial locator. It still used Playwright polling. It did not send
Tab synchronously at insertion. All 64 first Tabs reached the index,
54 times at 0×0. A text-only link counted as usable if it was visible,
hittable and showed keyboard focus.

| Gallery | Usable index at focus | Absent Theme | Inert Theme | 0×0 Theme focus | Usable Theme |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full, nested | 2/16 | 16 | 0 | 0 | 0 |
| Full, outer | 0/16 | 16 | 0 | 0 | 0 |
| Reduced, nested | 2/16 | 0 | 8 | 8 | 0 |
| Reduced, outer | 6/16 | 1 | 8 | 7 | 0 |

The outer declaration advanced the browser definition by a median
1,394 ms on the full gallery and 1,312 ms on the reduced gallery,
relative to index insertion. The first usable Theme frame advanced
by only 26 ms and 58 ms respectively. The second Tab came 9 ms and
12 ms earlier. On all 32 full loads it arrived during the stylesheet
preflight queue wait. On the reduced gallery, one nested and six outer
zero-size visits also preceded the popup binding.

All 49 skips in this control and all 27 in the visibility-based batch
recovered on native Shift+Tab after readiness. At readiness all 128
visits retained the 104.140625×19 index and 13.96875×16 Theme button
in CSS pixels. The super-compact coupling and height minima stayed
zero. These checks covered focus and binding. They did not activate
the menu or change the earlier activation findings.

### Declaration ownership

Each load recorded one successful browser definition. With only the
nested declaration, it came from a `cem-icon-button` after index
insertion. With the extra declaration, it came from the outer list
before insertion. The first index frame switched from a text-sized
89.984375×19 link to a 0×0 link. The
[icon button template](../src/components/cem-icon-button/cem-icon-button.xhtml#L322)
projects the link text through the same icon that renders the glyph.

All 128 visits across both declaration orders reported
`cem-element.registry_same_scope_duplicate` on later nested
`cem-icon` declarations. The observed loads resolved to the same icon
URL. The [registration rule](../../cem-elements/src/lib/cem-elements.ts#L1706)
rejects a second live declaration in the same scope. The
[remount regression](../../cem-elements/src/lib/declaration-remount.stories.ts#L42)
also checks that an identical live duplicate is refused. The evidence
counts affected visits. The observation window ends after readiness
and any reverse Tab, so the number of later attempts can vary.

The extra declaration did not provide a reliable first Tab sequence.
Keep native navigation, registration checks, sizing and the earlier raw
failures intact. Next isolate declaration ownership with two sibling
icon buttons, including a standalone control, before considering a
shared change.

## Reproduction

Use built playground dependencies and fresh directories. The collector
records observations even when the keyboard behavior fails. The
[report](../../../tools/cem-components/slider-trigger-startup-report.mjs)
checks trace completeness, writes JSON and exits 1 for startup findings.

```sh
base=dist/reports/slider-trigger
node tools/cem-components/slider-trigger-startup.mjs "$base-02"
node tools/cem-components/slider-trigger-startup.mjs "$base-dropdown-02" --hold-dropdown
node tools/cem-components/slider-trigger-startup-report.mjs "$base-02" "$base-dropdown-02"
```

For a guarded batch, run the following commands separately so a recorded
focus timeout does not prevent collection of the delayed dropdown or
analysis. The report lists early skips separately from failures.

```sh
base=dist/reports/slider-guard
node tools/cem-components/slider-trigger-startup.mjs "$base-03" --guard
node tools/cem-components/slider-trigger-startup.mjs "$base-dropdown-03" --guard --hold-dropdown
node tools/cem-components/slider-trigger-startup-report.mjs "$base-03" "$base-dropdown-03" --guard
```

Local evidence uses `slider-trigger-01`, `slider-trigger-dropdown-01`,
their process logs and `slider-trigger-audit-01/results.json`. The earlier
exploratory trace is separate. Chromium 148.0.7778.96 loaded repository
sources via local Playwright routes. The working copy already included
the text-scale meta tag. No gallery markup or native event was rewritten.
Guarded evidence uses `slider-guard-01` and `slider-guard-02` with matching
`slider-guard-dropdown-*`, process logs and `slider-guard-audit-*/results.json`.

### Reproduce a matched batch

Use the pre-adoption revision `57a2ebd9` for historical response patches.
Use fresh paths. For batch 01 omit both timing flags. For 02 keep only
`--frame-ready`. For 03 keep both as shown. Run each command even if a
collector records a focus timeout and exits 1.

```sh
base=dist/reports/slider-focus
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-04" --match-focus --frame-ready --escape-after-item
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-04" --match-focus --frame-ready --escape-after-item --guard
node tools/cem-components/slider-popup-focus-report.mjs "$base-plain-04" "$base-guarded-04"
```

The [matched report](../../../tools/cem-components/slider-popup-focus-report.mjs)
checks both arms against the same key sequence and timing profile.
The recorded arms ran concurrently in separate Chromium launches.
Local raw traces, process logs and reports use `slider-focus-plain-*`,
`slider-focus-guarded-*` and `slider-focus-audit-*/results.json` with
checksums. Reports 01 and 03 exited 1 and report 02 exited 0.

### Reproduce the handoff

Use fresh output paths. Both gallery commands use the candidate.
`--guard` independently enables the trigger readiness guard.

```sh
base=dist/reports/slider-handoff
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --match-focus --frame-ready --escape-after-item --handoff
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --match-focus --frame-ready --escape-after-item --handoff --guard
node tools/cem-components/slider-popup-focus-report.mjs "$base-plain-02" "$base-guarded-02"
node tools/cem-components/slider-menu-handoff-check.mjs "$base-control-03"
```

Local evidence uses `slider-handoff-plain-01`, `slider-handoff-guarded-01`,
`slider-handoff-audit-01/results.json` and two `slider-handoff-control-*`
runs with process logs and checksums. The second control run tightened
the focus and activation assertions. Both runs recorded the same outcomes.

### Reproduce the missing-container trace

Use fresh paths for collection. The first command below reads the saved
handoff batch. The extra `--entry` check reports focus remaining on the
trigger when Enter preceded container creation and Escape followed item
arrival. Both entry reports exited 1 for those findings. The earlier
reports are unchanged.

```sh
base=dist/reports/slider-entry
node tools/cem-components/slider-popup-focus-report.mjs dist/reports/slider-handoff-plain-01 dist/reports/slider-handoff-guarded-01 --entry
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --match-focus --frame-ready --escape-after-item --handoff --trace-entry
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --match-focus --frame-ready --escape-after-item --handoff --trace-entry --guard
node tools/cem-components/slider-popup-focus-report.mjs "$base-plain-02" "$base-guarded-02" --entry
node tools/cem-components/slider-menu-entry-check.mjs "$base-control-03"
```

The two gallery arms ran concurrently in separate Chromium launches.
Local evidence under `dist/reports/slider-entry-*` includes plain and
guarded batch 01, control runs 01 and 02, both audits, process logs and
checksums. Control run 02 also asserted final focus after dismissal.

### Reproduce deferred entry

Use fresh directories. Run the two gallery collectors in separate
Chromium launches and compare them with the entry check enabled.

```sh
base=dist/reports/slider-deferred
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-03" --match-focus --frame-ready --escape-after-item --handoff --trace-entry --defer-entry
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-03" --match-focus --frame-ready --escape-after-item --handoff --trace-entry --defer-entry --guard
node tools/cem-components/slider-popup-focus-report.mjs "$base-plain-03" "$base-guarded-03" --entry
node tools/cem-components/slider-menu-entry-check.mjs "$base-control-04" --defer-entry
node tools/cem-components/slider-menu-entry-check.mjs "$base-comparison-04"
```

Local evidence under `dist/reports/slider-deferred-*` includes both
gallery batches and audits, control runs 01–03, comparison runs 02–03,
process logs and checksums. Historical failures remain in the earlier
reports.

### Reproduce standalone Theme startup

Use fresh directories and separate launches. The current collector uses
the shared runtime. For fixture batches 01 and 02 use `57a2ebd9`.
For the processing control, use a different suffix and add `--after-consumption` to both collectors.
The [report](../../../tools/cem-components/slider-popup-focus-report.mjs)
rejects mixed policies and timing modes.

```sh
base=dist/reports/slider-standalone
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-05" --standalone-links
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-05" --standalone-links --guard
node tools/cem-components/slider-popup-focus-report.mjs "$base-plain-05" "$base-guarded-05" --entry
```

Local evidence under `dist/reports/slider-standalone-*` includes the
original 01 traces, separate 02 control, shared batches 03 and 04,
audits, process logs and checksums.

### Reproduce rapid keys

Use built playground dependencies and fresh directories. Run these
commands once as shown and again with a different suffix and
`--after-consumption` on both collectors and the report. The
[report](../../../tools/cem-components/slider-rapid-keys-report.mjs)
checks the recorded order of events, including the actual recipient
and the pending flag on each opening.

```sh
base=dist/reports/slider-rapid
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-03" --rapid-keys
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-03" --rapid-keys --guard
node tools/cem-components/slider-rapid-keys-report.mjs "$base-plain-03" "$base-guarded-03"
```

Local `dist/reports/slider-rapid-*` evidence retains both batches,
process logs, reports and checksums. Batch 01 wrote each complete JSON
trace before returning from the collector, skipping its per-load console
summary. The report reads the JSON directly. Batch 02 also printed
summaries. The stricter batch 01 review uses the same original traces.

### Reproduce immediate ArrowUp reopening

Use fresh paths and the built runtime. Both runs include the standalone
ArrowUp baseline, the rapid sequence and its processed comparison.

```sh
base=dist/reports/slider-reopen
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --reopen-up
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --reopen-up --guard
node tools/cem-components/slider-rapid-keys-report.mjs "$base-plain-02" "$base-guarded-02" --reopen-up
```

Local records under `dist/reports/slider-reopen-*` retain batch 01, process
logs, the audit and checksums. The earlier rapid reports reproduced their
saved outputs and exit codes. The new audit rejected separate altered copies
with a late Light focus or a pending flag left set after the arrow request.

### Reproduce early Tab timing

Use fresh paths and separate Chromium launches. The
[timing report](../../../tools/cem-components/slider-startup-timing-report.mjs)
prints the per-load evidence and minimum, median and maximum values.
A completed report exits 1 for any skipped trigger. Incomplete traces
and inconsistent job identities fail assertions before a report is printed.

```sh
base=dist/reports/slider-tab
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-04" --startup-timing
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-04" --startup-timing --guard
node tools/cem-components/slider-startup-timing-report.mjs "$base-plain-04" "$base-guarded-04"
```

To review the original local traces separately, run each command in Bash.

```bash
node tools/cem-components/slider-startup-timing-report.mjs dist/reports/slider-standalone-{plain,guarded}-{03,04}
node tools/cem-components/slider-startup-timing-report.mjs dist/reports/slider-{rapid-{plain,guarded}-{01,02},reopen-{plain,guarded}-01}
```

Local `dist/reports/slider-tab-*` evidence retains the preliminary 01
and 02 traces (48 skips with recovery), final 03 traces with explicit
job associations, three audits, process logs and checksums. The
preliminary traces lack the complete job associations required by the
final report. Separate altered copies failed checks for untrusted Tab,
a broken preflight association, changed density and missing recovery.

### Reproduce the slider workload comparison

Use built playground dependencies and two fresh directories. Each
[collector](../../../tools/cem-components/slider-trigger-startup.mjs)
saves both gallery responses alongside its 32 raw traces. Pass the
plain directory first to the [report](../../../tools/cem-components/slider-startup-timing-report.mjs).

```sh
base=dist/reports/slider-workload
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --compare-sliders
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --compare-sliders --guard
node tools/cem-components/slider-startup-timing-report.mjs --compare-sliders "$base-plain-02" "$base-guarded-02"
```

A complete report exits 1 for zero-size index focus or any visit that
misses usable Theme focus. The report
distinguishes an absent or inert button from a direct visit with zero
size, incomplete readiness or usable focus. Separate altered copies
failed checks for unexpected page changes, reversed pair order, missing
slider work, untrusted reverse Tab and changed trigger height. Local
`dist/reports/slider-workload-*` evidence retains batch 01, the audit,
process logs and checksums.

### Reproduce the icon declaration comparison

Use fresh directories and built playground dependencies. The
[collector](../../../tools/cem-components/slider-trigger-startup.mjs)
runs the original nested declaration and the extra outer declaration
in adjacent contexts within each workload. Keep the two index waits
in separate batches. The [report](../../../tools/cem-components/slider-startup-timing-report.mjs)
expects the plain directory followed by the guarded directory.

```sh
base=dist/reports/slider-icon-order
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --compare-icon
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --compare-icon --guard
node tools/cem-components/slider-startup-timing-report.mjs --compare-icon "$base-plain-02" "$base-guarded-02"

base=dist/reports/slider-icon-attached
node tools/cem-components/slider-trigger-startup.mjs "$base-plain-02" --compare-icon --index-attached
node tools/cem-components/slider-trigger-startup.mjs "$base-guarded-02" --compare-icon --index-attached --guard
node tools/cem-components/slider-startup-timing-report.mjs --compare-icon --index-attached "$base-plain-02" "$base-guarded-02"
```

Run both sets even if the first report exits 1. A completed report
returns 1 for missed usable focus or icon diagnostics. An incomplete or
inconsistent recording fails before the summary. Separate altered
copies failed checks for a changed response, missing definition, wrong
owner, mixed waits, reversed order, untrusted index focus and changed
super-compact height. The local
`dist/reports/slider-icon-order-*` and `slider-icon-attached-*` directories
retain batch 01 gallery responses, raw traces, process logs, reports
and checksums.
