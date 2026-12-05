# cem-icon

`cem-icon` displays a passive icon and optional adjacent default-slot content.
Use `cem-icon-button` for a command or link. It embeds `cem-icon`, relays its
public attributes and content, and owns interaction states. See the
[embedding and compatibility notes](icon-button-contract.md#embedded-icon-and-attribute-compatibility).

## Sources and attributes

- `image` selects the glyph and defaults to `circle` when absent.
- An explicitly empty `image` hides the glyph.
- Values shorter than three Unicode code points render as Unicode text/emoji.
  Otherwise, a slash selects an image URL, `fa-` selects Font Awesome classes,
  and remaining values select a Material Icons ligature.
- Load the relevant font stylesheet in the consuming document. The component
  does not fetch a font provider stylesheet itself.
- `size` accepts `normal` (default), `small`, and `large`. D2c owns
  `--cem-icon-size: 2rem`, `--cem-icon-size-small: 1rem`, and
  `--cem-icon-size-large: 3rem`; inherited overrides remain effective.
- `direction` accepts `row` (default) and `column`. The latter stacks the icon
  and projected content without a gap. Other values use the row layout.
- `align` accepts `start`, `center` (default), and `end`. It positions the
  icon/content group within the host's available inline space. In column layout
  it also aligns the glyph and label with each other along that same axis.
  Start and end follow the text direction, including RTL. Absent, empty and
  unsupported values use center. Set the host's inline size when alignment
  needs extra space; the component keeps its natural width by default.
- `class` is retained on the host. `hidden` uses native presence semantics.

## Visible label and payload

Following the [shared label principle](conventions.md#shared-label-principle),
`label` supplies visible default-slot fallback text and defaults to empty.
Projected payload replaces the fallback, preserving rich markup and links.
Live label updates change the fallback without replacing projected payload.
Both remain outside the glyph wrapper. Row content wraps when its glyph and
text cannot fit together, including enlarged text; wrapped rows follow `align`.
Column content retains its vertical layout. Wrapping does not change the glyph's
size or the containing control's density floors.

**Compatibility change:** the `name` glyph alias has been removed; use `image`
for glyph selection and `label` for visible text. Consumers using `label` solely to name a glyph must
use `aria-label` instead. `label="Favorite"` now displays Favorite beside the glyph;
`aria-label="Favorite"` names a glyph without adding visible text.

## Accessibility and styling

A nonempty `aria-label` gives the glyph wrapper one `role="img"` and an accessible
name. Otherwise it is decorative (`aria-hidden="true"`). Internal glyphs and
images are hidden from assistive technology; image `alt` is empty to avoid a
second name. Projected content is outside that wrapper and remains accessible.
An empty source removes the image role even when `aria-label` is supplied; visible label text remains.

The icon inherits color. It has no focus, activation, disabled, pending, or
selection behavior. The containing control owns those states. Stable parts:
`content` for the layout, `icon` for the sized accessible/decorative wrapper,
and `glyph` for the image or font content. Image aspect ratio is preserved.

## Examples and verification

- [Property playground](../playgrounds/cem-icon.html)
- [Full examples and variation matrix](../playgrounds/cem-icon-gallery.html)
- [Colocated stories](../src/components/cem-icon/cem-icon.stories.ts)

This declaration replaces the frozen icon registry entry. Resolve the XHTML
document through the folder import map, then append the template fragment.

```cem
{cem-module-url @slice=iconUrl @src="@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml"}
{cem:if @test="datadom.slices.iconUrl" |
  {cem-element @tag=cem-icon @src="{$datadom.slices.iconUrl}#cem-icon"}
}
```

The release bundle also exposes `components.xhtml#cem-icon`.

## Legacy use-case audit

The gallery covers all seven example groups from
[custom-element-dist 0.0.39](https://unpkg.com/@epa-wg/custom-element-dist@0.0.39/src/material/components/icon.html).
Each group remains an inspectable, live example:

| Legacy group | Canonical gallery coverage |
| --- | --- |
| Direction attribute | [Default row, explicit row, column](../playgrounds/cem-icon-gallery.html#legacy-direction), with Unicode, Material, and Font Awesome sources and adjacent text. |
| Size attribute | [Small, normal, large](../playgrounds/cem-icon-gallery.html#legacy-size), using the same heart glyph for direct comparison. |
| Unicode or Emoji | [All 14 legacy glyphs](../playgrounds/cem-icon-gallery.html#legacy-unicode), with and without visible text, plus Unicode/emoji search links. |
| Google Material icon font | [All 14 legacy ligatures](../playgrounds/cem-icon-gallery.html#legacy-material) and the Material icon search link. |
| Fontawesome | [All 15 legacy examples](../playgrounds/cem-icon-gallery.html#legacy-fontawesome), including brand, regular, and solid fonts, plus the search link. |
| Image from importmap module | [Module-resolved logo and external SVG](../playgrounds/cem-icon-gallery.html#legacy-module-image). The current `cem-module-url` resolves the packaged copy of the legacy logo; the external Bulbasaur URL is retained. |
| Color | [Danger, calm, trust](../playgrounds/cem-icon-gallery.html#legacy-color), inherited by font glyphs and adjacent text. |

The logo lives at `playgrounds/assets/wc-square.svg`, copied from the legacy
repository asset, and has a matching package export. Source and package import
maps resolve that export to their respective asset locations. Font stylesheets
and external example images are still served by their original providers.
