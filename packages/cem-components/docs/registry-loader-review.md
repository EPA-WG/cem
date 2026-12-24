# Bounded loader correction for aliases and remounts

**Recommendation for a fixture only.** Record the DOM boundary when a
declaration is accepted. Check it on every reuse path, including a new
runtime's first claim. For ordinary named-registry rendering, check a
live accepted owner within that boundary. Keep the compiled declaration,
constructor, processing scope and source authority unchanged.

This is a design review. The recorded failures still apply to the
tested package. No new browser results or runtime changes are
claimed here.

## Why the correction needs both checks

| Observation | Cause | Proposed correction |
| --- | --- | --- |
| [Unscoped alias](registry-alias-review.md) receives the wrong duplicate diagnostic and an identical replacement fails | The second runtime lacks a local record for the original element. It compares missing metadata with an explicit page owner. | Compare recorded boundaries for the effective registration and the incoming claim. Allow a verified page match to reach the normal logical decision. |
| [First alias](registry-admission-review.md) crosses registries | The new runtime's document map is empty. An inherited or browser binding supplies the original declaration later. | Verify the actual declaration chosen for reuse before binding it or adding a stylesheet owner. |
| [Named replacement](registry-remount-review.md) owns styles but new hosts stay blank | Lookup asks the detached original to establish visibility. | Use an accepted live declaration in the same recorded registry for visibility. Keep the existing constructor and original compiled source. |

Coalescing a missing owner to the page would lose evidence of a named
boundary. Using only the original's current parent would have the same
problem after removal. The wider [comparison fixture](registry-alias-review.md#isolation)
already admitted a replacement following a named alias. Replacing
`compiled.declarationElement` globally would also change which element
supplies [source receipts](../../cem-elements/src/lib/cem-elements.ts#L3082)
and [stylesheet authority](../../cem-elements/src/lib/cem-elements.ts#L5947).

## Admission and lifetime

1. **Capture the boundary.** Extend the existing
   [scope resolution](../../cem-elements/src/lib/cem-elements.ts#L2400)
   with an explicit page or named result. For a named declaration retain
   the original document, registry element identity and validated parent
   chain. A reused name on a new element cannot inherit that identity.
   Keep missing metadata distinct from a page registration. Check the
   incoming element again after asynchronous loading and before commit,
   including moves from the page into a named registry.
2. **Resolve the effective declaration.** Keep
   [analyzeDeclarationRegistration](../../cem-elements/src/lib/cem-elements.ts#L1692)
   responsible for identity, duplicate, inheritance and browser decisions.
   Preserve its refusals, including foreign constructors, changed identity
   and lower processing limits. Check the boundary on every proposed reuse
   against the effective declaration, even when the receiving runtime
   has no local entry. Keep the guard for an already known, different
   DOM owner. Reject a different or unverifiable owner before
   [binding or publishing styles](../../cem-elements/src/lib/cem-elements.ts#L2962).
   Require the same evidence when an accepted element reconnects through
   the [early return path](../../cem-elements/src/lib/cem-elements.ts#L2650).
3. **Keep evidence with the registration.** Make the boundary available
   through the effective declaration shared by the logical and browser
   bindings. A runtime-local map alone cannot prove another runtime's
   admission. Avoid retaining disconnected aliases or registry
   containers through new strong references. A collected named boundary must remain
   distinguishable from a page. Rejected and failed definitions must
   leave no owner, binding or styles. Include synchronous upgrades during
   definition and rollback in verification.
4. **Select a live named owner.** Reuse the weak owner tracking behind
   [style handoff](../../cem-elements/src/lib/declaration-style-ownership.ts#L466).
   Check eligibility synchronously against current DOM and scope state,
   without moving styles during lookup. Require connection in the same
   document, active processing and owner scope chains, direct membership
   in the recorded registry, valid ancestry, and a consumer inside it.
   Check membership using the accepted owner's scope information. A
   caller's missing local record cannot establish visibility. Exclude
   moved or disposed owners from handoff too. Keep [premount reservation
   and identical remount rules](../../cem-elements/src/lib/declaration-style-ownership.ts#L154).
5. **Preserve existing boundaries.** With no eligible named owner,
   refuse new hosts. Keep the observed page behavior during a gap with
   no connected owner. Do not change an existing host's selection,
   focus or connection to force recovery. Keep the [server-rendered
   registry and receipt checks](../../../docs/cem-ml-cli-ssr-design.md#L48)
   tied to their authorized elements. A replacement cannot inherit grants
   or satisfy a missing receipt merely by sharing a compiled declaration.
   Keep the [named behavior restriction](../../cem-elements/src/lib/cem-elements.ts#L2835)
   and [typed publication checks](../../cem-elements/src/lib/cem-elements.ts#L6857).

## Child scope decision

Two runtimes can receive the **same logical root and the same named
container**. Each currently creates its own
[child scope](../../cem-elements/src/lib/cem-elements.ts#L2419).
Both engines rejected the second live page declaration with that root
but accepted the second live declaration in the same named container.

The [approved fixture](registry-loader-fixture.md) shares the child scope
for the same parent scope object and registry element. This makes a live duplicate in that container
follow the same rule as a live page duplicate. Validate the original
ancestry before any cache lookup, so moving a registry cannot create
a fresh scope for the same claim. Preserve separate scopes for distinct
roots. The alternative keeps the current per-runtime child scopes and
allows a compatible alias in this one case.

| Expected outcome in the 68 admission pairs | Shared child scope | Current separate child scopes |
| --- | ---: | ---: |
| Matching claims across different DOM owners refused | 40 | 40 |
| Conflicting identities refused | 12 | 12 |
| Live same-scope duplicates refused | 8 | 6 |
| Compatible aliases admitted within one DOM boundary | 8 | 10 |

The [recorded matrix](registry-admission-review.md#matched-results)
had 10 of 40 matching cross-owner claims refused. The
[fixture results](registry-loader-fixture.md#results) match the shared
scope column, including two additional duplicate refusals for shared-root
declarations inside one named container. See the subsequent
[runtime verification](registry-loader-adoption.md).

## Verification before adoption

- Preserve untouched controls and record the proposed behavior separately.
  Check the existing registration-scope story, all eight unscoped
  replacements, all live duplicates, incompatible replacements,
  definitions reserved before first mount and reconnect after disposal.
- Compare every admission row above. Look for rejected claims in the
  logical registry, browser constructor, host lookups and style ownership.
  No rejected claim may gain ownership. Parent-to-descendant visibility
  stays distinct from admitting a declaration in a descendant registry.
- Require all eight named replacements and eight original reconnects
  to render new in-bound hosts. Test both orders of owner removal,
  an immediate lookup before mutation delivery, moves, sibling and
  ancestor exclusions, reused names, scope disposal, stale asynchronous
  completion and invalid registry receipts. Verify one unchanged style
  node, handoff and last-owner detachment. Keep the page gap controls.
- Verify the ordinary and compiled entry paths. Check standalone
  individual and bundle loading, native Tab order, super-compact
  dimensions and existing tooltip behavior. These checks do not
  authorize changing icon dependency ownership or retrying previously
  refused hosts.

The earlier reports and checksums were replayed for this review. Their
nonzero findings remain open, including the Firefox worker fallback
observations. The 88 alias documents, 68 admission pairs and 24
remount pairs cover different questions and must be reported separately.
