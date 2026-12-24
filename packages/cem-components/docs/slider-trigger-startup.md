# Slider gallery theme trigger during Chromium startup

**Keyboard access can fail before the first usable theme button appears.**
Tab can pass a missing button, focus can land on a 0×0 button, and a
trusted click can arrive before the popup exists. The [slider gallery](../playgrounds/cem-slider-gallery.html)
and shared runtime are unchanged. The trace used the original page inset
and the gallery's super-compact header.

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

**Next decision.** Test a fixture that exposes the trigger only when it
has a visible icon and an operable dropdown. Keep focus wherever the user
moved it. Do not replay keys. A user who already passed the trigger may
still need reverse navigation. Track that separately before deciding on
any change to startup or page layout.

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

Local evidence uses `slider-trigger-01`, `slider-trigger-dropdown-01`,
their process logs and `slider-trigger-audit-01/results.json`. The earlier
exploratory trace is separate. Chromium 148.0.7778.96 loaded repository
sources via local Playwright routes. The working copy already included
the text-scale meta tag. No gallery markup or native event was rewritten.
