# Native browser resize and zoom evaluation

Date: 2026-12-05. MW-10 follow-up to the
[text/reflow and loaded-font evaluation](text-reflow-evaluation.md).

This evaluation uses headed Chromium and Firefox with their native zoom keyboard
shortcuts. It covers the bundle, action gallery, icon-button gallery, menu-item
gallery and an opened nested-menu state. No product styles, density tokens,
component declarations or fallback policies change.

## Reproduction

Requires the existing built runtime/theme/playground artifacts, Playwright's
headed Chromium and Firefox, Python 3, Xvfb, xauth, libX11 and libXtst on Linux.
Run each browser mode separately:

```sh
node tools/cem-components/native-zoom-probes.mjs dist/reports/native-chromium chromium-page
node tools/cem-components/native-zoom-probes.mjs dist/reports/native-firefox firefox-page
node tools/cem-components/native-zoom-probes.mjs dist/reports/native-text firefox-text
```

An optional fourth argument is a comma-separated subset of the same five fixture
names used by the text-reflow probe. `--representative` selects Light only, across
all three densities, and saves enlarged super-compact viewport screenshots.
`--calibration-only` runs the native-mechanism calibration without application
fixtures. Reports checkpoint after each fixture; partial output is not a complete run.
Startup failures save the page HTML and page-error details. Representative PNGs
capture the actual native window through X11, including browser zoom chrome,
without relying on page-screenshot clipping coordinates at non-default zoom.

Each process launches an authenticated private Xvfb display and a fresh browser
profile. Its Python helper targets only the uniquely named probe window on that
display. XTest sends Control+= and Control+0 to browser chrome; XResizeWindow
changes the actual native window. The X server uses authenticated TCP to avoid
requiring changes to the host's shared X11 socket directory. The probe does not
send input to the user's desktop. This is automated native input, not physical
keyboard/touch acceptance.

The browser context uses `viewport: null`. No CSS font-size override, CSS zoom,
DevTools page-scale emulation, device-scale-factor override or Playwright viewport
resize drives the measurements. Theme/system-scheme emulation remains separate.
Firefox's fresh-profile `browser.zoom.full` preference selects its native
text-only mode for that run. User-facing mechanisms are documented by
[Firefox](https://support.mozilla.org/en-US/kb/font-size-and-zoom-increase-size-of-web-pages)
and [Chrome](https://support.google.com/chrome/answer/96810).

## Native mechanism calibration

Before loading the application, each mode runs a simple 16px text / 100px box
calibration through 100% → 200% → reset. The native window stays 1280px wide.
Full-page zoom must double device-pixel ratio and reduce the CSS viewport to
640px while computed text size and the fixed box remain unchanged in CSS pixels.
Firefox text-only zoom must double computed font size and measured text width,
while viewport width, device-pixel ratio and the fixed 100px box remain unchanged.
Reset must restore the original values. Visual viewport scale remains one.
These measurements validate which mechanism actually ran.

The application matrix repeats the native factor checks, records native window
bounds, and verifies reset. At 400% page zoom, a 1280px native window gives a 320
CSS-pixel inner viewport. Scrollbars consume some available content width; both
`innerWidth` and the root client width are recorded. The geometric helper uses
the latter when checking document overflow.

## Matrix

All six themes are sampled, with Native under both light/dark system preferences,
and normal, compact and super-compact density. Explicit theme comparison rows
retain their own theme. These native desktop runs use the actual fine-pointer
media state; they do not claim coarse-pointer or hybrid-device coverage.

| Mode | Native zoom factors | Additional native resize |
| --- | --- | --- |
| Chromium full page | 100%, 125%, 150%, 200%, 400% | 1280px → 640px → 1280px at 100% |
| Firefox full page | 100%, 120%, 150%, 200%, 400% | 1280px → 640px → 1280px at 100% |
| Firefox text only | 100%, 120%, 150%, 200% | Viewport stays 1280px |

The intermediate levels follow each browser's native presets. Gallery font
providers are allowed, and the icon-button fixture requires successful loading
of Material Icons and Font Awesome before measurements. Reduced motion is used.
Every condition requires visible controls and fine-pointer media; super-compact
must retain its canonical zero coupling floor. Every super-compact configuration
also compares native control dimensions before zoom and after reset, allowing
0.1px rounding tolerance. Enlarged content remains free to grow and wrap.

## Results and limits

The completed sample contains **1,680 native conditions**: 630 Chromium page-zoom/
window-resize conditions, 630 Firefox page-zoom/window-resize conditions and 420
Firefox text-only conditions. Browser versions are Chromium 148.0.7778.96 and
Firefox 150.0.2. Every matrix coordinate is unique and all planned coordinates
are present.

There is **zero document overflow and zero documentation-clipping candidates**.
The only non-source text candidates are the expected comparison-table content
inside its horizontal scroller (12 entries in each of 42 action-gallery 400%
conditions) and top-layer menu text (three entries in each of 336 opened-menu
conditions). No other example-text clipping candidates occur. Bundle, icon-button
and closed-menu samples have no non-source clipping candidates in this matrix.

All **560 super-compact conditions** retain the zero coupling floor. All **105
super-compact configurations** restore their baseline control widths/heights after
native zoom reset. This checks recovery; it does not require enlarged text to
retain its original content-sized height. No density or component repair was
needed. Native-window screenshots show Chromium's 400% zoom indicator and
Firefox's 200% text zoom alongside the rendered page.

One initial Chromium run timed out waiting for the icon gallery's first control.
Its two fully completed fixture checkpoints (252 conditions) were retained;
the remaining three fixtures completed independently (378 conditions), and the
timeout did not recur. The aggregate explicitly combines those nonoverlapping
fixture sets rather than treating the interrupted run as complete. Startup
failure capture now saves HTML/page errors for diagnosis if it recurs. This
verification does not identify or claim to repair a startup defect.

Evidence under `dist/reports/`:

- `native-zoom-chromium-page-2026-12-05/observations.partial.json`: completed
  bundle/action fixture checkpoints only.
- `native-zoom-chromium-remaining-2026-12-05/observations.json`: completed icon and
  closed/open menu fixtures.
- `native-zoom-firefox-page-2026-12-05/` and
  `native-zoom-firefox-text-2026-12-05/`: completed full fixture sets.
- `native-zoom-summary-2026-12-05.json`: counts and source report paths.
- `native-zoom-visual-chromium-2026-12-05/` and
  `native-zoom-visual-text-2026-12-05/`: native-window captures and 30 additional
  representative conditions (not counted in the main matrix).
- `native-zoom-final-calibration-*-2026-12-05/` and
  `native-zoom-runner-status-2026-12-05.json`: final calibration and clean process
  exit checks for all three modes.

 Text outside hidden/clip ancestors
and off-viewport element/text boxes are review candidates. Source-code scrollers,
the action comparison matrix and top-layer menus require contextual review;
these raw counts are not automatically content loss. The existing scanner limits
from the text/reflow evaluation continue to apply.

Next acceptance work includes stressed activation/editing and focus behavior,
the remaining component playgrounds, supported-host WebKit, physical input and
assistive technology. This bounded matrix does not establish every icon's visual
appearance, pixel contrast, operating-system text scaling or spoken output.

The [enlarged-text keyboard/editing follow-up](enlarged-interaction-evaluation.md)
adds real keyboard operation checks to this calibrated runner. Its functional
results and subsequent shared popup repair are separate from the geometry results above.
