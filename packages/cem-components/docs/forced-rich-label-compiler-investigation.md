# Narrow forced-color compiler exception: investigation

Reviewed 2026-12-13. **Historical investigation; bounded policy approved.** See the
[subsequent native implementation](forced-rich-label-implementation.md) for current
production status. During this investigation, production compiler,
component declarations, dense originals and tooltip behavior remained unchanged.
The owner authorized investigation after approving the Native pair and canonical
active rich-label colors, then approved the exact bounded exception below.
Compiler/component implementation was the next task at that checkpoint; the
investigation itself does not establish production support.

## Approved boundary

Allow one narrowly defined reset bundle in declaration/shared CSS, only beneath
a locally proven `@media (forced-colors: active)` guard:

```css
color: inherit !important;
background-color: transparent !important;
background-image: none !important;
```

Require all three declarations together in the same rule and those exact typed
values, with no additional important declarations in that rule. Ordinary
declarations remain subject to the existing policy. The component's enabled active row supplies the approved theme-owned
foreground/background pair and the narrow adjustment exception. Descendants
inherit that foreground and reveal that background while keeping their semantic
markup, font weight/style, sizing and native nodes. No new token family is needed.

This is an approved exception for a reusable managed-CSS rule, not a `cem-select` name check.
The compiler can constrain the bundle and guard; it cannot prove that every
consumer's inherited colors form an accessible pair. Component style review and
browser tests must still verify the paired ancestor, state exclusion and scope.

| Boundary | Approved initial behavior |
| --- | --- |
| Declaration/private and shared scopes | Permit only the exact bundle beneath a local exact forced-active guard |
| Instance CSS and context-free fragment APIs | Keep existing importance suppression |
| Other properties/values, custom properties, `background` shorthand, keyframes | Keep existing suppression; no geometry, content or broad reset privilege |
| Media `none`, negation, OR/comma lists, width-only or imported wrapper alone | Do not establish permission |
| More complex equivalent media conditions | Initially unsupported for this permission; author a separate exact forced-active wrapper |
| Nested rules/groups inside the exact guard | Carry permission only down that guarded subtree; never into siblings |
| Resource imports | Each imported sheet needs its own local exact guard; do not infer permission from an import condition |
| Specificity, IDs, scope limits, recovery and resource diagnostics | Preserve all current checks |
| Explicit inline `!important`, user-origin important rules | Preserve native cascade precedence; do not rewrite consumer markup |

An outer exact forced-active guard can contain additional conditions: those
conditions further restrict its subtree. An OR/comma condition **by itself** is
not proof of forced-color mode. Initial admission should recognize the exact
typed guard (including imported identifier decoding and insignificant comments),
not solve arbitrary media-query equivalence or scan strings for a keyword.

## Why a compiler change is needed

`packages/cem_ml/src/css_emission/declarations.rs` reads the retained declaration's
typed importance flag and suppresses it before value emission. That helper has
no managed-scope or media-condition context. Removing this check or admitting all
color properties would loosen unrelated library and instance CSS.

`subtree.rs::compose` owns rule/group traversal and receives `CssRuleMode`.
`grouping.rs` validates retained conditional groups; the importer retains a
`group-media` → `media-query` tree with typed component tokens and syntax status.
This is enough to implement a deliberately limited exact-guard recognizer without
reparsing raw CSS or trusting raw prelude attributes.

Implementation must propagate a private permission from that traversal to ordered rule
declaration emission. Keep the public context-free helpers denied by default.
Check the complete reset bundle before emitting any of its important declarations;
retain source ranges and emit the ordinary `!important` annotation only for the
admitted bundle. Apply the same retained-tree path to standalone sheets and import
closures. `closure.rs` already distinguishes instance from declaration/shared
scopes and begins each imported rule subtree separately.

Audit the compiled-stylesheet cache revision when adopting changed emission
semantics: `ownership.rs::css_stylesheet_cache_key` currently hashes owner, source
fingerprints and import edges under its existing version. Do not let an old
compiled result satisfy a new policy version.

## Browser candidate and limitations

The isolated [candidate](../../../tools/cem-components/fixtures/forced-rich-label-candidate.css)
uses the actual native scope boundary, the existing selector ceiling and the
approved Native pair. The probe installs it explicitly as a **diagnostic** style;
the production compiler still rejects the bundle. It is not a gallery workaround
or evidence that compiled production output is repaired.

The candidate fixes ordinary inline red/yellow paint and a decorative gradient on
active rich labels. Bold/italic formatting, option dimensions/state, inactive and
disabled paint, native input identity and selection remain unchanged. The same
probe records explicit inline-important red/yellow winning over the bundle. That
case remains outside the proposed guarantee and must not be reported as fixed.

This boundary follows the [CSS cascade](https://www.w3.org/TR/css-cascade-5/#cascade-sort):
inline styles beat stylesheet rules of equal importance, and user-origin important
rules beat author-origin important rules. The [color-adjust specification](https://www.w3.org/TR/css-color-adjust-1/#forced-color-adjust-prop)
explains the inherited adjustment exception and text-backplate behavior. The
approved boundary preserves those native rules; it does not promise to defeat every
possible authored text-paint effect, pseudo-element, SVG fill or explicit override.
Additional rich-content forms need bounded cases before expanding the allowlist.

## Evidence and next implementation checks

Evidence: `dist/reports/forced-label-exception-01/`.

- Native characterization adds 12 scope/condition combinations plus a nested
  declaration-run case with escaped/commented importance. It confirms current
  suppression and source diagnostics. The focused emission/grouping/subtree/
  keyframe suites pass 55 tests. These are characterization results, not tests of
  an implemented exception.
- The browser matrix covers Chromium/Firefox × requested light/dark × ordinary/
  forced mode, with both normal and super-compact selects in every profile.
  Final results are under `final-*/` (both density choices are also activated and
  checked through native FormData); screenshots and computed paint are both
  required evidence. Firefox retains a light forced Canvas under the requested
  dark profile; real OS palette acceptance remains separate.
- The first pilot's exact accessible-name lookup timed out. Its raw output is
  retained; the corrected locator uses the visible text within the named select.
- The first eight runs passed incomplete assertions: visual review found that
  head-inserted candidate CSS preceded CEM's body-owned styles, leaving the old
  active background in force. Those results remain separate. The corrected probe
  installs the candidate after the existing styles and explicitly verifies both
  Native endpoints before checking labels. No production style-order repair is
  claimed.

Next, start with native tests that fail under today's
compiler: the exact bundle admitted under the exact guard in declaration/shared
scopes, and all denied branches in the table. Include nested declaration runs,
escaped identifiers, partial bundles, extra important properties, imported local
guards, instance denial, malformed/recovered trees, source diagnostics and cache
identity. Then rebuild WASM, inspect emitted scoped CSS, apply the canonical select
rules and rerun the bounded rich-label matrix against compiled output. Keep the
raw inheritance/backplate failures and explicit-important case separate.

All 846 prior chooser artifacts and all 543 historical manifest inputs retain
their hashes. Dense originals, production component/compiler sources and
tooltips are unchanged.

After that repair, resume the chooser's readonly/disabled time states, invalid
drafts, custom options and form constraints. Do not rerun completed family matrices
without a relevant change or failure.
