# CEM interaction design: actions, menus, popups, and dialogs

**Status:** Accepted design, promoted by user instruction on 2026-10-03. The public naming, defaults, relationships, and behavior contracts below are authoritative for future implementation of this interaction model. This document supersedes candidate naming in the [research proposal](cem-popup-action-dialog-proposal.tmp.md). Acceptance does not claim implementation or change currently shipped APIs; compatibility and migration require a separate plan.

**Scope:** authoring API, native lowering, relationship resolution, semantics, focus, geometry, lifecycle, diagnostics, and verification. Implementation and migration sequencing are subsequent tasks. Architecture derives from fresh research and accepted discussion, not existing CEM separation.

**Reference revision adopted 2026-10-04:** the
[CEM AST reference contract](cem-ql-cem-ml-node-references-design.md) governs
scope defaults, explicit scope crossings, runtime evaluation, and unresolved
links. The `cem-element` reference mode and typed interaction attribute API are adopted in
[the consumer design](cem-element-reference-ids-design.md), with completed actions and
verification scenarios in
[archived checklist](archive/todo-snapshot-2026-10-10.md#deferred-cem-element-reference-consumption). This revision
supersedes the former CEM-specific bare `#id` browser-tree lookup contract;
native HTML ID attributes and invoker syntax remain at the HTML boundary.

## Owner revision — native popup invocation and generic focus return (2026-11-15)

Accepted design direction, not an implementation receipt. The clarified
[declarative UI principle](declarative-ui-principle.md#the-rule) permits generic
JavaScript in `cem-elements` and prohibits production JavaScript in
`cem-components`. It supersedes the interim TODO interpretation requiring zero
JavaScript in the framework itself.

Native HTML owns auto-popover opening, nesting and dismissal. Generate a native
`button` linked to its exact native surface with `popovertarget`, or with
`commandfor` plus `command="toggle-popover"`. Use one invocation mechanism per
button; do not wire both or add a second JavaScript toggle path. These
relationships apply to arbitrary popups, not only `cem-menu` content.

```html
<button popovertarget="file-popup">File</button>
<div id="file-popup" popover="auto">
  <button type="button">New File</button>
  <button popovertarget="export-popup">Export As</button>
  <div id="export-popup" popover="auto">
    <button type="button">PDF</button>
    <button type="button">CSV</button>
  </div>
</div>
```

The browser maintains non-modal stacking. Activating an item in the parent
outside its open child light-dismisses that child while leaving the parent open.
An outside activation dismisses the stack; Escape closes the topmost child one
level at a time. A leaf button alone does not imply closing the whole stack or
implementing a command. These native visibility rules follow the
[HTML popover model](https://html.spec.whatwg.org/multipage/popover.html#popover-light-dismiss).
They do not by themselves establish menu arrow navigation or typeahead.

**Generic invoker return-focus capability:** associate the actual native invoker
with its native popup when the relationship is created, and retain the actual
opening source for that open session. Recognize standard `popovertarget` and
popover invoker commands; do not discover owners by CEM tag, menu-specific parts
or whichever button happens to reference the same ID first. Multiple invokers,
rebinding and independently placed targets must preserve the current source.

On closure, preserve correct browser focus restoration. Fill the nested-popup
focus-return gap for Escape or an explicit close action, returning to the eligible
invoker of the closing popup. Keep the parent popup open on a one-level close.
Outside activation and Tab must preserve their destination; do not restore focus
over an outside control, duplicate restoration during a cascade, or focus an
invoker that is hidden, disabled or disconnected. Observe the completed native
transition; a focus event during native closing must not start another close.
Release associations on removal/rebinding and ignore stale queued events.

This focus capability lives only in `cem-elements`, uses generic native
relationships/events and applies to any popup content. It must not take over
opening/closing or depend on a particular component. The standard retains a
previously focused element only for the first auto/hint popover in a stack;
nested return focus therefore needs separate verification and generic handling.
See [native show/hide algorithms](https://html.spec.whatwg.org/multipage/popover.html#show-popover).
The generic focus supplement is now exposed as
`connectCemNativeInvokerFocus(Document | ShadowRoot)` and installed with the CEM
runtime. Native invokers remain the visibility owner. Existing registered semantic
surface owners keep their focus policy. The
[runtime contract](../packages/cem-elements/README.md#native-invoker-focus-return)
records source/target lifetime fences, scoped teardown and native-only support
limits. The native `cem-action` examples consume the service declaratively;
the legacy popup and composite-menu controllers now share native auto-popover
bindings as well. Their generic semantics retain keyboard navigation, typed focus
and geometry policies, leaf/task dismissal and recovery fencing. Panel visibility
is read from the native owner, including unrelated-popup/modal dismissal; the
compatibility `open`/`hidden` projection is no longer an independent overlay.
Native controller migration does not complete the remaining capability coupling
audit.

Keep browser-native invocation, return-focus handling and semantic menu keyboard
navigation as separate contracts. Verify pointer/keyboard invocation, nested
Escape, outside/Tab closure, multiple invokers, cascades, teardown, and native
command/target compatibility before migration; do not infer complete keyboard
or assistive-technology acceptance from this illustration.

## 1. Invariants and component roles

An action requests an operation; the surface owns actual visibility. Business checked values are separate. Invoker, target, anchor, fitting boundary, and return-focus destination are distinct relationships. Semantics and presentation are independent, with validated combinations.

All four forms remain first-class: compound popup, inline dialog trigger, independent targeting, shared descriptor. Native markup is first-class and requires no CEM wrapper. Convenience expands to equivalent explicit relationships, with one transition per activation. Recursive menus wire their own submenu presentation.

| Concept | Responsibility |
| --- | --- |
| `cem-action` | Native control-backed command, submit/reset, or navigation presentation; invoker is its actual control |
| `cem-popup` | Optional local composition creating/adopting a surface and wiring its trigger |
| `cem-menu` | Command composite, persistent or popup-presented; direct nested menus form submenus |
| `cem-dialog` | Named task content with modal or non-modal presentation |
| `cem-tooltip` | Noninteractive description with interest-driven visual presentation |
| `cem-interaction` | Inert shared target/command/context descriptor; never visibility owner |
| Surface | Exact native popover element, dialog, or inline region |
| Semantic owner | Exact declared menu/dialog/tooltip/disclosure content provider |
| Session | Interaction lifetime containing source, context, logical parent, and return destination |

Ordinary navigation links retain native navigation/disclosure semantics; a popup does not make them command-menu items. Shared browser behavior lives in `cem-elements`, consumed declaratively through XHTML/CEM-ML. Native owners and identity survive rerender; an active modal owner is never detached merely to update its body.

Examples are HTML API illustrations, not executable fixtures or CEM-ML conversions.

## 2. Public naming

### Relationships and commands

| Attribute | Applies to | Meaning |
| --- | --- | --- |
| `trigger` | Popup/dialog/menu | Literal plain-text generated button label |
| `trigger-for` | Popup/dialog/menu | External invoker/control relationship; native element reference |
| `interaction-scope` | Participating container | Existing local-name compatibility boundary; typed scope crossings use lifecycle grants |
| `interaction-name` | Surface/descriptor | Local convenience name within the nearest compatibility boundary |
| `surface-id` | Surface provider | Explicit ID on the produced native owner, for native external invokers |
| `command-target` | CEM action/descriptor | Native element/provider reference; existing @local-name compatibility |
| `command` | CEM action/descriptor | Native built-in or namespaced custom command |
| `interaction` | CEM action | Native descriptor reference; existing @local-name compatibility |
| `context-key` | CEM action/descriptor | Opaque item key captured at invocation; declaratively bindable |
| `parent-item` | Independent submenu | Explicit native parent control/provider reference |

Do not use `action` as a trigger alias. Do not overload native link `target`, form `name`, or stylesheet `scope`. Values are references/plain data, not selectors or a new expression language. Rich invocation context uses native CEM data bindings.

Native `commandfor`, `popovertarget`, `popovertargetaction`, `interestfor`, and `form` preserve browser syntax and are forwarded unchanged to the actual control. A native built-in command targeting a custom host is not automatically redirected to a descendant owner: use `command-target` for CEM resolution or target an actual native owner.

Typed `trigger-for` and `parent-item` now use the shared native
[reference-to-ID consumer](cem-element-reference-ids-design.md). The popup
capability admits a button/link or provider control and replaces its generated
default base; an authored base plus an external trigger conflicts. The composite
capability validates the actual parent menu control, rejects competing panels and
cycles, and cleans up relationship attributes on rebinding/disconnect. Native
markers distinguish these endpoints from nearest-scope `@local-name` inputs.

### Surface properties

| Attribute | Values | Rule/default |
| --- | --- | --- |
| `kind` | `menu`, `dialog`, `tooltip`, `disclosure`, `none` | Popup-only profile; infer from one designated semantic owner; arbitrary content requires explicit kind |
| `mode` | `modal`, `nonmodal` | Dialog-only; new design default nonmodal |
| `orientation` | `vertical`, `horizontal` | Menu-only; default vertical, nested menus default vertical independently |
| `show-delay` | Nonnegative integer milliseconds | Pointer interest only: submenu 150, tooltip 500 |
| `hide-delay` | Nonnegative integer milliseconds | Pointer interest only: submenu/tooltip 100 |
| `label` | Plain text | Accessible name; native naming/heading precedence below |
| `default-open` | Presence boolean | Initial-open request once, not ongoing writable state |
| `presentation` | `inline`, `local`, `top-layer` | Derived from semantic/native owner |
| `anchor` | `invoker`, `pointer`, `selection`, native `{#node}` reference | Relationship-derived; centered task has no required anchor |
| `placement` | Logical side + alignment, or `center` | Grammar in section 9 |
| `boundary` | `viewport`, native `{#node}` reference | Viewport; child menus inherit explicit parent boundary |
| `fallback` | Comma-separated placements | Ordered opposite-side profile default |
| `overflow` | Tokens `flip shift resize`, or `hide` | Default flip shift resize; hide cannot mix with others |
| `anchor-lost` | `close`, `freeze` | Attached transient: close; persistent task: freeze |
| `focus-target` | `auto`, `none`, native `{#node}` reference | Semantic default; explicit target inside surface |
| `return-focus` | `auto`, `none`, native `{#node}` reference | Reason-aware auto restoration |
| `materialize` | `eager`, `retain`, `dispose` | Eager children: eager; designated template: retain |
| `context-change` | `reject`, `replace`, `request` | Reject different item in open task by default |
| `close-label` | Plain text | Optional generated named close control |
| `dismiss` | `chain`, `self`, `none` | Menu leaf policy; transient leaves default chain |

Proposal aliases are replaced: `title` → `label` for task naming; `target` → `command-target`; local `name` → `interaction-name`; `lazy-retain` → `materialize="retain"`; `--show` → `--cem-show`. HTML `title` retains advisory tooltip meaning. Native popover modes and dialog `closedby` remain supported browser configuration on their native owners.

Native `@focus-target={#node}`, `@return-focus={#node}`, `@anchor={#node}` and
`@boundary={#node}` are now specified with the roles in sections 8–9 and the
reference-to-ID consumer contract. Native export and the shared popup/menu
providers now consume these slots. Each relationship resolves independently;
geometry never makes an element an invoker or a focus destination.
Shared native dialog/task/tooltip adapters now consume these slots and captured
pointer/selection geometry through the lifecycle below, including retained and
disposable template bodies. Component migration remains separate actionable work.

### Implemented shared native-surface adapter

Implemented 2026-10-07 for eager native owners, extended 2026-10-09 with body
preparation and materialization and 2026-10-10 with menu handoff and control
conveniences, heading naming and slotted/native-editor tooltip interest (v5).
The 2026-10-12 v6 contract adds focused-entry capture for source-free dialog
opening and eligible focus return when a conditional dialog is removed.
Canonical `cem-dialog`, `cem-dialog-shell` and `cem-tooltip` now consume it. A declaration selects
`capability="native-surface"` and produces exactly one direct `part="surface"`
owner. Host code may instead call `connectCemNativeSurface(owner, { host })` for
an existing native owner, defaulting the host to that owner. This is shared runtime
behavior; component declarations contain no imperative implementation.

Native dialogs default to persistent nonmodal `.show()`; `mode="modal"` uses
`.showModal()`. A native popover with a dialog role, including `<dialog popover>`,
uses popover visibility independently of `dialog.open`. A tooltip requires a
noninteractive `role="tooltip"` popover. Explicit native ARIA naming wins;
a direct `part="heading"` receives an owned ID/label relationship as a fallback.
Conflicting kind, mode, role, modal/popover or local-modal profiles reject opening.
Built-in native commands are observed once; `--cem-show` and `--cem-hide` call
the shared lifecycle. Cancelable CEM close requests bridge native dialog cancel;
direct forced close and native automatic hide remain browser-owned.

`open(invocation)` accepts transient `CemSurfaceInvocation` metadata: source,
command, context key, retained `NativeCemValue` context, captured geometry and an
optional return destination. Context remains a native capsule with no synthesized
root ID. Same-key requests update the existing session without a new open outcome;
different keys follow `context-change="reject|replace|request"`. Geometry is
validated before native opening can move focus. `captureCemSurfaceInvocation`
captures pointer coordinates, a keyboard source rectangle, and a noncollapsed
selection confined to the supplied selection owner. Programmatic commands cannot
reuse an earlier activation snapshot. Centered tasks do not require an invoker or
anchor; other placement uses complete logical side/alignment choices, fallback,
flip/shift/resize and an independently selected boundary.

Focus entry and eligible, reason-aware restoration reuse the shared typed
relationship adapters. Modal `focus-target="none"` preserves native entry;
tooltips retain input focus. Tooltip interest uses a slotted native control/provider, explicit `trigger-for`
or native `interestfor`, with pointer delays and immediate keyboard focus entry.
Focus and pointer interest are independent, including travel onto the owner.
Escape suppresses reopening until interest ends and cancels pending presentation.
Touch retains native behavior and does not present automatically. Disabled or
empty content suppresses presentation while owned descriptions remain stable.
Owned description tokens stay present while hidden and preserve unrelated tokens;
rebinding and disconnect release them. Native visibility drives read-only
`data-state`. Rerender preserves the native owner and active session; default-open
initializes once. Disconnect closes native owners and releases listeners, geometry
observers, timers, owned styles and transient metadata.
Source-free dialog opening retains the focused entry control as a return
destination without treating it as an invoker or geometry source. Conditional
removal restores that available destination only while the dialog still owned
focus, honoring `return-focus="none"` and focus moved elsewhere. DOM reconciliation
preserves the resulting focus decision and resolves replacement control identity
only within its original produced owner.

A direct `template[slot="body"]` inside the native owner is its designated body.
It defaults to `materialize="retain"`; without a template, authored children default
to `eager`. Explicit `eager` materializes a template on connection. Explicit
`dispose` removes its mounted nodes after close, focus handoff and finite running
exit effects finish. Multiple body templates, a template mixed with eager body
content, unknown modes, or retain/dispose without a template reject opening with
the body/materialization diagnostics. Designated `slot="close"` and `part="heading"` chrome and the
runtime-owned generated close control may accompany the template. The component convenience layer must project
its body into this owner; ordinary instance payload capture still follows the
inert-envelope rule in the lifecycle principle.

Materialization copies already-rendered inert output and its retained native
attribute capsules. Mounted nodes have runtime ownership and survive authored
render reconciliation; updates to the inert template are available to the next
materialization. Nested produced elements retain their own reactive data/resource
lifecycles. Body disposal does not clear the owning instance's separately retained
slices or application draft state. A native event value consumed during listener
binding remains typed when that listener is rebound after rendering.

The declaration adapter binds body events/forms and waits for newly connected
produced descendants to settle before native opening. Shared hosts can supply
`connectCemNativeSurface(owner, { host, prepareBody })`; preparation receives
`{ owner, host, invocation, signal }` and may return a promise. `open()` returns
whether the request was admitted; `cem-open` and native visibility report actual
opening. During pending preparation the host and launcher claim `aria-busy`, focus
stays with the launcher, and launchers stay collapsed. Close, Escape on the
launcher, replacement preparation or disconnect invalidate the pending request.
Late success/failure cannot reopen it or dispose a newer session. Rejected
preparation reports `interaction-open-failed` and leaves the owner closed.
Deferred native opening uses the declared mode or captured native command;
programmatic modal hosts should declare `mode="modal"`.

Nested native sessions close before ancestor disposal. Canceled/infinite/paused
animations cannot retain a disposable body indefinitely; a reopened session
invalidates earlier exit cleanup. Retained bodies survive local reconnect.
Accepted serialized instance resume suppresses `default-open`; it is an initial
request, not persistent desired visibility. Lazy materialization still requires
the runtime and is not a no-script fallback.

Shared dialog hosts now accept plain-text `trigger` and `close-label` conveniences.
The runtime generates only requested buttons, with `type="button"` and owned
`part="trigger"`/`part="close"` hooks. One direct `slot="trigger"` control/provider
on the host replaces the label-generated launcher; one `slot="close"` inside the
native owner replaces the generated close button. Provider endpoints use their
direct native `part="control"` button without a new wrapper. An explicit
`trigger-for` resolves through the existing typed reference consumer or browser
compatibility references; combining it with a local trigger or trigger label
diagnoses `interaction-trigger-ambiguous`. No trigger declaration generates no
launcher. An empty trigger label requires nonempty `trigger-aria-label`;
`trigger-disabled` is a presence flag applying only to the generated launcher.
`surface-id` can supply an otherwise absent native owner ID for routing.

Controls use the same command/preparation/close path as explicit native commands.
Compatible native routes are adopted once; competing command/popover routes are
diagnosed and rejected. Automatic wiring accepts `type="button"` endpoints and
leaves submit/reset controls and navigation intact. Close controls issue a
cancelable request with reason `close-control`, including adopted native popover
controls. Actual native visibility drives launcher `aria-expanded`, independently
of pending preparation. Rebinding/disconnect restores only the adapter's current
attribute claims, preserving authored native routes and unrelated ARIA state.
Generated nodes and routing claims survive render reconciliation and remain
derived browser projection, outside the retained native data island.

An opening task captures registered composite-menu ancestry, including independent
`parent-item` relationships, and the stable outer popup launcher before any menu
is hidden. Native context remains the same retained capsule; captured geometry
and browser references are session metadata. The menu stays available during
preparation or rejection. Successful preparation dismisses transient ancestors
without menu focus restoration, then performs native task entry. Escape/eligible
close returns to the stable launcher or explicit workflow destination; outside
and Tab destinations remain untouched. Changing or dismissing the source chain
invalidates pending handoff, and late completion cannot reopen it. Native
`commandfor` and `popovertarget` entry participate in the same relay.

Component API migration and manual
browser/AT verification remain [actionable follow-ups](todo.md#native-surface-delivery-follow-ups).
It does not yet deliver the complete acceptance matrix in section 13.

Attached suggestions now have an [adopted popup-service profile](cem-suggestions-popup-design.md):
manual native listbox presentation, shared geometry and one editor/listbox
dismissal policy with retained input focus. This is a planned semantic delegate,
not another implemented native surface kind. It requires neutral service
extraction and its own fixtures; dialog/tooltip kinds, dropdown trigger rules
and the existing generic popup mode defaults do not change.
The [adopted attachment API](cem-suggestions-attachment-design.md) selects a
non-form `cem-suggestions` provider with the shared `suggestions` capability,
an editor slot or explicit `editor-for`, and label templates inside owned rows.
These are planned contracts; they do not broaden implemented button endpoints
or add suggestions to the current native-surface kinds.
The [adopted suggestions interaction policy](cem-suggestions-interaction-design.md)
uses manual preview, explicit stored-value commits through the field provider,
shared IME/key arbitration and optional field-owned selection validity. These
contracts and their browser fixtures remain pending runtime implementation.

### Slots and produced parts

| Hook | Contract |
| --- | --- |
| Default slot | Eager body/content |
| `slot="trigger"` | One explicit invoker/provider replacing generated button |
| `slot="body"` | One designated root/template; exclusive with meaningful default body |
| `slot="surface"` | Explicit native surface or semantic surface provider to adopt |
| `slot="heading"` | Dialog heading with stable ID naming the owner |
| `slot="close"` | Explicit close control replacing generated close button |
| `part="trigger"`, `part="surface"`, `part="body"`, `part="heading"`, `part="close"` | Component-owned nodes only, when needed |

Projected roots keep their slot hooks; no wrappers solely to manufacture parts. Generated trigger customization is limited to `trigger-aria-label` and presence-only `trigger-disabled`; richer requirements use an explicit control. Loading/error visual slots are deferred.

## 3. Resolution and precedence

Scope syntax and the applicable schema imply the root and matching property;
defaults avoid repeated reference declarations or required authored root IDs.
Enclosed child overrides are bounded by their child scope. Equal ID strings in
different vendor scopes do not select one shared target. Crossing a scope
boundary requires an explicitly defined relationship.

The runtime supplies context and evaluation timing at its lifecycle stage.
Unresolved links follow the applicable scope schema's mandatory, warning, or
ignore rule. A missing target cannot execute a surface command; tolerating an
unresolved link does not invent an operable target. Dynamic removal invalidates
active relationships and cleans up sessions under the runtime lifecycle.

The `#id` convention belongs to URL fragment access to externally exposed
document parts at the resource/consumer boundary. It is not a CEM-specific
browser-tree lookup or a CEM-QL string lookup. Native HTML ID relationships
continue to follow their native contract.

The [adopted consumer mode](cem-element-reference-ids-design.md) detects native
node/reference values in relationship attributes, such as
`@command-target={#provider}` and `@interaction={#descriptor}`. It maps original
element identities to produced placements and preserves or generates their DOM
IDs. Runtime projection markers distinguish these consumed typed values from
existing `@name`, `interaction-name` and `interaction-scope` compatibility inputs.
Typed references need no authored root marker. Foreign original scopes require
explicit lifecycle grants; targets outside the current producer forest also
require the implemented [host placement channel](cem-element-granted-placements-design.md).

| Combination | Resolution |
| --- | --- |
| Label shorthand + trigger slot | Slot replaces generated control |
| External trigger reference + local trigger | Conflict |
| No trigger | Generate none; independent/model invocation allowed |
| Empty trigger label | Require nonempty trigger-aria-label or diagnose |
| Default body + explicit body | Conflict except formatting whitespace/comments |
| One designated semantic owner | Infer profile |
| Explicit kind + conflicting owner | Diagnose; never force role rewrite |
| Compatible native + convenience relationship | Adopt one native route |
| Native route + command-target on same control | Reject dual routing; choose one |
| Descriptor defaults + explicit action command/context | Action overrides; explicit target must match or diagnose |
| Explicit anchor/return target | Override only that relationship |

## 4. Four authoring forms

### Compound popup

```html
<cem-popup trigger="Tools" placement="block-end start">
  <cem-menu>
    <cem-action>Refresh</cem-action>
    <cem-action>Inspect</cem-action>
  </cem-menu>
</cem-popup>
```

Menu semantics are inferred; no kind repetition. The popup supplies trigger/surface, the menu supplies navigation. An existing dialog provider is adopted, not wrapped in a second opening owner.

### Inline dialog

```html
<cem-dialog trigger="Edit" label="Edit invoice" close-label="Close">
  <template slot="body">…editor fields…</template>
</cem-dialog>
```

Trigger and native dialog are siblings; body materializes on first open and remains retained. Default nonmodal means persistent native `.show()`, not outside-dismissal popover behavior.

### Independent local target

The local-name spelling below records the earlier convenience API. Its
compatibility and scope-marker requirements are deferred consumer decisions;
the example does not establish a required root marker for CEM references.

```html
<section interaction-scope>
  <cem-action command-target="@editor" command="--cem-show"
              context-key="invoice-42">Edit</cem-action>
  <cem-action command-target="@editor" command="--cem-show"
              context-key="invoice-42">Review</cem-action>
  <cem-dialog interaction-name="editor" label="Edit invoice" close-label="Close">
    …editor fields…
  </cem-dialog>
</section>
```

Multiple launchers observe actual state; accepted invocation determines source/context. Different context cannot replace an open task under default reject policy.

### Shared descriptor

The descriptor composition remains accepted; its local-name reference spelling
is subject to the same deferred consumer API decision.

```html
<section interaction-scope>
  <cem-interaction interaction-name="edit" command-target="@editor"
                   command="--cem-show"></cem-interaction>
  <cem-action interaction="@edit" context-key="invoice-42">Edit</cem-action>
  <cem-dialog interaction-name="editor" label="Edit invoice">…</cem-dialog>
</section>
```

Descriptor is inert metadata. Descriptor-to-descriptor targeting is invalid. Shortcuts, permissions, and asynchronous saving are deferred rather than implicit descriptor behavior.

## 5. Native owners and command lowering

A CEM surface provider exposes exactly one stable native owner; an action provider exposes exactly one stable interactive control. Ordinary authored native controls/surfaces participate directly. Ambiguous control/owner discovery requires explicit designation, not a first-descendant guess.

| Command | Contract |
| --- | --- |
| Native popover commands | Require compatible native popover owner; preserve browser default |
| `show-modal` | Require compatible native dialog and declared modal profile |
| `close`, `request-close` | Native dialog lifecycle, preserving forced/request distinction |
| `--cem-show` | Semantic show request; idempotent, focuses existing task on explicit repeated activation |
| `--cem-toggle` | Resolve against actual state; closing passes through request policy |
| `--cem-request-close` | Policy-aware cancellation request |
| `--cem-close` | Explicit forced closure bypassing task guard |

CEM interaction references designate the appropriate element/provider;
built-ins ultimately address the actual native owner, while custom CEM
commands target the stable provider endpoint. `cem-element` owns detecting
references in templates and the mode resolving element references to produced
IDs, preserving explicit IDs or generating them when needed. The
[adopted mode](cem-element-reference-ids-design.md) is implemented in shared native
projection; the action capability consumes typed command-target and interaction
endpoints. Foreign-source browser lifecycle wiring and provider capability
implementation are recorded in [archived checklist](archive/todo-snapshot-2026-10-10.md#deferred-cem-element-reference-consumption).
CEM-ML does not choose the native owner or perform ID extraction.

Generated triggers choose a native route when it preserves full policy,
otherwise a shared adapter. Generated close controls use native request-close
for ordinary native dialog cancellation, with adapters for other policies.

Native `commandfor` is forwarded unchanged and is never rewritten to descendant IDs. `surface-id` exposes a predictable authored ID on the exact native owner without moving the provider host ID. It must be unique within the tree; an adopted native owner with a conflicting ID is diagnosed rather than renamed. Built-in commands targeting unsuitable hosts produce a diagnostic for participating CEM relationships. Unknown application custom commands remain available and are not interpreted as popup requests without a registered provider.

Choose one route before activation. Supported native behavior executes through the browser. A fallback prevents/intercepts that route and performs the equivalent once. No click listener toggles again after native default. Native Enter/Space remain native; menu arrows supply separate navigation behavior.

Native presentation hosting CEM menus records the actual invoker and applies menu entry focus once. Popover commands alone do not implement menu navigation. An integration cannot assume the currently focused element is the invoker of every pointer opening.

Standalone native HTML remains complete where its semantics suffice:

```html
<button type="button" popovertarget="links">Links</button>
<div id="links" popover="auto"><a href="/settings">Settings</a></div>

<button type="button" commandfor="confirm" command="show-modal">Confirm</button>
<dialog id="confirm" aria-labelledby="confirm-heading">
  <h2 id="confirm-heading">Confirm change</h2>
  <form method="dialog"><button value="cancel">Cancel</button></form>
</dialog>
```

The built-in command set/custom namespace follows the [HTML button contract](https://html.spec.whatwg.org/dev/form-elements.html#the-button-element). Popover state/modes follow the [popover standard](https://html.spec.whatwg.org/multipage/popover.html); native cancel/close/form results follow [dialog lifecycle](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element).

Native controls can also target a CEM-produced owner explicitly:

```html
<button type="button" commandfor="editor-surface" command="show-modal">Edit</button>
<cem-dialog surface-id="editor-surface" mode="modal" label="Edit invoice"
            close-label="Close">…editor fields…</cem-dialog>
```

Here the browser command names the produced native dialog; the CEM host is not the native command target. Eager server rendering can emit the owner before scripts run. Client-only declarations require the runtime to produce it first.
## 6. Profiles and accessible naming

| Profile | Default owner/presentation | Initial focus | Closing defaults |
| --- | --- | --- | --- |
| Persistent root menu | Semantic menu in flow | No connection-time movement | Root remains; transient children close |
| Popup menu/submenu | Native auto popover with semantic menu | Enabled item on keyboard opening; pointer policy below | Escape, outside, Tab, accepted leaf command |
| Nonmodal dialog | Native `.show()` dialog, local | Meaningful task target | Explicit cancel/close, persistent outside |
| Modal dialog | Native `.showModal()` dialog, top layer | Meaningful task target | Native close request; outside close only declared |
| Nonmodal popover dialog | Native dialog with authored popover mode | Meaningful task target | Native mode-specific dismissal |
| Tooltip | Nonfocusable description visual | Retain invoker | Interest end/Escape |
| Disclosure | Inline/local region or authored native details | Retain control | Toggle, profile-specific Escape |
| `none` popup | Generic nonmodal popover | Retain source unless autofocus/explicit focus-target | Native popover mode |

Dialog shown as popover is governed by popover visibility, not dialog.open. Do not close it through dialog.close or assume method=dialog hides popover-only presentation. Modal profile cannot also declare popover or disable modal containment. Nonmodal Escape is supplied explicitly through supported closedby=closerequest on the native owner or a shared adapter; native show alone is not assumed to provide Escape cancellation.

The [2026-11-14 dialog/popover assessment](../packages/cem-components/docs/dialog-contract.md#dialogpopover-assessment--2026-11-14)
retains this presentation matrix and records compiled-browser evidence, native
focus-return differences, completed close-policy compatibility and the canonical
scrim follow-up. It recommends shared focus fixes before changing dialog
declarations; top-layer popovers do not replace native modal containment.

A guarded task cannot promise veto of native auto/hint-popover hiding. Reject that combination; use a manual explicit-close surface or native dialog request lifecycle. Direct native forced close and dialog-method results are not retroactively vetoed. Manual-popover command-menu composition can request menu navigation/dismissal through the runtime, but is not a way to override browser auto-popover grouping rules.

Name precedence: compatible aria-labelledby, compatible aria-label, designated heading, label. Conflicting declarations diagnose rather than overwrite. Generated trigger text may name a menu but never silently becomes a task title. Tooltips preserve existing aria-describedby tokens and keep description content stable independently of visual materialization. Interactive tooltip content is invalid; use a task/preview profile.

CEM owners forward authored native autofocus, closedby, role, naming, and popover attributes only to their applicable native owner. Invalid combinations are reported. A static region must not claim aria-modal=true without actual modality.

## 7. Recursive menus

```html
<cem-menu trigger="Tools">
  <cem-action>Refresh</cem-action>
  <cem-menu trigger="Export">
    <cem-action>PDF</cem-action>
    <cem-menu trigger="Image">
      <cem-action>PNG</cem-action>
      <cem-action>JPEG</cem-action>
    </cem-menu>
  </cem-menu>
</cem-menu>
```

Root with local trigger defaults to popup presentation; without trigger/popup declaration it is persistent. An explicit compatible presentation overrides this default. Persistent horizontal command roots expose menubar semantics; vertical roots and popup children expose menu semantics with their declared orientation. A direct nested menu forms a submenu: its trigger belongs to parent navigation, its body owns child navigation. It needs a local trigger or explicit parent-item. Arbitrary descendant menus inside unrelated task content do not become submenus.

An independent child uses the native CEM-ML `@parent-item={#control}` relationship;
`parent-item="#export-control"` remains an explicit browser compatibility form. Parent control's menu must be unambiguous. Each item owns at most one submenu; cycles/multiple parents are invalid. The logical declaration supplies the relationship, not a second activation route. Keep descendants of a popup inside a modal dialog within that dialog's interactive DOM subtree.

Child defaults inherit boundary, direction, and hover timing. show-delay/hide-delay affect pointer interest only; keyboard activation has no delay. Touch activation remains explicit, not synthetic hover. Parent orientation supplies attachment. Opening closes sibling branches and descendants. Keyboard opening enters first enabled item, or last for explicit reverse-entry. Click opening enters first enabled item; hover opening never steals keyboard focus. Pointer/focus interests are tracked separately; a delayed pointer branch switch cannot invalidate a keyboard-active branch without an explicit transition. Pending timers cancel on dismissal; pointer travel across the trigger/panel gap preserves the branch.

Escape closes deepest child once to parent item; root Escape restores launcher. Tab leaves composite and dismisses transient branches without restoring over destination. Leaves use dismiss=chain/self/none; only accepted leaf activation dismisses, not arbitrary bubbled clicks. Chain closes transient ancestors while persistent root remains. Native auto-popover mode may inherently hide related descendants/siblings; dismiss=self/none cannot promise to defeat those browser rules.

Expanded submenu state uses aria-haspopup=menu/aria-expanded, not business aria-checked. Parent item enumeration excludes descendants owned by child menus. Disabled/hidden items do not activate; empty/all-disabled branches do not invent item focus stops. Menu navigation follows [APG menu/menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) and [menu-button entry](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), including orientation-specific opening and closing arrows.

## 8. Invocation, focus, and state

Capture source/context/logical origin before hiding ancestors. Menu-to-dialog handoff suppresses menu restoration and performs task focus once; dialog exit returns to stable root launcher/workflow destination, not hidden child item. Outside clicks/Tab preserve destination; Escape/cancel restore when valid. Keep browser restoration where correct, compensating only for exceptional handoffs.

focus-target=auto selects eligible authored autofocus first, then semantic target. A complex task may focus an internal heading with tabindex=-1; never add tabindex to native dialog itself. Explicit focus target must be connected/visible/enabled and inside surface; invalid target diagnoses and uses safe semantic fallback. A modal none override cannot prevent valid native focus entry. Named static modal entry follows [APG dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

return-focus=auto selects eligible invocation control, stable ancestor launcher, or declared workflow fallback. Do not invent focus on hidden controls or arbitrary body if none exists. Programmatic opening supplies a fallback when restoration matters. Pointer geometry is never a focus destination. When an authorized return target remains outside the visual viewport after focus restoration, reveal it using immediate nearest scrolling on both axes. This also applies when the browser already restored focus without scrolling. Do not scroll already-focused visible targets or a target whose focus handler redirected focus elsewhere; outside-focus and `return-focus=none` guards still take precedence.

An invocation contains transient source/control references, command, context key, native CEM context reference, input kind, logical parent, and return destination. These browser references are not portable data snapshots. Same-key re-show is idempotent; different-key open uses context-change. reject leaves existing task intact; replace explicitly permits rebinding according to the application's data/draft contract; request emits a cancelable context-change decision.

For request, cancellation rejects; synchronous non-cancellation accepts, matching normal cancelable-event semantics. An asynchronous decision must prevent the request and later reissue an explicit accepted replacement; silence/time passing is never asynchronous approval. Default reject protects tasks without requiring application-local UI handlers.

State machine:

```text
closed → preparing → open → closing → closed
             ↓         ↑
           closed    canceled close stays open
```

preparing may have no visible owner; closing may retain an exit animation after native hide. Actual visibility comes from :popover-open, native dialog.open, or inline region state, not animation phase. Failure returns to closed; launchers do not become expanded for invisible preparation.

Read-only public data-state=closed/preparing/open/closing exposes phase on participating CEM surface hosts; exact action controls expose derived ARIA. Not a writable state API. default-open initializes once per new instance and does not replay on rerender/resume. Models issue commands through generic declarative bindings, not mutate derived attributes.

Accepted re-show from a different source updates invoker/return destination and optional anchor; context changes still obey policy. Anchor must not silently move merely because another non-activating control observes open state. Tooltip interest and committed activation are separate causes; pointer leave cannot close an activated task.

## 9. Placement and native fitting

placement grammar: center or `<side> <align>`, side = block-start/block-end/inline-start/inline-end, align = start/center/end. Alignment follows the perpendicular logical axis. No physical aliases initially; inherited direction and writing mode determine mapping.

Defaults: root menu block-end start; vertical child inline-end start; horizontal menubar child block-end start; tooltip block-start center; task dialog center. Centered content has no required anchor. Attached content defaults invoker. Explicit pointer/selection uses geometry captured by invocation adapters; keyboard context-menu invocation derives owner geometry instead of stale pointer coordinates. Missing explicit pointer/selection geometry diagnoses and rejects opening.

fallback lists full placements in order. flip tries alternatives; shift moves within bounds; resize constrains inline/block size and allows appropriate internal scrolling. Oversized content resizes before final shift. hide is an explicit overflow concealment policy only for non-task/nonfocused transient presentation; it cannot report a successfully entered task that remains invisible.

Use native CSS anchors and position-try where their containing block expresses the requirement. For arbitrary container-boundary fitting of top-layer content, intersect measured boundary with visual viewport and use shared measured geometry when required. Observe relevant resize/scroll and visual viewport changes. Top-layer painting does not require DOM reparenting. CSS fitting details follow [CSS Anchor Positioning](https://drafts.csswg.org/css-anchor-position-1/).

Stable scoped owner identities prevent cross-anchoring repeated instances. Expose known actual placement through read-only data-placement on native owner using the same grammar; do not mutate preference. Arrows/animations are optional. Paint remains declaration-owned, using theme-owned CEM tokens; this design adds no component token defaults.

presentation=local does not provide top-layer clipping escape; presentation=inline does not imply floating geometry. Reject incompatible modes such as modal local presentation. Persistent nonmodal native show is local; top-layer nonmodal task requires popover presentation explicitly.

## 10. Materialization, teardown, and SSR

A designated direct template[slot=body] defaults materialize=retain. Eager children default eager. Explicit eager can materialize a template before interaction; dispose recreates it per session. retain/dispose without a template is invalid; do not implicitly destroy live authored children.

Keep target shell/native owner stable, mounting body only. Opening captures context/session identity, resolves materialization/resources, checks freshness, opens native owner, establishes semantic focus, and synchronizes actual state. Async preparation retains launcher focus and busy state; loading visual surfaces are deferred. Close during preparation invalidates the request; late results cannot reopen it.

Close ordering: request/cancel decision → native hide/close → actual-state/ARIA reconciliation → focus restoration/handoff → exit animation end → eligible body disposal. Nested sessions clean up first. Disconnect cleans active native owners and releases registries, listeners, observers, and resources. Disposal cannot silently lose form drafts; opting into dispose is explicit, and retained application draft state is separately owned.

Portable data/context/resources stay in native CEM lifecycle channels. Session metadata is runtime machinery, not a replacement DOM/JSON data store. Hydration retains semantic state and stable identities but never serializes live browser references. Reconnect resolves relationships and reads native state before acting. Modal resume needs a browser reopen transaction, not merely setting open (which is nonmodal).

No-script support requires eager pre-rendered native markup with IDs. SSR convenience lowering emits native relationships when the selected profile is natively expressible. Custom commands, unlowered local names, and lazy templates do not execute without runtime JavaScript. Essential tasks provide native eager or normal-link fallbacks. No component-authored JavaScript is distinct from no runtime JavaScript.

The shared implementation must respect the [durable CEM instance lifecycle](cem-element-lifecycle-principle.md) and [declarative UI boundary](declarative-ui-principle.md). Those constrain implementation ownership, not the design's semantic decomposition.

## 11. Events, cancellation, and native forms

| Event | Meaning | Cancelable |
| --- | --- | --- |
| cem-before-open | Participating request before preparation/opening | Yes when route can be intercepted |
| cem-open | Exact native owner became visible | No |
| cem-before-close | Policy-aware close request; native cancel bridge | Request paths only |
| cem-close | Exact owner became hidden/closed, with reason | No |
| cem-context-change | Different-key request under request policy | Yes |
| cem-interaction-error | Failed resolution/preparation/open | No |

Events bubble from the semantic surface provider, or native owner for wrapper-free enhanced composition. Resolution errors without a valid target bubble from the invoker provider instead. Local synchronous policy listeners receive request events before generic observation. A composition adopting another provider does not duplicate outcome events from its wrapper. The native source/control is included even when content is logically elsewhere.

Native events remain available. CEM observation never replays a command or fabricates cancelability where the browser provides none. Toggle coalescing must not delay actual-state/ARIA synchronization. Idempotent requests do not emit new open outcomes. If a native rapid transition cannot be observed independently, report the actual observed state rather than inventing intermediate events.

Metadata names: source, command, contextKey, reason, sessionId. Browser references are transient metadata only; richer native CEM data stays typed in its channel. Initial reasons: activate, escape, outside, tab, select, close-control, command, form, ancestor-close, anchor-lost, disconnect. Unknown native reason is native, not guessed. Dialog native returnValue may accompany form/close results; closing is not application save success.

Supported CEM close requests bridge native dialog cancel exactly once. Guards use shared declarative cancellation capabilities, not component/application-local listener workarounds. Forced native close and auto-popover hide are not promised vetoable. Every task must have an accessible keyboard/touch exit/completion route, even if close-label is omitted.

Native submit/reset controls retain form ownership, validation, and result behavior. Reject them as automatically wired popup launchers: validation-gated opening uses an accepted form event through generic declarative binding. method=dialog returns a native result without server persistence and does not hide popover-only dialog presentation. Async save-then-close orchestration is deferred; no rule says every submit closes.

## 12. Diagnostics

Use stable names with source location and related declarations:

- interaction-reference-missing, interaction-name-duplicate, interaction-reference-conflict.
- interaction-trigger-ambiguous, interaction-control-unsupported, interaction-surface-ambiguous.
- interaction-profile-conflict, interaction-command-incompatible, interaction-dual-route.
- interaction-submenu-cycle, interaction-submenu-parent-ambiguous.
- interaction-body-conflict, interaction-materialization-invalid.
- interaction-focus-target-invalid, interaction-return-focus-invalid,
  interaction-anchor-unavailable.
- interaction-context-rejected, interaction-open-failed.

For unresolved reference links, apply the scope schema's mandatory, warning,
or ignore disposition before emitting a missing-reference diagnostic. An
ignored unresolved relationship still cannot execute a surface command.

Do not silently change semantic kind, overwrite authored roles, or bind the first eligible descendant. Disable only an invalid surface-command relationship, preserving unrelated valid native form/link behavior. Generated invalid controls must not imply an operable popup. Unknown custom application commands are not automatically errors.

## 13. Acceptance matrix and delivery scope

All seven conveniences remain accepted: semantic inference; inherited submenu
context; invocation/focus-return capture; close affordance; template-retained
body; leaf dismissal; local names. The concrete reference input API and
local-name compatibility follow the adopted consumer mode above.

| Area | Required evidence |
| --- | --- |
| Native route | Commands/popover targets execute once; independent native HTML needs no wrappers |
| Convenience equivalence | Generated/slotted/external/local-name/descriptor forms resolve equivalent relationships |
| Menu hierarchy | Three levels, sibling replacement, disabled/empty children, deepest Escape, Tab, leaf policy |
| Focus relay | Menu-to-dialog enters once, restores stable launcher, preserves outside destination |
| Native dialogs | Modal inertness/containment; nonmodal persistence; popover visibility distinction; cancel versus force |
| Context | Same-key repeat; different-key reject/replace/request; repeated scope isolation |
| Body lifecycle | Retain identity; disposal ordering; preparation cancellation; stale-result rejection |
| Rerender/resume | Stable native owner; disconnect cleanup; no replay of default-open |
| Geometry | RTL/vertical writing, container bounds, pointer/selection, mobile viewport, lost anchors |
| Accessibility | Names on exact owner/control; independent checked/expanded values; stable tooltip description |
| Forms | Native validation/results; no accidental submit or implicit save |
| No script | Eager lowered native output; essential task fallback |

Implementation adds actionable fixture checklist items before creating fixtures, follows native tests-first when transformation semantics change, uses colocated component story plays, and runs appropriate Nx checks. This documentation task creates no fixtures and requires no implementation test runs.

Deferred: async service completion, loading/error visual slots, global shortcut/permission management, general rich preview profile, animated arrows, checkbox/radio authoring beyond generic selection capabilities. Existing API migration/compatibility needs a separate inventory and transition plan; it does not dictate this design.

## 14. Accepted decisions

Public names and contracts are accepted subject to the 2026-10-04 reference
revision and the 2026-10-07 adopted consumer API. Accepted defaults include persistent
nonmodal dialog, inherited scope relationships with explicit scope crossings,
body-template retention with disposal only when requested, and recursive
command menus without popup hosts. Bare CEM `#id` browser-tree lookup is
superseded; typed inputs and local-name compatibility follow the adopted consumer mode; additional provider capabilities remain
actionable follow-ups.

Future implementation must follow these names and contracts. Changes to the accepted design must be explicit document revisions rather than implementation-local deviations. Design acceptance remains distinct from implementing these APIs or changing currently shipped behavior. Standards sources define native behavior; CEM defaults and extra relationships are design decisions. Browser support must be checked against the supported version matrix before implementation, especially invoker commands, interest invokers, dialog closedby, and CSS anchors.
