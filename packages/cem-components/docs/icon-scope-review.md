# Scoped ownership of the icon dependency

**One accepted declaration can serve multiple icons. The existing public
loader has no way for a button declaration to request that dependency
once across instances and keep it alive independently of registration
order.** Keep the [automatic standalone load](icon-button-contract.md)
and the existing duplicate rules. No runtime, component, CSS or
navigation behavior changed in this review.

## What the loader provides

| API or mechanism | Boundary |
| --- | --- |
| [External source loading](../../cem-elements/src/lib/cem-elements.ts#L3186) | Resolves the selected template's base, including bundle `xml:base`. A nested relative request uses the enclosing declaration's resource base. Sharing a parsed source request still leaves separate registrations. |
| [Registration](../../cem-elements/src/lib/cem-elements.ts#L2649) | Registers one element. Calling again on an accepted element can reconnect it. A different element invokes the [collision rules](../../../docs/cem-element-design.md#L90). Await `whenDeclarationSettled` and inspect diagnostics for asynchronous registration. |
| [Compiled registration](../../cem-elements/src/lib/cem-elements.ts#L2578) | Admitted artifacts also reach the resolved registration path. They provide no separate dependency acquisition operation. This path was reviewed in source only. |
| [Logical scopes](../../cem-elements/src/lib/declaration-scope.ts) | A runtime can select an explicit parent or child scope. The [public entry point](../../cem-elements/src/index.ts) exposes scope creation and default lookup. Binding and registration lookup are internal. Compatible aliases retain the original declaration and processing scope. |
| [DOM registries](../../cem-elements/src/lib/cem-elements.ts#L2400) | An explicit `data-cem-registry` gives direct child declarations a visibility boundary. A nested declaration under a button cannot use an intervening wrapper to join that registry. Public tags remain unique across DOM registry owners. |
| [Instance lookup](../../cem-elements/src/lib/cem-elements.ts#L3428) | `hasDeclarationFor` checks visibility and the effective declaration's processing scope. It supplies neither an identity comparison nor an ownership guarantee. It can still return true after all owners disconnect. |
| [Style ownership](../../cem-elements/src/lib/declaration-style-ownership.ts#L153) | Tracks mounted owners and hands managed styles to another live owner. A disconnected registration retains its browser constructor. A never-mounted registration still reserves its binding. |

The [consumer inventory](icon-dependency-review.md) found collisions at
two levels. A button needs an icon, and Theme, navigation and gallery
headers need the button. Both edges require a dependency lifetime shared
by the relevant declarations. Moving a declaration into each rendered
instance repeats the original problem. Splitting instances into new
runtime scopes makes the first scope's lifetime significant.

## Browser evidence

The [probe](../../../tools/cem-components/icon-scope-review.mjs) used
the same five saved npm archives as the consumer review. Chromium
148.0.7778.96 and Firefox 150.0.2 each ran seven fresh documents. Calls
went through public runtime APIs with explicit registration so each node
had exactly one registering runtime. These tests isolate registration
and lifecycle. The [earlier navigation and sizing checks](icon-dependency-review.md#observed-registration-and-focus)
remain separate.

- **Concurrent declarations.** Two same-scope requests for the same
  individual icon URL shared one fetch. Exactly one was accepted and
  the other received `registry_same_scope_duplicate`. Removing the
  accepted owner allowed an identical replacement.
- **Page and child.** The page used the bundle fragment and the child
  used individual XHTML. With either registering first, the compatible
  second declaration shared the constructor. Both glyphs rendered.
  Changing the shared style scope produced `registry_inherited_collision`
  in the child or `browser_tag_collision` in the later page. The original
  runtime rejected a live duplicate and accepted an identical remount.
- **Removal.** Removing the first owner moved the same style node to
  the alias. It moved to the replacement when the alias disconnected.
  Removing both detached the styles without unregistering the tag.
  Reconnecting the original owners succeeded.
- **DOM boundary.** In a single runtime, the page and a named registry
  competed for the same icon tag. The second owner was refused in both
  orders. An icon inside the registry rendered in both cases. A
  registry-first declaration was invisible outside. An indirect
  declaration under a wrapper received `scope_invalid`.
- **Relative sources.** A test-only mirror served identical button and
  icon bytes under a different directory. In either order the bundle
  fragment and mirror button could alias. The nested icon request
  followed the first button's effective base, verified through both
  `CEM_RESOURCE_BASE_URL` and the request path. The [identity calculation](../../cem-elements/src/lib/cem-elements.ts#L10527)
  does not generally include a resource URL for plain CEM-ML like this
  button. Matching registration identity alone cannot establish that
  relative dependencies would resolve to the same resource.

### Disposal with an accepted page owner still connected

| First processing scope | After child disposal | Registration from a fresh root |
| --- | --- | --- |
| Page | Page still resolves the icon and retains styles | Compatible reuse succeeds |
| Child | Page loses resolution and styles despite its connected alias | Refused with `scope_disposed` |

In both orders, direct registration in the disposed child failed. When
the page registered first, the child's `hasDeclarationFor` still returned
true for the page's definition. These outcomes rule out using that
boolean or `customElements.get` as a dependency admission check. Scope
disposal must continue to prevent revival of a disposed processing owner.

### Open finding in the second runtime

Both browsers in both registration orders reported
`cem-element.browser_tag_collision` for a second live alias and again
for an identical replacement after that alias disconnected. All eight
diagnostics claimed two DOM registry owners. **Neither declaration was
inside a DOM registry.** The live duplicate must still be rejected.
The replacement refusal conflicts with the [remount contract](../../cem-elements/README.md#L405).

The [owner comparison](../../cem-elements/src/lib/cem-elements.ts#L2912)
runs before the logical registration decision. After aliasing, the
second runtime stores the first runtime's effective declaration. Its
own weak map has no entry for that original element (`undefined`).
A new unscoped element has a recorded owner of `null`. The comparison
treats those values as different. Reconnecting the already accepted
alias uses a separate path and succeeds.

**Next** isolate this comparison with the existing
[registration-scope story](../../cem-elements/src/lib/cem-elements.registration-scope.stories.ts#L78)
and [remount controls](../../cem-elements/src/lib/declaration-remount.stories.ts).
Verify genuine registry boundaries, moved owners and disposed scopes
before considering a change. Treating every missing record as unscoped
could admit an unseen registry owner.

Resolving that diagnostic alone would still leave the dependency
lifetime and source-base questions. Before implementation, decide
whether to design explicit declaration-level dependency acquisition
with a stable processing owner, compatibility checks on resolved
resources, and release when the last consumer and explicit owner leave.
Ordinary authored declarations must keep their current collision rules.

## Reproduce

Use built playground packages and a fresh report directory. Optionally
append a saved archive directory containing `SHA256SUMS` to the collector
command.

```sh
d=dist/reports/icon-scope-fresh
node tools/cem-components/icon-scope-review.mjs "$d"
node tools/cem-components/icon-scope-report.mjs "$d"
```

The [report](../../../tools/cem-components/icon-scope-report.mjs) exits
1 for the recorded alias findings. Required refusals and lifecycle
controls are assertions. Local `dist/reports/icon-scope-*` preserves
the initial observations (01), the follow-up reconnecting both
accepted owners before disposal (02), the final run with identical
replacement URLs, concurrent requests and full diagnostic messages
(03), the report, process records and checksums. Only 03 supplies
the counts above.
