# Enlarged-text batch: text, icon and avatar

Date: 2026-12-05. Follow-up to the
[stack/grid/divider batch](enlarged-layout-evaluation.md).

## Scope

The native enlarged-text runner accepts the six property/gallery pages for
`cem-text`, `cem-icon` and `cem-avatar`. Probes locate examples through existing
public parts, accessible names and demo slots; no test-only example attributes
are added.

- Text: edit the fallback, exercise caption, semantic kind and RTL controls,
  restore the authored state, and inspect gallery variants and projected text.
  Visual heading typography must not manufacture heading semantics.
- Icon: edit the visible label, exercise size, direction and empty-image controls,
  restore the authored state, and inspect gallery glyph naming and label bounds.
  Material Icons and Font Awesome must load successfully; Material ligatures
  must shape correctly. The projected Details link retains native keyboard
  activation. Only the named glyph receives the image role; decorative glyphs
  remain hidden from accessibility APIs.
- Avatar: edit the image name, exercise projected content and RTL controls,
  restore the authored state, and verify image roles and names for visible
  gallery examples.

The formatting components add no focus stops. The icon gallery deliberately
projects a native link, which is tested independently. Text-range checks cover
label containment; font glyphs are inspected separately to avoid treating icon
ligature source text as ordinary prose. Whole-page measurements retain their
existing text-clipping diagnostics.

## Finding and repair

The initial Chromium and Firefox page-zoom pilots found an icon-gallery overflow
at 200% zoom: an 881px document in a 632px Chromium / 640px Firefox viewport.
The image-example section is a flex item in the shared wrapping `main` row; its
automatic minimum width retained the intrinsic width of its source examples.

The gallery now applies `min-inline-size: 0` to `main > section`. This lets the
group shrink while the source viewers keep their own scrolling. The canonical
icon, typography, spacing and density tokens are unchanged. No clipping mask
was added. A repaired Chromium pilot passed all 18 conditions for the icon
gallery and both avatar pages, including 400% zoom.

## Verification

All **630 native conditions** pass on Chromium 148.0.7778.96 and Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All 3,255 focus checks, 13,020 content/name observations and 210 font-shaping
checks pass. Counts include individual gallery examples and repeated property
states, not extra matrix conditions. The recorded edited text and visible icon
labels include the new value and return to their original content. Icon-gallery
records confirm loaded Material Icons and Font Awesome regular, solid and brand
faces in both browsers.

Document reflow, native zoom calibration, reset geometry and page-error checks
pass. All 210 super-compact conditions retain zero target floors; 126
super-compact configurations restore baseline geometry after reset. No example
or documentation text-clipping candidates were detected.

There are 30 HTML pages remaining in the broader stressed-interaction inventory.
Next: surface, media-preview and data-view property/gallery pages (six).

Eight forced-color configurations pass at 320px: Chromium/Firefox × light/dark
system scheme × normal/super-compact density. The image-example section shrinks
within the viewport, the page fits, and super-compact floors remain zero.

All 28 focused text, icon, avatar and tooltip stories and the declarative
architecture gate pass. Supplemental tooltips and super-compact sizing are
unchanged.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-identity-firefox-page-2026-12-05 firefox-page \
  cem-text,cem-text-gallery,cem-icon,cem-icon-gallery,cem-avatar,cem-avatar-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`; `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.
Authored theme-matrix sections retain their explicit themes; unthemed examples
inherit each runner-selected theme.

Coverage applies to the existing examples. The runner allows the font providers
but blocks unrelated external requests, so this does not establish external
HTTPS image delivery. WebKit, physical keyboard/touch and assistive-technology
acceptance remain open under MW-10/MW-11.
