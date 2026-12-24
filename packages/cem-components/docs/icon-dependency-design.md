# Declaration dependencies for icons and buttons

**Design proposal only.** Let an accepted declaration request a dependency
once for its lifetime. Multiple requests can share a compatible definition.
An explicit page declaration still occupies its own registration slot. No
new syntax, loader behavior or component migration is approved by this note.

The [consumer inventory](icon-dependency-review.md) found that two sibling
buttons share a fetch yet still issue two registrations. Only three of 120
shared-header pages declare the icon themselves. The
[shared loader repair](registry-loader-adoption.md) provides the registry
checks and style handoff needed here. It deliberately preserves duplicate
rejection.

## Authoring and scope

I recommend one static `requires` attribute on the selected CEM-ML template.
The proposed button template header would read as follows.

```xml
<template id="cem-icon-button" type="text/cem-ml"
          requires="../cem-icon/cem-icon.xhtml#cem-icon">
```

Use the fragment as the required produced tag. For the first experiment
allow exactly one literal relative XHTML path with a nonempty fragment
when the attribute is present. The icon is a leaf and omits the attribute.
Validate the tag, the unique selected template ID and the enclosing
declaration tag together. Reject empty, repeated, dynamic, local-only or
ambiguous references. No instance input, consumer attribute override,
capability inference or scanning of rendered markup supplies dependencies.
Read the selected source template before cloning, including for a custom
declaration tag. Ignore unrelated bundle fragments.

| Requesting declaration | Required tag | Reference relative to the requester's source |
| --- | --- | --- |
| [Icon button](../src/components/cem-icon-button/cem-icon-button.xhtml) | `cem-icon` | `../cem-icon/cem-icon.xhtml#cem-icon` |
| [Theme switch](../src/components/cem-theme-switch/cem-theme-switch.xhtml) | `cem-icon-button` | `../cem-icon-button/cem-icon-button.xhtml#cem-icon-button` |
| [Navigation](../src/components/cem-nav/cem-nav.xhtml) | `cem-icon-button` | `../cem-icon-button/cem-icon-button.xhtml#cem-icon-button` |
| [Gallery page](../playgrounds/cem-gallery-page.xhtml) | `cem-icon-button` | `../src/components/cem-icon-button/cem-icon-button.xhtml#cem-icon-button` |
| [Gallery navigation](../playgrounds/cem-gallery-nav.xhtml) | `cem-icon-button` | `../src/components/cem-icon-button/cem-icon-button.xhtml#cem-icon-button` |

A future migration would replace only these five nested declaration
instructions. Keep rendered icons, buttons, links, projected content and
ordinary page declarations. Theme's menu and dropdown, the headers' Theme
switch and other dependencies remain outside the pilot. The shared loader
must work for arbitrary valid tags under the same constraints. No tag
allowlist or component-local script is required.

## Ownership and duplicate rejection

Within one installed runtime module graph, coordinate by document, exact
logical scope object, captured DOM registry chain and produced tag. Use a
weakly held scope record. The scope processing the definition must outlive
every borrower. The first button host, the first response and renderer
instance identity must have no say in that choice.

- Start with the page's default root or an explicitly supplied root. Two
  runtimes using that root and compatible processing and resolution policies
  share one acquisition. Each accepted requesting declaration holds one
  release handle per edge. Ten button hosts still mean one button-to-icon
  handle. Two declarations borrowing the button hold two handles to it.
  The effective button holds its icon while any eligible owner needs it.
- A child can borrow an eligible, already provisioned ancestor definition
  under the existing inheritance and limit checks. A child request cannot
  silently create a parent binding. If sharing across lifetimes is required,
  provision the durable root first, including its pending reservation.
  Refuse a request that would depend on a shorter-lived child or unrelated
  root. Never promote, reparent or revive an existing processing scope.
  Keep normal explicit alias rules unchanged.
- A named registry requires its own eligible direct owner, full live
  ancestry and matching receipt. Preserve descendant visibility without
  granting redeclaration rights. Never create a page provider on behalf
  of a named request. Keep automatic creation outside page roots out of the
  first experiment. Require separate positive coverage before migrating
  any standalone path that needs it.

Track **explicit registration** separately from **dependency use** in the
[registration decision](../../../docs/cem-element-design.md). A dependency
use cannot claim or vacate the explicit slot. It also cannot turn a live
duplicate into a remount. Keep the existing core as the only authority
for authored collision decisions. Model a dependency-only definition as a
compatible browser definition with no authored same-scope claim. Its
internal record still supplies lookup and style ownership. Do not expose
an author-settable bypass or insert a live synthetic `cem-element`.

