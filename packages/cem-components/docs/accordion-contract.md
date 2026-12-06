# Accordion contract

[cem-accordion](../src/components/cem-accordion/cem-accordion.xhtml) is a declarative
vertical container for independent [cem-expansion](./expansion-contract.md) owners.
It adds no JavaScript group state or single-open behavior. Its named `role=group`
uses `label` (Sections by default), overridden by `aria-label`; its default slot
contains direct `cem-expansion layout="panel" indicator="start"` elements.

`fit="content"` uses natural height. `fit="fill"` requires a definite parent
height: closed sections retain their header size, open sections share remaining
space and each panel scrolls independently. Each expanded body reserves at least
one inherited line plus canonical control padding and focus clearance, or the
canonical coupling target floor if larger. Open sections retain their intrinsic
header height plus that body allowance. When these minima exceed the available
height, the outer group scrolls; bodies keep their own scrollports. This prevents
expanded content from collapsing to a zero-height or unusably short area at zoom.
The outer scrollport derives block scroll clearance from the theme focus stroke
and indicator offset so native focus scrolling reveals nested editors fully.
With all sections closed, headers
stay at the top; a pane shorter than its headers scrolls the outer group so each
header remains reachable. DOM owners and panel contents survive disclosure.

Each expansion owns its own `expanded`, `disabled`, summary, panel and focus.
The summary is icon plus text phrasing content; `header-actions` contains sibling
context controls. Counts should precede actions. Native header Enter/Space toggles
only its section. Closing a section never selects a tree item or changes editor
ownership; a hidden focused descendant returns to its header.

The container consumes shared palette, typography and stroke tokens. Density and
control target geometry come from the canonical theme. Explicit super-compact
density uses zero coupling and generic control height minima and zero control
padding on every input device, so headers follow their content. Normal geometry
and the precise-input-only compact profile retain their larger-target policy.
Explicit control sizes and inherited overrides remain authoritative. Forced colors
use Canvas/CanvasText.
The accordion passes its body allowance to direct expanded children through the
private `--_cem-expansion-body-min` bridge. Expansion consumes it as the panel
row minimum; each expansion resets inherited bridge state so nested disclosures
do not acquire an unrelated ancestor's allowance. No public token defaults or
application CSS reach into child internals. Super-compact retains zero control
floors/padding while the body allowance still follows content and focus geometry.

The [property playground](../playgrounds/cem-accordion.html),
[five-mode gallery](../playgrounds/cem-accordion-gallery.html) and
[colocated stories](../src/components/cem-accordion/cem-accordion.stories.ts) cover
independent opening, retained edits, action isolation, leading chevrons, bounded
panels, all-closed/short-pane behavior, enlarged retained-editor access, accessible
naming and collapse focus. Native zoom results are recorded in the
[disclosure evaluation](enlarged-disclosure-evaluation.md).