| Sequence with compatible sources | Required outcome |
| --- | --- |
| Explicit icon, then button | Borrow the icon and leave the explicit owner in place. |
| Button, then first explicit icon | Admit the first explicit owner against the acquired definition. Preserve the constructor and style nodes. |
| Theme, navigation and header together | Share one button and its icon. Repeat with an explicit button before, during and after acquisition. |
| Two ordinary explicit declarations | Preserve `cem-element.registry_same_scope_duplicate` for the second live or reserved claim, even with active borrowers. |
| Last explicit owner disconnects while a borrower remains | Retain the definition and styles. Allow an identical explicit remount under the usual mounted-owner rule. |
| Previous accepted owner reconnects after replacement | Revalidate its own captured authority and join once. Preserve the normal reconnect exception. |

An incompatible explicit declaration, foreign constructor, disposed scope,
changed boundary or unverified owner must still fail before gaining
ownership. An explicit declaration without dependency metadata keeps its
ordinary registration semantics. It can satisfy a request only with complete
provider evidence.

## Source identity and read authority

1. Use the existing [source loader](../../cem-elements/src/lib/cem-elements.ts)
   and authorized module context for the requesting declaration. Resolve its
   selected template base from the loaded document URL and ancestor
   `xml:base` values in outer-to-inner order. Resolve each edge afresh from
   that effective base. Never retry a denied or missing dependency against
   the page, an unrelated ancestor or a guessed bundle fragment.
2. For `dist/components.xhtml#cem-icon-button`, the
   [section base](../build/README.md) resolves to
   `src/components/cem-icon-button/cem-icon-button.xhtml`. The request
   therefore selects `src/components/cem-icon/cem-icon.xhtml#cem-icon`.
   A button loaded through Theme must use the button's own base on this
   second hop. Keep the selected document URL, fragment, effective base
   and resolver provenance separately for diagnostics and authorization.
3. Bind the normalized outgoing edge to the requester's registration
   identity before alias admission. Check the provider's normal identity
   (including version, source, behavior, payload, shared style scope and
   processing policy), effective source base, selected tag and outgoing
   edge at every hop. Absence of an edge differs from a declared edge.
   Compare the incoming candidate before substituting the retained source.
   The same bytes under a mirror that changes the relative target must
   fail in both orders. An existing browser tag or visible host proves
   neither compatibility nor permission.
4. Permit individual and bundle sources to share when both independently
   authorized selections prove the same effective resource, content,
   contract and dependency graph. Different transport URLs can legitimately
   carry the same selection. Keep grants, credentials, limits, resolver
   context and revisions local to each request. Share in-flight reads only
   where those authorities and the exact resolved request match. Never
   transfer a receipt or reuse a read to bypass authorization. A missing
   proof is a refusal. A single accepted definition need not imply one
   network request across different delivery paths.

## Ordering, release and failure

**Proposed fixture policy.** Treat the edge as a prerequisite. Preflight
the requester for collisions first. Reserve its claim, resolve and validate
the graph, then define dependencies leaf first and publish the requester
last. Include dependency work in `whenDeclarationSettled`. Keep host render
settlement separate. This can start a read before the first host exists
and delay a native control if its dependency is slow. Measure both effects
before any migration. A missing icon currently need not block the button,
so failure behavior needs explicit approval before production use.

- Serialize the final check and publication per document and tag. Pending
  reads may overlap. Recheck the actual logical and browser winners, live
  authority, source, registry chain, limits and generation after each await
  and before committing. Concurrent explicit and dependency requests must
  converge in either completion order. Keep a single explicit reservation
  through the race. Reject cycles before waiting on another pending edge,
  including opposite concurrent roots. Bound the trial to two edges per
  path and retain stricter applicable resource limits.
- Make lookup and ownership available to synchronous native upgrades during
  definition. Roll back provisional bindings, styles and handles on failure.
  A successfully defined child cannot be undefined if its parent fails.
  Release only the failed branch's interest and keep normal retained
  constructor rules. A failed dependency settles the requester with a
  diagnostic and no newly published requester. Distinguish invalid metadata,
  source mismatch, cycle, read failure and stale authority. Include the
  requesting tag, required tag and failing stage. Preserve original loader
  and collision diagnostics.
- Resolve conflicts by reservation order at the scope, independent of
  fetch speed. A committed definition always takes precedence. A waiting
  incompatible claim must fail against a successful reservation. If the
  first claim fails, revalidate remaining requests independently. Never
  substitute one request's returned bytes for another's failed read.
- Hold a provisional interest through registration. A detached registration
  retains its ordinary reservation without making styles live. Once mounted,
  release on disconnection, loss of eligibility or scope disposal. On
  reconnect validate afresh and reacquire once. Invalidate stale callbacks
  by generation. Drop a failed pending operation so explicit retry can start
  fresh. One cancelled borrower cannot cancel a shared read still in use.
  No implicit retry of previously refused hosts.
- Give [stylesheet ownership](../../cem-elements/src/lib/declaration-style-ownership.ts)
  a separate dependency placement record. Prefer a live explicit provider,
  otherwise anchor the same managed nodes at an eligible requesting
  declaration, following the chain to a connected owner. Keep source and
  SSR authority on the provider. Preserve cascade order and exclude these
  nodes from the requester's own style inventory. Hand off on removal,
  detach after the final live interest and release transitive handles once.
  Keep existing page-gap, named-visibility and disposal rules.

For example, with only Theme and navigation connected, there are two
requests for the button and one for the icon. Adding an explicit button
changes its style placement without acquiring the icon twice. Removing
Theme and navigation leaves that button and the icon active. Removing
the button releases the icon unless it also has an independent owner.

## Compatibility gates

The first experiment belongs in an isolated source fixture. Older loaders
may ignore the proposed attribute. Keep all shipped nested declarations
until a compatible runtime and package version can be required together.

- Exercise raw XHTML through the [shared story loader](../../cem-elements/.storybook/preview.ts)
  with a real source base, including stories that preload both tags and
  [Studio's custom declaration tag](../../cem-studio/src/shell.js). A raw
  string alone cannot prove its source directory.
- The [native artifact reader](../../cem_ql/src/declaration_artifact.rs)
  restricts template attributes. The [compiled closure](../../cem_ql/src/declaration_closure.rs)
  discovers rendered custom tags and rejects runtime declaration construction.
  Before migration, require a versioned, pinned representation of the same
  edges and bases, consistency with the compiled graph and no fallback
  source reads. Do not infer a grant from a rendered tag.
- Keep SSR, checkpoint and application admission on existing contracts.
  Require explicit graph verification and independent per-source authority
  before supporting this metadata there. Unknown or unverified metadata
  must fail closed. Preserve zero verification writes on refusal and the
  [existing hydration regressions](registry-loader-adoption.md#permanent-regressions).

## Next experiment

The [fixture-only comparison](icon-acquisition-review.md) completed the
first step below. The [source comparison](icon-source-review.md) covered
the source and authority cases in step two. The [pending dependency
comparison](icon-lifecycle-review.md) covered cancellation, stale completion,
cycles and native definition rollback. The [handoff comparison](icon-handoff-review.md)
covered disposal, registry changes, style handoff, last release and remount
for page-root declarations. The [standalone keyboard comparison](icon-loading-review.md)
reached the decision in step three. The prerequisite fixture skipped
usable projected commands. The [independent rendering follow-up](icon-independent-review.md)
tested commands with visible text. The [Unicode fixture](icon-unicode-review.md)
tested icon-only controls with explicit literal images. The [first Tab
comparison](icon-startup-review.md) used the browser definition of the
button as a common milestone. Keep the settled Firefox bundle route
separate. URL and font fallback remain open. Pause adoption pending a
loading-policy decision.

1. Compare standalone individual and bundle buttons, sibling buttons,
   both dependency levels and both explicit owners in all three arrival
   orders. Reverse network completion. Assert one constructor and managed
   style set per tag, correct effective URLs, both glyphs and no incidental
   duplicates. Deliberate duplicates must still fail.
2. Check the mirror in both orders, invalid targets, pending cancellation,
   cycles, failed definition, scope disposal, registry changes, handoff,
   last release and remount. Record attempts, accepted owners, active
   handles, style node identity and diagnostics separately.
3. Before adoption, compare current and proposed slow, denied and missing
   dependencies. If waiting for an icon prevents an otherwise usable native
   button from working, stop and evaluate independent rendering with a
   verified fallback. Check first native Tab, zero-size focus, keyboard activation,
   projected labels, supplemental tooltips, theme overrides, forced colors
   and super-compact dimensions. No key replay, focus intervention, density
   or CSS change. Keep Firefox's settled bundle navigation separate.

## Evidence retained

This design review checked the five literal edges above in workspace XHTML
and the saved package. All resolved to the expected individual paths, as
did the corresponding bundle sections or distributed headers. The icon's
bundle base also matched. All 24 manifests checked under
`dist/reports/icon-*/` and `dist/reports/registry-adoption-02/` verified. Replaying the
two [consumer reports](icon-dependency-review.md#reproduction) and the
[scope report](icon-scope-review.md#reproduce) reproduced their exact logs
and exit code 1. These are historical failures. Keep the four gallery
timeouts, extended observations, duplicate counts, mirror and disposal
findings, Firefox navigation misses and [early focus evidence](icon-declaration-ownership.md)
separate from any future candidate. No new browser behavior was tested.
