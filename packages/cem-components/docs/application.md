# Virtual applications and orchestration

**Adopted design · 2026-11-27.** A `cem-application` owns an embeddable
application context. This design specifies insulation, downward grants, lifecycle,
and command orchestration. The two-editor Save As acceptance test covers one
runtime path in light DOM and iframe hosts. The general component, providers and
portability guarantees have their own [acceptance criteria](#acceptance-and-limits).
See the [command design](command.md) and [localization design](localization.md).

**Owner revision — virtual applications:** `cem-application` is an embeddable
microapplication boundary, with a native CEM context, downward container
authority, application management and portable-state goals. This revision
supersedes the earlier description as only a command/localization region.
Keyboard focus supplies the input owner. The manager selects its active child independently.

**Owner revision — insulation-first and guarded APIs, 2026-11-24:** each app
starts with a private admitted environment. Browser services are available to
CEM app code only through `cem-elements` guardrails; app code receives no
unrestricted browser API. This replaces the earlier inherited-by-default mode
and the suggestion that CEM-only virtualization necessarily requires a separate
browser realm. Applications reuse native scope syntax and implicit property
inheritance inside the admitted environment. Explicit bindings govern cross-app
access. The acceptance criteria use `embed-page` as the behavioral reference.

## Purpose

`cem-application` represents one virtual application. The top-level instance
matches the page; embedded instances start with their own context, storage and
logical URL and can explicitly inherit/share selected container-provided inputs.
The container can override an embedded app's context; an embedded app cannot
override its container or siblings. Inheritance is a choice of inputs, never
upward write authority.

Each instance also coordinates resource-backed commands and localization. A
menu item, toolbar action, command palette entry, keyboard
shortcut, or native-shell menu invokes the same stable command ID. The
application resolves a contextual handler, collects missing arguments when
necessary, and records a correlated outcome. A locale change replaces resource
presentations without changing command identity or executing commands again.

Application management follows MDI-style separation between a container manager
and managed children; it does not require draggable desktop windows. The virtual
application remains distinct from the existing compiled
`cem-application-declaration/1` artifact. It reuses native CEM context, resource
and checkpoint semantics instead of inventing a parallel application engine.

## Insulation and browser boundaries

Insulation is the default app contract, enforced where CEM elements expose
browser services. Every storage, location, network, document/DOM, event,
stylesheet and host-service operation must carry its admitted app context and
permissions. No direct `window`, native `Storage`, host DOM owner or equivalent
escape capability is given to CEM app code. The trusted generic runtime may use
native browser APIs internally; it must not leak that authority to consumers.

The runtime supplies app-local state, singleton services, logical globals and
unprefixed resource/storage names. These patterns are encouraged within the
app's environment: authors should not manually prefix keys or coordinate with
unrelated vendors to prevent host side effects. App-local globals mean values
owned by the admitted app execution context, not assignments to the host page's
`globalThis`. Components remain declarative under the existing UI principle.

This complete mediation makes CEM-only app virtualization possible without
wrapping native JavaScript globals or requiring a separate browser realm per
app. A named scope alone is insufficient: the generic capabilities must apply
its context at every effect and retained state/event boundary. Missing guardrails
refuse the operation rather than silently exposing an ambient browser API.

Insulation also supports independent dependency versions, singleton lifetimes,
tests, tenant/account state, save/clone, and pause/offload. Immutable source or
compiled resources can be reused without joining mutable execution state.
Isolation does not promise unlimited CPU/memory or an independent physical
process; execution budgets and shared-runtime ownership still apply.

App-private version support is an implementation requirement, not an existing
consequence of naming a scope. The current browser declaration contract has
document-global public-tag uniqueness and rejects incompatible definitions.
Add generic context-aware declaration/export routing, or use a suitable host
document boundary, before admitting conflicting app versions. Keep existing
collision checks; never silently reuse another app's incompatible constructor.
Do not expose raw `customElements` as a way around the private declaration
contract. [Current declaration boundary](../../../docs/cem-element-design.md).

### Iframe and embedded behavior parity

The same CEM microapplication must observe the same logical API behavior when
run in an iframe or embedded in a `cem-application` container, given equivalent
admitted settings/capabilities. Both deployments use CEM browser-service
guardrails. Switching placement must not change storage key visibility, named
scope sharing, logical navigation, resource lookup or command authority.
The actual DOM ancestry, browser origin and permission/activation constraints
still differ; adapters preserve the contract without inventing unavailable
browser permissions. Both deployments apply the same keyboard ownership rules.

An iframe on a different origin can add browser-enforced separation for a hybrid
CEM+JavaScript app. An ordinary same-origin iframe supplies a separate document
and JavaScript global but does not itself enforce the intended parent-DOM and
shared-storage boundary; the CEM application security layer is still required.
Additional sandbox origin restrictions are a separate browser policy, not a
substitute for app service virtualization.
[HTML iframe model](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-iframe-element),
[Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html).

For hybrid code, every app-visible service still needs the admitted facade;
unrestricted same-page JavaScript that can reach the host's native objects is
outside that profile. This is not permission to add JavaScript to production
`cem-components`. Cross-origin named-store and IndexedDB facades use explicit,
rights-limited grants over a message port. Parent overrides remain policy and
context inputs. The cross-origin application manager and command bridge still
need a transport contract.
[Cross-origin provider grant contract](../../../docs/cem-application-api-firewall-design.md#cross-origin-provider-grant-contract).

### Insulation parity reference: `embed-page`

Retain [EPA-WG/embed-page](https://github.com/EPA-WG/embed-page) as the concrete
insulation-parity reference. At reviewed commit
`dde611e450ef7d901df6054a6545250e0862af49`, both storage adapters prefix native
keys with `<EPA>{scopeIdentity}</EPA>`. Default instance identity is private;
`named` uses `name || id`; page/host/domain modes derive the identity from the
virtual location. Reads/writes/removals use the prefix, and enumeration/clearing
are scope-filtered. [Adapter](https://github.com/EPA-WG/embed-page/blob/dde611e450ef7d901df6054a6545250e0862af49/embed-page.js#L49-L97),
[prefix selection](https://github.com/EPA-WG/embed-page/blob/dde611e450ef7d901df6054a6545250e0862af49/embed-page.js#L455-L467).

Its [storage tests](https://github.com/EPA-WG/embed-page/blob/dde611e450ef7d901df6054a6545250e0862af49/demo/storage.html.test.js#L30-L67)
assert private local/session reads and writes, shared values and peer-only
notifications in named scopes, and unchanged host keys. This is existing
reference evidence, not a claim that CEM already implements the adapters or
that every edge case has been verified. CEM adopts the behavior at its element
capability boundary; it does not need the project's native-JavaScript wrappers.

## Native context and downward authority

An application's effective context is a native CEM context frame, represented at
the CEM AST/artifact boundary. CLI, native, WASM, browser and SSR must resolve
equivalent inputs identically. Application instance identity associates a frame
with its owner; it never replaces the native scope identity or authored source
bindings. See [context propagation](../../../docs/cem-ml-resource-lifecycle.md#context-tree-propagation)
and [native namespace scopes](../../../docs/cem-ml-stack-design.md).

| Context family | Inherited or app-owned inputs | Container authority |
| --- | --- | --- |
| Language/schema | Namespaces, default namespace, schema/content-type bindings, registered plugins and version pins | Supply child bindings/overrides within host registration and policy bounds |
| Resolution | Module/resource maps, source and resolver bases, accepted types, integrity and cache policy | Override permitted mappings or block them; no child can relax ancestor restrictions |
| Resources | Command definitions, message catalogs, assets, shortcut profiles and other typed values | Replace the entire resource set or specific declared values/fields |
| Environment | Requested languages, theme variations, formatting and accessibility preferences | Supply child settings/overrides; child settings affect only that child/subtree |
| Services | Storage, logical location/history, clipboard/network/host endpoints | Grant private, inherited or explicitly shared providers; revoke/rebind under a new context revision |
| Runtime | Budgets, lifecycle admission, scheduling priority, checkpoint/export policy and diagnostic boundaries | Manage descendants within enclosing host limits |

Every app starts from its declared context/defaults and private storage/location
providers. There is no ambient fallback to parent-app resources/services.
Standard browser/environment preferences remain available through an admitted
read-only provider. Ancestor policy ceilings and explicit container overrides
always apply; insulation cannot escape host authority.

Compose selected microapplication families through explicit native/scoped bindings supplied or
approved by the container. Declare whether each inherited input is a read-only
value, resource view or shared mutable service. The browser isolation preset
sets defaults for a bounded set of services. Each service still requires its own binding.
A binding to a shared store is a deliberate exception
to private storage, not accidental fallback. A child can propose a different
local module map/namespace set for its own frame; it cannot rewrite any ancestor
frame. The parent can approve, replace or restrict that proposal.

Container overrides are a separately owned input to the child frame. Their
provenance records the container and targeted child instance. A child cannot
forge that input or relabel its own values as container policy. Ancestors can
constrain or override a descendant's effective inputs; an intermediate app
cannot cancel an enclosing mandatory restriction. Parent ownership does not
automatically issue cross-scope node or DOM-placement grants: keep
[directed source/placement admission](../../../docs/cem-element-granted-placements-design.md).

<a id="scope-syntax-and-property-inheritance-primary-candidate"></a>

### Scope syntax and property inheritance

Reuse native CEM scope ownership and existing host-bound typed properties.
A `cem-application` instance owns a native context frame; it need not require
an extra anonymous wrapper, repeated explicit parent references or an authored
context-root ID. Anonymous typed scopes and schema/namespace properties retain
their existing meanings. A module-map `{scope @prefix=...}` is a URL-prefix
mapping entry, not an application group or a general insulation switch.

There is no general authored `inherit`/`inherited` flag in current CEM-ML.
Ordinary scope properties inherit implicitly when omitted; a local declaration
overrides within its scope, and scope exit restores the enclosing relationship.
The native code also distinguishes an omitted policy from an explicit default.
[Scope syntax](../../../docs/cem-ml-syntax.md#schema-scoping-a),
[policy representation](../../../packages/cem_ml/src/schema/reference_policy.rs).

For virtual apps, first establish the private admitted app environment, then
apply that native inheritance inside it. An omitted app property inherits the
effective value in this environment; it does not reopen ambient parent-app
lookup. Inheritance from another app is an explicit admitted binding, not a
change to native lexical rules. Explicit invalid/pending bindings remain
invalid/pending rather than falling back to inherited authority. Empty/reset
values keep their schema-defined meanings; no generic null/empty inheritance
sentinel is introduced here.

Keep source-document URI, resolution base and app location/history distinct.
The former two already have native context machinery. App location/storage
providers and their cross-app bindings are a generic consumer contract,
not new parser keywords. If undoing a local default later requires an explicit
inherit/reset marker, define its per-property schema semantics separately;
Existing scopes use implicit inheritance.

### Named groups and virtual sets

A named application scope can serve as a handle for a host-admitted native
environment/group. Its naming and lookup require a dedicated consumer, separate from
module-map prefix scopes and public named CSS membership. Resolve a local name
to an immutable admitted group/provider identity; matching strings alone never
authorize joining a vendor's environment.

| Virtual set | Private default | Explicit host-approved sharing |
| --- | --- | --- |
| Native context | App-owned bindings and source context | Selected schema/namespace/default-resource inputs |
| Execution state | App-local globals, evaluated modules and singleton instances | Deliberate trusted execution/service group with defined lifetime |
| Modules/resources | App's admitted resolution context | Immutable code/compiled artifact/catalog reuse without shared mutable evaluation state |
| Storage | App-private local/session partitions | Selected named store with separate read/write/subscribe rights |
| Location/history | App-private navigation provider | Container-selected route projection or shared navigation service |
| Environment | Read-only browser/host preference inputs | Selected container locale/theme settings |
| Host capabilities | Only declared admitted endpoints | Specific command/network/clipboard/service grants |

Common-vendor apps can share selected sets while keeping other sets private.
Vendor/package identity, user/tenant context and group membership are checked by
the container; self-declared vendor strings, CDN origin, DOM ancestry or a group
name do not supply permission. Joining a shared execution group is stronger than
sharing a resource map or store. A member cannot erase group state or retire
shared physical owners on close while peers remain. Parent restrictions remain
effective across all groups, and revocation advances admission epochs.

Browser same-origin policy is an enforcement input, not the grouping algorithm.
Same-origin apps may have distinct CEM sets; different-origin frames may share a
narrow provider through an admitted bridge. CEM does not relax browser-origin
rules to implement named sharing or infer vendor trust from an origin match.

### Browser isolation policy

An embedded app starts private. Use one preset on the app. Bare `@private` and
`@shared` abbreviate `@isolation=private` and `@isolation=shared`. A single
direct `browser-policy` child can override the preset per browser service.
The preset covers `location`, `local-storage` and `session-storage`.
Adding a browser capability requires a separate admission decision.

```cem-ml
{cem-application @id=notes @private |
    {browser-policy @scope=workspace @location=shared}
}
{cem-application @id=review @shared |
    {browser-policy @scope=workspace @session-storage=private}
}
```

The first app asks to follow the workspace route and keeps both kinds of draft
storage private. The second asks for the container’s exported workspace
services and always uses its own session storage. The container may give the
reviewer a read-only view of the same logical route. The app’s `id` continues
to identify its private partition when the container changes the export.

| Requested binding | Result |
| --- | --- |
| Private, including a per-service private override | Use the app’s own provider even if the container offers that service. |
| Shared preset, service omitted | Use the recipient’s approved export for that family when present. A family never exported to that recipient starts private. |
| Explicit per-service shared override | Require the approved export. An absent binding denies the operation. |
| Previously shared service withdrawn or omitted in a replacement grant | Refuse further access through the old view. A new lookup requires a current export. |
| Undecorated single outer page app | Preserve its page location projection. Explicit private isolation selects a virtual route even at the root. |

`browser-policy @scope` selects a **recipient-local export name**.
Omitting it selects the immediate container’s explicitly granted default for
this recipient. A named request requires that exact alias. Declaring a scope
under a private preset grants nothing on its own. The module-map prefix,
component CSS membership and the alias on a `store-binding` keep their existing
lookup rules. The same vendor, origin or alias on a sibling creates no grant.

The trusted container binds its immutable group ID to a mounted direct child
with `grantCemApplicationBrowserServices(container, child, grant)`. These two
calls give different rights on the same route and partition:

```js
const group = { scope: 'workspace', groupId: 'project-17' };
grantCemApplicationBrowserServices(shell, notes, {
    ...group, location: 'read-write'
});
const reviewer = grantCemApplicationBrowserServices(shell, review, {
    ...group, location: 'read', 'local-storage': 'read'
});
reviewer.revoke();
```

The browser adapter admits `read` (read and observe) and `read-write` (also
navigate, or set/remove keys). Group storage exposes the synchronous keyed
Web Storage interface. Key and operation filters in `browser-policy` can
narrow it. Named stores provide write-only access and versioned concurrent
writes. Both interfaces can coexist on one app. Each browser group has its own
logical route and local/session key spaces under the issuing app. Host account
and browser storage boundaries still apply. The group ID remains stable across
an alias change. Local storage persists across page sessions, session storage
follows the tab and a logical route lasts for the mounted issuer.

Replacing or revoking an export fences retained handles and their future
notifications. Already delivered values remain known to the recipient. A host
can remount the affected view to show the new binding immediately. A nested
container can issue its own groups to its children or explicitly forward a
live upstream group to a direct child. Set a per-service `delegate` ceiling
on the incoming grant to allow forwarding.

```js
const upstream = grantCemApplicationBrowserServices(shell, editor, {
    scope: 'workspace',
    groupId: 'project-17',
    location: 'read-write',
    'local-storage': 'read-write',
    delegate: { location: 'read', 'local-storage': 'read' }
});
const previewGrant = delegateCemApplicationBrowserServices(editor, preview, {
    scope: 'preview',
    location: 'read',
    'local-storage': 'read'
});
upstream.revoke(); // The preview grant is also revoked.
```

Each hop selects rights within its incoming ceiling. Omitting a service from
`delegate` gives the recipient use only. A forwarding call can include a
smaller `delegate` ceiling for a further hop. The downstream scope is the
recipient's alias for the original provider. Storage operations must match the
original export, the forwarders' filters and exports, and the recipient's
filters. Replacing an upstream grant revokes its descendants. The host
issues fresh downstream grants explicitly.

**Implementation status.** The browser runtime reads the declaration once at
app admission. Set it before mounting resource consumers. Multiple presets,
duplicate policy children, unknown service declarations and invalid values
fail admission. Use a new app instance for a different authored policy.
Host grants can change during a mount. Cookie jars, IndexedDB, Cache Storage
and network access use their own grants. IndexedDB forwarding pins the
original provider and native generation. Cross-origin named-store and IndexedDB
grants follow the provider adapter contract. A raw script in a same-origin
document retains the browser authority of that document.
[Provider adapter contract](../../../docs/cem-application-api-firewall-design.md#cross-origin-provider-grant-contract).

Exercise the profiles, overrides, denied requests and replacement grants in
the [interactive application example](../../../examples/web/cem-application/index.html).

For API-specific resource masks, operation rights, delegation, redirection and
revocation, apply the [API firewall design](../../../docs/cem-application-api-firewall-design.md).

### Resolution and resource overrides

Use existing native lookup rules, not a universal new merge algorithm. Non-CSS
module resolution already lets outer mappings override inner defaults. CSS
resolution intentionally selects the closest applicable mapping, while retaining
all ancestor blocks and resource restrictions. App insulation controls which
default frames/providers are supplied; it does not reverse these resolver rules.
To enforce a container-selected CSS resource, construct the admitted child map
accordingly or reject incompatible configuration; do not patch a browser import
map or silently change native precedence.
[Scoped map contracts](../../../docs/scoped-css-module-maps.md#existing-boundaries).

Namespace changes remain lexical and downward: they affect subsequent uses in
their scope, not expanded names already resolved or bindings in a parent. A
container namespace override seeds/validates the child's context before
evaluation. A required binding conflicts with a disallowed child redeclaration
by producing a diagnostic, not by retroactively reinterpreting retained nodes.

Application resources follow this same context pattern. Container-owned
overrides may replace all resources, one resource, or schema-declared fields,
for example only a command's name and help. Missing fields use the admitted
underlying resource; explicit empty/removal values follow that field's schema.
Whole-message/plural units and executable/schema-bearing values are atomic unless
their schema explicitly defines a safe field overlay. Revalidate the effective
resource before publishing it. In the manifest, a `resources` container groups
entries with shared qualifiers such as language. Semantic changes to handlers
or schemas require separate context authority.

Resolve semantic definitions/overrides before localization. A presentation-only
override leaves the command's semantic revision unchanged; replacing its schema
or endpoint creates a new semantic revision and fences pending invocations.
Keep source and override provenance, context/grant identity and all relevant
revisions in cache/publication keys. Child-local edits never mutate a shared
parent tree. Use native retained values and references, not a deep-merged
JavaScript catalog or a second format-specific evaluator.

Per-app CEM module maps are native resolver state. Browser JavaScript import maps
operate at the document/global boundary with their own merge constraints; they
are not a mechanism for installing arbitrary subtree environments.
[HTML import maps](https://html.spec.whatwg.org/multipage/webappapis.html#import-maps).

### Storage and URL providers

The top-level app normally binds its location provider to page navigation and
its storage provider to a page/application partition. Every embedded child gets
an independent logical URL/history and stable storage partition by default.
A child can explicitly share a provider or receive a scoped projection supplied
by the parent.
Make those relationships explicit rather than sharing through DOM ancestry.

Keep source-document URI, resource resolver base and logical app route URL
distinct. Child navigation changes its own logical location; only the container
decides whether/how that location projects into the page URL/history, including
Back/Forward. Shared navigation requests still pass the container's coordinator;
children do not directly write `window.location` or global history.
[HTML location/history](https://html.spec.whatwg.org/multipage/nav-history-apis.html).

Every CEM-managed storage/location reader and writer must resolve through the
effective provider, including subscriptions, forms, resource loaders and host
services. Missing or denied private providers fail explicitly, without falling
back to ambient origin storage/page location. Private partitions are keyed by
stable provider/instance identity; explicitly named storage scopes resolve to
stable admitted store identities. Manager names and localized titles are aliases,
not an implicit instruction to select/move the app's persisted keys.
Each other browser service, including cookies, IndexedDB and network credentials,
requires its own admitted adapter/policy; Web Storage prefixing does not define
their semantics automatically. Native origin ownership remains a browser fact;
apps see their granted logical providers, not ambient native objects.

The browser runtime binds private storage to each mounted `cem-application`. A host
service obtains its key space with `getCemApplicationStorage(app)` for local storage
or `getCemApplicationStorage(app, 'session')` for session storage. Both expose
`getItem`, `setItem`, `removeItem` and per-key subscriptions. The binding is available
before any `cem-element` is registered. A declarative `local-storage` control uses
the same application service. A detached or replaced owner loses access through its old handle.

A private session combines the top-level page’s session storage with the app’s
container path. Reloading the page or just its same-origin editor frame recovers
that editor’s draft. Independent tabs start empty. An opener-created tab receives
an initial copy and then owns its subsequent edits and removals. Withdrawing
the page’s session provider also withdraws access for embedded apps.
[HTML page sessions](https://html.spec.whatwg.org/multipage/document-sequences.html#creating-a-new-top-level-traversable)

Embedded `location-element` reads, writes and live subscriptions use an instance-local
URL, initially based on the document address with query and fragment removed. The
sole top-level page app uses browser navigation. Same-origin iframe bindings resolve the
enclosing app through the embedding frame. [Browser verification](../../../docs/todo.md#cem-application-acceptance)

### Private persistence namespaces

Before opening storage, a database or a cookie jar, the container manager
resolves the child's persistence namespace in the host's stable workspace or
page scope. Each logical application in the path contributes one tagged segment.

| Child in its immediate container | Segment and restoration rule |
| --- | --- |
| Has an authored ID | Use the container-local ID. `left/editor` and `right/editor` can both use `editor`. A reordering within either container preserves its named binding. Reject duplicate local IDs before attaching an ambiguous mount to persisted data. |
| Anonymous | Use the admitted app URL's canonical origin (scheme, host and effective port) and its one-based position among anonymous direct application children of that origin. Under `left`, the first such editor has the segment `(https://notes.example, 1)`. Freeze the origin at admission. |
| Anonymous with an opaque or unavailable origin | Use a stable source identity supplied by the host, or allocate an ephemeral partition. The serialized origin `null` cannot identify a durable partition. |

SSR and hydration count the same declared app slots, including lazy features.
Layout wrappers, projection, named siblings and activation order do not change
the anonymous count. Two indistinguishable anonymous editors that swap order
across reloads recover the drafts of their respective **slots**. Give editors
local IDs when drafts must follow particular editors through reorder. A named
descendant of an anonymous app still depends on its ancestor's slot. Live
instances keep their bindings through layout changes and in-app navigation.

The provider maps the host/account or tenant boundary, container path and child
segment to a private namespace through a registry or an unambiguous versioned
tuple encoding. It checks the admitted app definition and vendor/security context
before reattachment. A detectable mismatch leaves the previous partition
unclaimed. The manager's generated name, native DOM ID and runtime generation
are separate identities. Rendering a local app ID into light DOM must preserve
native HTML ID uniqueness. Changing the authored ID or logical container changes
lookup on the next mount. Moving existing data requires explicit host migration.
[HTML ID](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute)

Each admitted provider applies this namespace to its own operations. Local and
session storage scope every logical key. Database open, list, upgrade and delete
use app-local database names. A virtual cookie jar scopes cookie names. For
HTTP cookies, the host also needs an admitted request/response adapter or an
appropriately isolated browser context to control which cookies the browser
sends and accepts. [HTTP cookie processing](https://httpwg.org/specs/rfc6265.html#section-5.4)

### Local/session storage virtualization

Apply automatic partitioning inside the generic CEM storage capabilities. App
declarations use ordinary keys such as `settings` or `draft`; no manual prefix
or native API wrapper is required. The adapter selects the app-private or
explicit named-scope store and maps each logical key into its backing keyspace.
The same contract applies to local and session storage, with their different
persistence/session lifetimes preserved.

For private stores use the [private persistence namespace](#private-persistence-namespaces).
For shared stores resolve the local alias to the host-granted immutable store
ID. Include provider, storage kind and applicable host/user/session boundaries
in the binding. Apply key encoding inside the adapter, including imports,
exports and checkpointed writes.

| Operation | Required virtualized behavior |
| --- | --- |
| Read/write/remove | Translate every key exactly once; preserve empty keys/values and explicit missing values under the public storage contract |
| Enumerate/count | Include only readable logical keys within the admitted partition |
| Clear | Require whole-partition write authority and remove only that partition’s keys |
| Notifications | Deliver only admitted same-partition changes; expose logical key, correct old/new values and a scoped storage identity, never a raw native `storageArea` |
| Lifecycle | Validate instance/provider identity and admission epoch; paused/offline apps receive no delivery and restart reconciles current state without replay |
| Rebind/revoke | Detach old subscriptions and invalidate pending writes; do not silently migrate data or keep access through stale handles |
| Save/load/clone | Export only permitted partition state; restore after admission; clone private state into a fresh partition unless explicit shared-store grants say otherwise |

### Shared storage access and commit order

The host grants each app read and write rights over a whole store or a set of
keys. A child can narrow its binding. Expanding a grant requires the host.

| Access over granted keys | Permitted operations |
| --- | --- |
| Read-only (`read=true`, `write=false`) | Read committed values and enumerate readable keys. Reject set, conditional update, remove and clear, including attempted no-ops. |
| Read/write (`read=true`, `write=true`) | Read, set, conditionally update and remove granted keys. Clearing requires write authority over the whole partition. |
| Write-only (`read=false`, `write=true`) | Unconditionally set or remove granted keys. Successful calls resolve to `undefined` for inserts, replacements, removals and no-ops. |

For named browser stores, the trusted host calls
`grantCemApplicationSharedStore(owner, recipient, grant)` from `@epa-wg/cem-elements`.
Both arguments are mounted `cem-application` boundaries. The owner's admitted
path, `storeId` and storage kind identify the partition. The default
`kind: 'local'` uses durable IndexedDB. Pass `kind: 'session'` for the top-level
page's session storage. The recipient resolves its local `scope` to the same
asynchronous API for either kind. Each mounted recipient needs a fresh grant
after reload or when opened in another tab.

For a session grant, the issuer serializes operations from its recipients, including
those in same-origin frames. A single session-storage write commits the partition's
values and versions together. Reloading the tab recovers both. An independent tab
starts empty. A tab opened with an opener can receive the browser's initial
snapshot. Each tab's subsequent writes and clears affect only its own copy.
[HTML page sessions](https://html.spec.whatwg.org/multipage/document-sequences.html#creating-a-new-top-level-traversable)

```js
const grant = { storeId: 'store-17', scope: 'preferences', keys: ['lastContentType'], read: true };
const editorGrant = grantCemApplicationSharedStore(shell, editor, { ...grant, write: true });
const previewGrant = grantCemApplicationSharedStore(shell, preview, { ...grant, write: false, subscribe: true });

const preferences = getCemApplicationSharedStore(editor, 'preferences');
const previewPreferences = getCemApplicationSharedStore(preview, 'preferences');
const stop = await previewPreferences.subscribe(change => updateFormatPreview(change));
const { version } = await preferences.read('lastContentType');
await preferences.setItem('lastContentType', 'text/markdown', version);

function releaseStoreGrants() {
    stop();
    previewGrant.revoke();
    editorGrant.revoke();
}
```

Omit `keys` to grant access to the whole store. A denied operation rejects
with `NotAllowedError`. For a write-only handle this includes `getItem`, `read`,
`keys`, `clear` and either mutation with an expected version. The runtime
checks those permissions before contacting the provider. With read/write
access, a stale expected version rejects with `ConstraintError`.
Reissuing a scope replaces the previous grant. Operations on the retired
handle reject with `InvalidStateError`, and its revoker cannot withdraw the
replacement. An enclosing app can replace a descendant's grant. A descendant
cannot replace an ancestor-issued grant on the same recipient and scope.

A subscription requires both `read: true` and `subscribe: true`. Await
`store.subscribe(listener)` to establish a baseline for future commits. It
returns an idempotent unsubscribe function. Each notification contains the
recipient's local `scope`, its `type` (`set`, `remove`, `clear` or `invalidate`),
and `key`, `oldValue` and `newValue`. A clear affecting any readable key
produces one event with all three fields set to `null`. The runtime skips hidden
keys, unchanged values, failed writes and the writing app’s own mutations,
including across its aliases. Revoking or replacing the grant also stops
queued callbacks. A replacement subscription establishes a fresh baseline.

Durable stores upgrade existing entries in place. IndexedDB commits the change
and its journal entry atomically and retains the last 64 mutations, including
their old and new values. Cross-tab wake-ups carry no values. A subscriber
reads the journal in commit order and periodically checks for missed wake-ups.
If it falls behind the retained history or returns from the back-forward cache,
it receives an `invalidate` event with a current `snapshot` of readable
`[key, value]` pairs before incremental delivery resumes. Session stores
publish from the page's commit queue. An external native clear in that page
session also triggers a scoped snapshot.

For private and shared stores, the provider orders mutations within each
partition at commit across all participating tabs and frames. Check the grant,
binding epoch and any expected key version in the same transaction or serialized
operation as set, remove or clear. Publish only after commit. The last committed
unconditional write wins. A quota failure, denial, conflict or no-op leaves the
mutation revision unchanged.

For a read-dependent edit, a read/write caller can submit the opaque key version
it read. Compare and update atomically. A stale version returns a conflict so
the caller can re-read and decide whether to merge. A token distinguishes
deletion and recreation of that key and a nonempty clear, even when the value
later looks identical. It is scoped to the store and key.

If tab A clears a nonempty partition and tab B sets `lastContentType` to
`text/markdown`, a clear followed by an unconditional set leaves Markdown
present. The reverse commit order leaves the partition empty. A conditional
set with a pre-clear token conflicts if the clear commits first. Both editors
keep their private drafts.

A prefix scopes names. Atomic clear and conditional writes also need a provider
that coordinates every writer, such as overlapping IndexedDB read/write
transactions or a serializing host service. If the adapter cannot provide that
contract, report the binding unavailable. Native Web Storage alone supplies no
cross-process locking guarantee. [HTML Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html#introduction) · [IndexedDB transaction scheduling](https://www.w3.org/TR/IndexedDB-3/#transaction-scheduling)

Deliver permitted changes in commit order, applying current grants at delivery.
Deduplicate by commit identity. Send a scoped invalidation when values or keys
would disclose inaccessible state. On a gap or reconnect, read the current
authorized snapshot before resuming observation. A revoked or rebound grant
fences queued writes and deliveries. Suppress duplicate outward storage events
to the writing app and suppress no-op mutation events. This does not suppress dependency coherence: update the
originating binding and refresh all other local readers of the same logical key
inside that app, even though no writer-self storage event is emitted. A successful clear
of a nonempty logical partition emits one scoped clear notification with null
key/old/new values; clearing an empty partition emits no mutation event. Native
external clear events with a null key invalidate/reconcile affected subscribed
partitions rather than being dropped or exposing all origin keys. Correlate
backing mutations and bridge notifications to prevent duplicate/looped delivery.
Same-document peers need runtime notifications because native storage events
alone do not deliver that interaction.

Bind session storage to the admitted page/session provider as well as the app or
named partition. Preserve reload behavior within that session and distinguish
it from durable local storage. Loading/cloning in a new session reacquires its
session provider; it must not silently upgrade session data into durable storage.
Local cross-tab and session-only delivery retain their distinct boundaries.
Quota/denial and backing-provider loss are explicit diagnostics. Native external
changes use the same filtering as same-document peer changes; no app obtains
unrelated physical key names. The provider transport must preserve the commit
and notification rules across every surface sharing that partition.

An iframe adapter can use an admitted message/host service when its native store
is unavailable or in another origin. It must preserve the logical operation,
partition and notification contract, not fall back to a wider native store.
Equivalent logical scopes share data only through the configured provider; the
same frame URL or readable scope name alone is not enough. Browser-denied storage
is reported through the declared unavailable/failure contract unless a permitted
provider supplies the service.

The `embed-page` parity suite is the starting behavioral reference, not a list of
edge cases already passed in CEM. Add acceptance for count/enumeration, empty
keys, remove/clear, old/new values, writer/no-op suppression, scope collisions,
cross-tab/session lifetimes, denied stores, epoch fences and rebind/rename/clone.

## Ownership

| Owner | Responsibility |
| --- | --- |
| `cem-application` declaration in `cem-components` | Declarative composition, resource/context bindings and application status projection; no production JavaScript |
| Generic capabilities in `cem-elements` | Native-context binding, application manager, service providers, registry subscription, command routing, invocation correlation, shortcut matching, parameter-form coordination and teardown |
| Native CEM-ML/import/resource layers | Typed resource trees, resource references, schema validation, locale selection inputs, provenance and lifecycle revisions |
| Command handler component | Context-specific eligibility, execution and result; stable domain target identity |
| Native `dialog` through `cem-dialog` | Modality, form controls, validation, focus and surface lifecycle |
| Host service adapter | Clipboard, file picker, persistence, native shell notifications and other admitted non-UI services |
| Application data | Document contents, selection, dirty state, authorization and undo history |
| Container application manager | Child registry, admitted downward overrides, lifecycle gates, active-child reference, scheduling and save/load/clone/offload transactions |

Follow the [declarative UI principle](../../../docs/declarative-ui-principle.md):
missing generic capabilities must be added to `cem-elements` before component
UI work. The runtime must use generic provider contracts, without branching on
`cem-application` or editor tag names. Trusted host adapters may implement non-UI
services behind admitted runtime interfaces; this does not authorize app scripts
to bypass provider bindings with direct browser globals. Neither those adapters
nor hybrid app code may manufacture competing component UI, attach app-local
UI behavior, or implement a separate dialog controller.

## Application surface

These names are design inputs, not current attributes. Structured inputs are
native CEM values/references, never JSON text hidden in an attribute.

| Input | Meaning |
| --- | --- |
| Application definition reference | Stable component/application resource identity and declared native context/defaults; not an instance name |
| Native context bindings | Typed module maps, namespace/schema frames, services and policy; use native context vocabulary rather than new string-encoded maps |
| Container-owned context overrides | Admitted parent input targeting this instance; replace all or selected context/resource values; not child-writable policy |
| Authored application ID | Optional, unique within the immediate logical container. Omission selects the anonymous persistence slot. |
| `instance-name` | Optional readable manager alias, generated on first admission if omitted |
| `resources` | Typed reference to an admitted application resource set containing semantic command definitions and locale manifests |
| `locale` | `auto` by default, or an explicit BCP 47 UI language tag; not an operating-system locale setter |
| `fallback-locale` | Application default language, required to exist in the resource manifest |
| `format-locale` | Optional number/date locale. Without an explicit setting, standalone values follow the UI locale and message arguments follow their resolved message language. See [per-message language and formatting](localization.md#per-message-language-and-formatting). |
| `shortcut-profile` | Admitted platform profile; host-provided when available, otherwise an explicit web profile |
| Theme preference | Automatic environment matching or explicit app setting through existing CEM theme vocabulary; no new token family |
| Storage/location bindings | Typed inherited, private or container-supplied providers; logical URL is not necessarily the address bar |
| Named virtual-set bindings | Typed admitted group/store/service identities; names are scoped handles, not permission to join |
| `command-context` | Optional typed reference to the initial content context; otherwise learned from focus |
| Default slot | Application contents, retaining native landmarks and component ownership |

Derived state includes requested languages, effective UI locale, format locale,
direction, context/resource/shortcut generations, lifecycle state, scheduling
class, instance identity, manager-selected active-child reference, content
context and bounded invocation summaries. Publish it in the application's durable data
island through ordinary native resource/slice/event channels. It is queryable
state, not a second JavaScript document model or a new island topology.

`cem-application` does **not** automatically set `role="application"`. Keep
normal document navigation and native landmarks. An application name can label
an appropriate region without forcing assistive technologies into a special
keyboard mode.

## Application boundary and lifecycle

The nearest application owns an invocation and its contextual state. Nested apps
can inherit resource/context inputs, but remain distinct execution and management
owners. Raw key/command execution stops at the app boundary; no unhandled child
command automatically executes in the container. Explicit export/service bridges
are described in [command.md](command.md#commands-across-application-boundaries).
Resource inheritance alone grants neither execution nor upward context writes.

1. On first admission, allocate stable instance identity/name and register with
   the parent manager (or page host for the root). Construct the effective native
   context under existing scopes/grants. Validate the manifest and the command
   definitions, resources and providers required by the initial view.
2. Display the admitted initial view. SSR supplies ready-to-display UI on first
   paint. A client-only mount can publish its first ready view under the same
   rules. Remaining features load independently as needed. The manager's
   activation and close controls remain available during preparation.
3. Register generic handler/context providers and subscribe to their state.
   Multiple instances of an editor may handle the same command ID.
4. Register one coordinated dispatch boundary through the shared runtime.
   Management, business-command and lifecycle admission are separate. Key
   dispatch for a running app starts at the focused control or surface.
   The manager changes selection through its own activation operation.
5. On context, resource, permission or host-profile changes, invalidate only the
   affected eligibility/presentation snapshots. Unrelated renders do not reset
   focus or drafts.
6. On disconnection, release listeners, provider registrations, native value
   owners and observers; abort pending preparation and dialogs. Fence late
   results from publishing to a replacement application instance. An already
   committed host side effect cannot be rolled back merely by disconnecting.

Resource loading uses the
[common lifecycle](../../../docs/cem-ml-resource-lifecycle.md), including failed
and superseded revisions. No second loading state machine is introduced for
localized resources. The
[durable data-island contract](../../../docs/cem-element-lifecycle-principle.md)
continues to own rendering, resume and native value retention.

### First display and lazy features

The server renders the actual initial view, including its accessible names,
language, direction and required styles. A user can read that view with client
hydration delayed. For example, an editor can show the document title and text
while the optional export panel, its form and its catalog are still unloaded.
Use a local loading state where the user is waiting for that feature. A host
placeholder is appropriate when there is no admitted first view to display.

The embedding host supplies the child's effective context. Before SSR emits
markup, or a browser renderer creates elements or sets effect-bearing attributes,
the generic runtime checks the dependencies of the output it is about to publish.

| Output | What must be ready |
| --- | --- |
| Resource URLs, including images and stylesheet dependencies | The child's resolver and resource policy admit the actual destination and load. |
| Links, form submissions, downloads and command controls | The child has an admitted way to perform the action. If it depends on a client provider, emit a passive presentation or a disabled control with no ambient action until the provider is ready. |
| ID references | Bind local references to unique placements in the child's view. Cross-owner references require the existing directed source and placement grants. Publish mutually dependent placements together. |
| Custom-element tags | Verify compatibility with the target document's registration before exposing markup that could create or upgrade the element. Defer an unverifiable tag or use an admitted separate document. |

Apply these checks to initial output, lazy features and subsequent changes.
A declaration awaiting admission stays in the native CEM tree or an inert
template. On a client-only mount, the host must supply unadmitted child markup
in that form before the browser can interpret it as live content.
Dependencies shared across owners follow their existing joint
publication rules. Independent ready content can display immediately.
The same ownership rules apply in light DOM and iframe hosts, with hybrid code
subject to the [iframe boundary](#iframe-and-embedded-behavior-parity).

Hydration adopts the displayed owners, preserves focus and supported native
edits, and obtains current client grants before attaching handlers or enabling
effects. Serialized identities help locate those owners. A stale or denied
feature remains unavailable, and already admitted siblings remain usable.
A late completion after pause, rebind or disposal is discarded under the
existing admission epoch. Loading a handler never replays an earlier gesture.
See [SSR adoption](../../../docs/cem-element-lifecycle-principle.md#native-cli-island-adoption),
[placement publication](../../../docs/cem-element-granted-placements-design.md#readiness-and-publication)
and the [declaration registry](../../../docs/cem-element-design.md#declaration-registry-and-name-contract).

## Focus and command context

Maintain separate **DOM focus**, **content command context**, **invoker**, and
**return-focus destination**. They are frequently different elements.

### Keyboard ownership across apps

Each keystroke belongs to the focused control or surface. Its registered
logical context supplies the default target for a content command. The
manager's active-child selection controls scheduling and supplies a target
for actions explicitly bound to that selection. Focus alone leaves it intact.

| With A selected and focus in B | Input and command recipient |
| --- | --- |
| Typing, composition, native Copy or Undo | B's focused control handles native editing. |
| Ordinary Save shortcut | Resolve Save once in B's logical context. If B cannot handle it, preserve the native default. |
| Host File menu opened from B | Capture B before entering the menu. The menu handles arrows, typeahead and Escape. Contextual Save targets B's exported endpoint. An action explicitly bound to the selected child captures A. Each action uses its pinned target for its label, eligibility and execution. |
| Manager shortcut such as `app.next` | An explicitly installed binding in the focused scope submits one semantic request to the manager after control handling. The manager switches from its selected child in its declared order. Resolve binding conflicts at installation. |
| Nonmodal form | The focused field owns editing. Accepted submit resumes the invocation pinned to the form. Focus can move elsewhere while its draft stays open. |

A focused frame handles input locally and passes only the admitted semantic
request or context across its bridge. A physical ancestor observing a key has
no incidental command rights. With focus outside participating content, or a
stale or stopped target, the selected app receives no fallback dispatch. Respect
browser-reserved keys, IME composition and the actual scope of a modal surface.
See the [logical route](command.md#logical-command-route-and-permissions)
and [shortcut dispatch](command.md#shortcut-dispatch).

### Retaining the content target

When an editor owns focus, it becomes that app's content command context. Before focus
enters command chrome, such as a toolbar, menu or command palette, capture that
context in the interaction session. Opening a parameter dialog retains the
same target and invocation ID. Focusing the dialog must not replace the pending
Save As target with the dialog's form or an unrelated editor.

A context-menu session captures the context under the pointer or keyboard
invocation, which may differ from the last focused editor. That explicit context
has priority for that session. An explicitly supplied `command-context` uses the
existing typed reference/placement validation; it is not a CSS selector. Add it
to the reference consumer only as part of the future implementation.

For an ordinary shortcut, use current content focus. For command chrome, use its
captured content origin. For an application-scoped command with no content
origin, the application itself is the route origin. A focused native text field
within a parameter dialog gets normal editing commands; only the already
pending invocation retains its earlier target. The parameter form is nonmodal.
Users can focus another editor or switch apps while the draft remains open.

Provider identity and domain context are retained, rather than a translated
label, list index, or arbitrary descendant of the generated DOM. Validate that
the target remains connected, admitted and bound to the same document before
execution. Target loss cancels the request; it never silently saves whichever
document later receives focus. Cross-document/iframe routing requires an
explicit host bridge; DOM bubbling cannot cross a browsing context.

## Application manager and MDI conventions

Each container manages its direct children through a registry containing stable
instance IDs, names/titles, definition/context revisions, lifecycle state,
capabilities, dirty/checkpoint status and an optional `activeInstanceId`.
The page host manages the root app. A child cannot enumerate or manage unrelated
apps merely because their DOM nodes are visible. An ancestor delegates management
through admitted endpoints rather than treating a descendant ID as authority.

Borrow the MDI distinction between a frame manager and an active child, not the
assumption that each app is a native window. A manager has at most one selected
active direct child; nested managers can form an active ancestry path. Selection
does not imply exclusive visibility or exclusive execution: other running apps
remain lower priority. The manager/chrome remains able to start or close an app
whose own processing is stopped.
[Windows MDI](https://learn.microsoft.com/en-us/windows/win32/winmsg/about-the-multiple-document-interface).

| Management command | Meaning |
| --- | --- |
| `app.activate` | Select an admitted child by instance ID; start/load it first when necessary, then commit activation only on success |
| `app.next`, `app.previous` | Select the next/previous eligible direct child in the manager's declared stable order; skip closed/unavailable children and do nothing if none exists |
| `app.start` | Admit/start or resume a selected instance without implicitly replaying commands or claiming keyboard focus |
| `app.pause` | Request a coherent stop of business processing; managed transition, not immediate listener removal |
| `app.close` | Close the target instance with declared dirty-state/side-effect policy; close is not deletion of its saved state/storage |
| `app.save`, `app.load`, `app.clone`, `app.offload` | Explicit state-management transactions described below; not aliases for document Save As |

Management targets use stable instance IDs; names are an optional validated
manager-local lookup convenience. `app.next`/`app.previous` act on the manager's
registry order, not DOM query order, translated titles or a changing render list.
Whether that order is tab order, MRU or another explicit model remains an
interaction decision. No default OS hotkeys are claimed by these command names.
The manager localizes names/help through ordinary command resources.

A manager may start without a selected child. After a successful explicit
keyboard switch, move focus to the child's eligible remembered control or its
entry point. A failed switch preserves the existing selection and valid focus.
Closing a task or child preserves newer deliberate focus. If focus was lost
with the closing surface, restore its eligible return target or a manager
control. Selection and focus restoration respect lifecycle gates and modality.

## Lifecycle, priority and stopped-event admission

Separate execution state, manager-selected active state, visibility and network
connectivity. In this design, lifecycle **`offline`** means deliberately taken
out of application event processing. It does not mean that browser networking
is unavailable. Keep independent connectivity status; losing the network must
not suspend a usable local/cached app or be inferred solely from
`navigator.onLine`. [HTML browser state](https://html.spec.whatwg.org/dev/system-state.html#browser-state).

| State | App business processing | Priority and allowed management |
| --- | --- | --- |
| Starting/restoring | Gated until the initial execution context, required resources and state are admitted | Manager handles start/activation/close; failed preparation preserves the prior usable state |
| Running, selected active | Normal admitted events/commands | Prioritize interactive work; keep enclosing managers and required dependency work responsive |
| Running, other | Normal admitted work within budget | Low/background priority; no global shortcut/active-child entitlement |
| Pausing/stopping | Close admission, quiesce in-flight work | Manager/control plane only until the stop fence succeeds |
| Paused | No business input, timers, callbacks, commands or renders | Activation/start/close enter through the manager, not child event handlers |
| Offline | Same no-business-processing gate; deliberately unavailable to ordinary dispatch | Activation/start/close only through the manager |
| Offloaded | No live executable owners; portable state remains with the host/store | Activation/start loads under fresh admission; close can act without loading |
| Closed | Not a live managed execution target | Saved records can be loaded as an explicit management operation |

The parent manager is outside the stopped child's admission domain. Its
activation/start/close controls remain reachable outside the inert/unmounted
child content. Save/export of an already sealed snapshot can be host-side
bookkeeping, but must not secretly deliver a Save event into a stopped app.
Other management operations first transition the app through an allowed state
or return an explicit unavailable result.

Effective business admission also requires every enclosing app to be running.
Stopping a container gates its whole subtree; a child cannot start itself through
an ancestor stop. Keep child desired states separately so the manager can
reconcile them on restart without claiming they ran while stopped. The surviving
host control plane owns activation/start/close for a stopped subtree, including
when its immediate manager's business UI is paused. Stopped instances are never
effective active execution targets; manager selection changes must be coordinated
with lifecycle admission and the focus restoration rules above.

Stopping is a transaction, not just `inert` or hidden markup:

1. Preflight modal/dirty/unknown-effect prerequisites while the app is still
   running and its owned prompt can accept input/submit. A required app-owned
   prompt cannot be deferred until after its event processing is disabled.
   Manager-owned prompts are a separate surface. Do not report the app stopped
   during this preflight; later input can invalidate its decisions.
2. Recheck document/context/owner revisions and the accepted decisions, then
   atomically close new business admission, advance the app's admission epoch,
   and invalidate preparation/publication tokens. If state changed during
   preflight, reprepare or refuse instead of discarding newer work.
3. Park/cancel/drain admitted native operations at coherent boundaries using
   [operation control](../../../docs/cem-ml-operation-control-design.md).
   Cancellation/unwind takes precedence over pause. Do not report `paused`
   while unaccounted app work is still executing.
4. Detach or suspend subscriptions, timers, animations, fetch/worker result
   delivery, storage/navigation notifications, shortcut routing and event-slice
   capture. Account for any external effect that cannot be interrupted; wait,
   refuse the transition or retain an explicit unknown outcome.
5. Publish the stopped state and, if retained visibly, suppress interaction and
   close/reconcile native top-layer surfaces. Native `inert` can supplement UI
   suppression but cannot suspend callbacks or serve as the execution gate.
   [HTML inert subtrees](https://html.spec.whatwg.org/multipage/interaction.html#inert-subtrees).

The gate covers every CEM-controlled entry point, including handlers that would
otherwise capture into a data island. A raw DOM event may still traverse the
shared document; that does not admit it into a stopped app. The host can still
cancel work, release resources, record side-effect journal outcomes, discard
stale callbacks and keep latest dependency/environment revisions. This control
bookkeeping never invokes app business logic or projects a new child render.

Do not buffer/replay missed clicks, shortcuts, commands, timer ticks or resource
callbacks. On activation/start, re-admit the current context and latest
locale/theme/provider revisions, reconcile external state and refresh
subscriptions before opening the business gate. Passive invalidations coalesce
as a latest revision/dirty marker in the manager, not an unbounded event queue.
Use a monotonic **application admission epoch**, independent of runtime generation,
advanced on stop, restart, context/provider rebind and disposal. Pause/resume can
retain a worker, so runtime generation alone cannot fence pre-stop callbacks.
Every callback, command, bridge and publication token captures instance ID,
runtime generation and admission epoch; check them plus app/ancestor running
state immediately before execution/publication. Retained parked work needs
explicit re-admission under the current epoch; never revive an old callback token.

### Ancestor stops for guarded services

The command manager closes execution admission synchronously for the stopped
app. Descendant command routes and guarded services inherit that stop through
logical application ownership, including same-origin iframe placements and
unmanaged descendants. Each issued service handle, subscription, network
lease, and pending command retains its original execution epoch. Stopping an
ancestor cancels that epoch. Network leases abort, sockets close, and
uncommitted IndexedDB writes roll back. Late results and callbacks are
discarded. Trusted command services receive a cancellation signal and can
also check whether their invocation is current before an effect.

The surviving container retains the provider configuration and committed
data. On resume, acquire service handles, subscriptions and command routes
again. A resumed epoch waits for its app's configured locale publication and
for enclosing readiness. A child that was independently paused stays paused.
Subscriptions start from the current state and do not replay changes from
the stop interval. Committed effects remain authoritative for the host's
receipt reconciliation. An ancestor stop retires cross-origin provider
offers and connections, which require a fresh offer upon resume.

The browser checks cover the managed command route, declarative host
dispatch, private storage and location, shared-store subscriptions,
IndexedDB, Cache Storage, cookie jars, HTTP and WebSocket. Whole-runtime
quiescence and physical offload remain separate lifecycle work.
[Verification checklist](../../../docs/todo.md#cem-application-acceptance)

Priority is cooperative. Active interactive work is scheduled ahead of other
running app work; bounded quotas and yielding prevent starvation. Native result
bytes/order must not depend on scheduling priority. Browser task scheduling is
an optional host optimization; it cannot preempt an already running callback or
control every event source. Feature-detect scheduling APIs, use the runtime's
bounded cooperative queue on unsupported hosts, and do not claim equivalent
browser priority control from a timer fallback.
[Prioritized Task Scheduling](https://wicg.github.io/scheduling-apis/).

Visibility may lower optional rendering urgency but never defines activation,
pause or offline state. `content-visibility`/`IntersectionObserver` can optimize
work without changing event authority. Browser page freeze/discard is a separate
outer lifecycle: keep checkpoints current before it happens; a discarded page
cannot be relied on to run app save/close callbacks.
[Page Lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api).

## Instance identity, save, load, clone and offload

Allocate an opaque immutable **instance ID** and an associated readable
**instance name** immediately at first admitted creation, before child resources,
events or storage bindings can be published. If no name is supplied, generate it
from the application definition/component name plus a manager-unique suffix,
for example `notes-7k3p`. Persist that allocated name; do not regenerate it on
every render, activation or resume.

| Identity | Lifecycle |
| --- | --- |
| Application definition/resource ID | Stable identity of the component/application code and native context defaults |
| Authored application ID | Container-local segment for durable lookup across mounts. An anonymous app uses its origin-qualified slot. |
| Instance ID | Opaque identity for the admitted logical instance, management, save/load and live bindings |
| Instance name | Readable manager-local identity/lookup alias, generated by default or explicitly supplied; may be renamed atomically |
| Localized title | User-facing label, independent of lookup/storage identity |
| Runtime generation and native context/scope IDs | Fresh admitted execution/context identity; not a substitute for instance ID and not portable authority |
| Admission epoch | Monotonic app event/work-admission revision, including stop/restart on the same runtime; never restored as executable authority |
| Saved artifact ID/revision | Identity/integrity of a particular portable state snapshot, independent of instance display name |

Names are validated and unique among registered/reserved instances in the
manager's scope. Explicit name collisions fail; generated names retry allocation.
Rename changes metadata/aliases, not stable consumers, storage partitions or
resource IDs. Moving an instance between managers requires explicit admission
and collision handling; changing its DOM parent is not a context/ownership
transfer protocol.

On reload the manager resolves the [private persistence namespace](#private-persistence-namespaces)
before admitting a stored binding. Save/load/resume retains that binding under
fresh admission. Offload preserves persisted entries.
A selected named storage scope is a separate admitted binding, not the manager
name implicitly reused as a prefix. Renaming an alias leaves the store unchanged;
switching store membership requires explicit rebinding and fresh admission.
Cloning allocates a fresh private namespace. Any retained shared named store is
an explicit newly granted dependency, not cloned membership authority.

Portable application state is a new native CEM schema/codec contract, separate
from a page screenshot, rendered HTML export or a JavaScript object dump. It
records definition/version and resource revisions, logical instance identity/name,
admitted context intent, canonical app-owned data/islands and permitted drafts,
logical location/history, storage snapshot or provider reference under an explicit
export policy, child-instance records and versioned migration requirements.
An inherited/shared provider is a dependency/reference unless a separately
authorized export permits its contents; saving a child cannot capture its parent
or siblings incidentally. Child inclusion is explicit and bounded.

| Operation | Identity and state rule |
| --- | --- |
| Save | Produce a versioned complete portable snapshot under explicit consent; keep the live instance unless offloading is separately requested |
| Load/resume | Reconstitute the saved logical instance/name only after ownership, collision, schema/version and context admission; reject duplicate live IDs or explicitly replace the named existing instance transactionally |
| Clone | Create a new instance ID, generated name and private storage/location state seeded from exportable data; preserve source-instance provenance only as data |
| Offload | Quiesce, seal and safely hand state to a surviving host/store, then release live DOM/runtime/resource owners |
| Close | Resolve dirty-state/effect policy, unregister and dispose; retain or delete saved state/storage only under an explicit separate policy |

Default cloning copies app-owned mutable state into fresh private providers;
shared services/references require explicit new grants. A clone receives a fresh
runtime generation, context admission, controls, subscriptions and operation
namespace. It never copies live promises, browser activation, permissions,
source/placement grants, listeners or a pending command as executable work.
Unresolved side-effect outcomes block clone/resume until reconciled; terminal
journal entries can remain non-executable provenance. A migrated/cloned native
state requires a supported semantic re-instantiation path, not rewriting IDs in
a sealed checkpoint or reparsing rendered DOM.

Use [committed checkpoint principles](../../../docs/committed-checkpoints.md)
for coherent publication, owner coverage, privacy and operation journals. The
current committed-checkpoint store is private host memory, not automatic durable
storage, and some resume paths require original live owners/witnesses. It is not
already a general app unload/load/clone API. Define explicit artifact admission,
semantic migration and durable storage/export adapters before claiming those
operations. Prefer native CEM-ML/typed artifacts under the common import boundary;
JSON/CSV/binary transports remain named, validated boundaries.

### Portable private state in the application manager

Register a named leaf application with a portable profile. The profile pins
the definition and version, names the permitted local and session keys, and
optionally admits its private same-origin logical URL. The trusted host must
approve each save, load or clone. Apps that perform external effects supply
their current journal. Managed routes with outstanding work and unknown journal
outcomes block capture and restoration. Journal entries and executable work
stay with the host.

| Manager operation | Portable behavior |
| --- | --- |
| `save(id)` | Returns a bounded, integrity-checked native CEM value artifact in the `cem-application-state/1` vocabulary. It contains the selected private entries, optional URL, original instance identity and the definition and container admission identifiers. An empty value and a missing key retain distinct meanings. |
| `load(id, bytes)` | Restores into the existing logical instance. It preserves the instance ID, name and private namespace. Validation precedes retirement of the old execution epoch. On a write failure, applied private edits roll back. If rollback fails, the app stays paused for host recovery. |
| `restore(id, boundary, bytes, profile)` | Admits a fresh boundary with the original authored and manager IDs under the saved container scope and definition version. It restores the saved instance ID and name. Duplicate live identities and reused boundaries are refused. The host renews any required routes and service grants. |
| `clone(id, boundary, bytes, profile)` | Requires a fresh boundary and an empty private partition at a different authored ID. It allocates an independent instance ID and name and seeds that partition with the selected state. The clone starts with its own subscriptions and command routes. |

The container receives and retains the artifact bytes. V1 covers the explicitly
selected private drafts and current logical URL. Child trees, runtime islands,
browser history entries, and definition migration require additional portable
state adapters. Shared stores and other providers remain separately granted
dependencies. Capture and load use the current storage filters. Reopening
execution requires a fresh epoch, including any configured locale publication.
Old route, storage and network handles remain expired. The enclosing host owns
portable operations on a partition and coordinates any other writers.

Offload must first obtain an acknowledged, current, all-owner checkpoint for the
affected execution domain. Retire the old generation only after publication and
durable/surviving-host handoff succeeds. Failure preserves the live instance or
last acknowledged paused state and reports a result; never drop the only current
state to satisfy a memory target. Credentials/OTPs, unsupported file controls,
opaque live state and unknown effects retain their existing refusal rules.

Do not assume one app equals one WASM heap/worker. An app sharing a physical
runtime cannot independently free that runtime while other owners remain. Either
retain/refcount the shared runtime and release only supported app owners, or
coordinate checkpoint/retirement of the whole domain. Independent physical
offload requires a suitable execution-domain boundary; logical insulation alone
does not provide it. Resume reacquires resources/services/grants under the current
container policy, not saved historical authority. It never resumes side effects
or an old active-app/focus claim automatically.

### Application offload on a shared runtime

A trusted container can offload one leaf application with
`manager.offload(id, publication, retain)`. Bind a
`CemCheckpointPublicationCoordinator` to its exact boundary through the
`application` option. The runtime's trusted
`applicationCheckpointPublication(element)` option routes owners to that
coordinator before they connect. This also lets a replacement boundary enroll
with a new coordinator while using the same runtime and component definitions.

Capture after all owners have acknowledged their current state. The runtime
compares the checkpoint's owner set against the live application census, including
instances that were never enrolled for capture. Missing owners, unresolved effects,
stale publications, unsupported state and missing `allowOffload` consent refuse
release.
The coordinator checks the live native generation and source proofs for each scoped
owner. Its checkpoint supplies no authority to retire the shared heap.

The container's `retain` callback stages the `cem-application-offload/1`
artifact in a surviving host or store and returns true after retaining its own
copy. The artifact binds the native checkpoint and the portable browser state
with a digest. The receiving host owns access control for the artifact.
The manager rechecks the owner census, checkpoint, private browser state,
consent and epoch after acknowledgment. Treat a staged artifact as a completed
offload only after the manager resolves. Keep any prior confirmed copy until
then. A successful offload clears the active-app claim, stops the old execution
epoch, disconnects the application subtree and disposes its coordinator. Other
owners keep using the shared runtime.

`manager.restoreOffloaded(id, boundary, artifact, profile, prepare)` validates
the retained bytes and stages a fresh boundary with guarded services and command
dispatch fenced. The trusted definition-specific adapter receives the validated
checkpoint and maps each saved owner ID to its newly mounted CEM instance. The
manager requires complete, one-to-one coverage with matching declaration
identities before it applies the selected browser state and starts the app.
A failed mount discards the staged boundary so the host can retry from the retained
artifact. The new epoch receives only current grants. Saved focus, active status
and invocation history never trigger actions on restore.

The single-application API covers a leaf whose state the container's registered
adapter understands. The tree API extends it to registered descendants.
Whole-heap recovery remains a separate transaction.

#### Atomic tree offload and restore

A trusted container calls `manager.offloadTree(id, publications, retain)` with
one current application-scoped checkpoint coordinator per boundary. Every
registered descendant must match the live embedding tree, including apps reached
through same-origin iframes. Each participating app needs a checkpointable CEM
owner set. Unmanaged children, opaque frames, frames without a participating
app, missing consent, and unsettled effects prevent release.

The container retains one `cem-application-offload-tree/1` artifact. It binds
the parent indexes, owner-local IDs, independent pause states, private state and
checkpoints in one digest. Each new checkpoint identifies its declaration by
stable registration identity so that the host can recreate an iframe and
verify the declaration in its new document. The tree is limited to 64 apps
and 4 MiB including the manifest. After the host acknowledges retention, the
manager rechecks the whole tree and every checkpoint. Only then does it close
the root fence and disconnect the owners before removing their frames.
An unrelated app may keep using the shared runtime throughout the handoff.

For `manager.restoreOffloadedTree(id, boundary, artifact, mount)`, the host
supplies an empty replacement root. The manager validates the artifact and
closes its execution fence before the first mount callback. The callback receives
the saved member descriptor, its new enclosing boundary, and the existing root
for the first member. It returns a destination boundary, its current profile,
and a prepare callback that maps checkpoint owner IDs to recreated CEM
instances. The host issues current grants on the fresh boundaries. The manager
checks the complete topology, identities and owner coverage before applying
any private state. If an apply fails, it undoes the earlier writes and removes
the staged tree. A rollback failure reports an error with the application
fenced so the host can recover from the retained artifact.

After all preparation succeeds, the manager opens the root execution fence.
Independently paused descendants stay paused. Locale and provider admission
still apply to each fresh epoch. Old command routes, service handles, focus and
active-app claims expire. The restore result maps new boundaries to their
registrations so the host can install current command routes.

#### Recreating provider-backed controls

The restore callback also receives the verified owner records. For a plain CEM
control, the definition adapter can call
`runtime.prepareOffloadedProviderControl(instance, boundary, owner, draftSlices)`
before mounting the new instance. It names the scalar draft slices to seed,
and the component binds its recreated input to those slices. The runtime checks
the saved declaration and policy stamps and validates the checkpoint metadata.
Provider slices, imported native values, and saved event payloads stay out
of the recreated instance. Focus and selection follow the new mount.

This profile supports HTTP reads, text local storage and logical location.
The container issues current grants on the new boundary before it starts.
The control waits for the new execution epoch to become ready before rendering.
Provider reads and subscriptions resolve through the new boundary. If a grant
narrows, a denied resource has no old response to display. Storage and location
writes require a fresh trusted edit to an explicitly restored draft slice.
The original writer trigger remains consumed, and text storage checks that
the edit still belongs to the same execution epoch and storage grant.
Provider notifications, synthetic edits and initial renders never authorize a
write. The adapter mounts any command routes separately under their current
grants.

## Invocation orchestration

```mermaid
sequenceDiagram
    participant I as Invoker or shortcut
    participant A as Owning application
    participant C as Logical command owners
    participant D as Parameter dialog
    I->>A: Stable command ID and supplied parameters
    A->>C: Resolve handler and current state
    C-->>A: Handler resolution
    break No eligible handler
        A-->>I: Unavailable or unhandled
    end
    opt Required parameters are missing
        A->>D: Open custom or schema-generated nonmodal form for the pinned target
        break Form cancelled
            A-->>I: Cancelled
        end
        D-->>A: Valid accepted parameters
    end
    A->>C: Revalidate route and consult declared guards
    alt Guard refuses or ownership changed
        A-->>I: Permitted terminal status
    else Admitted
        A->>C: Deliver once to the selected endpoint
        C-->>A: Correlated outcome
        A-->>I: Permitted result
    end
```

The diagram shows the route while the participants are live. For an admitted
file write the surviving host keeps the effect record and the correlation to
the original caller. A late service receipt can settle the write after the
executing app closes. The original UI receives a result only while its delivery
binding is live. [Host-owned write outcomes](command.md#host-owned-write-outcomes-and-reconciliation)

The coordinator maps a focused placement or captured menu target to its
registered command context. It resolves handlers along that context's logical
ownership chain. An editor can own Copy, its document owner Save As, and the
application Preferences. A layout that displays the editor gains no command
rights through placement. Subscribed owners may observe, declared guards may
veto, one selected endpoint may execute, and the admitted caller receives the
permitted result. See [logical command route and permissions](command.md#logical-command-route-and-permissions).

When the host invokes an exported child command, the child resolves parameters
and executes under its own context. It first honors an explicit form binding,
then looks for a parameter form under the same command ID in its resource view.
If that form is absent, it generates one from the command schema. The
[selection and failure rules](command.md#nonmodal-parameter-forms) apply in
both light-DOM and iframe hosts.

Hand off from the menu through the existing [surface lifecycle](dialog-contract.md).
The nonmodal form suspends only this invocation. The host's Switch app control
and sibling apps remain usable. Submitting Save As after switching from editor A
to editor B revalidates A. If A has closed, the request ends without saving B.
An accepted submission dispatches once under the original invocation ID.
Before enabling the form, the owning app binds private destination fields to
that invocation and excludes the form from general event, form and checkpoint
capture. Relocalizing the form preserves the live draft. Teardown releases it.
[Destination privacy from the first edit](command.md#destination-privacy-from-the-first-edit)

See the [versioned Save As example](command.md#version-1-save-as-example)
for the owning handler, shared store grant and child-specific French override.

## Locale changes as a transaction

`locale="auto"` and automatic UI theme selection follow the effective environment
provider: container preferences when inherited, otherwise browser/native-host
signals. Match only variations/locales actually available in the app; if none
matches, use the app's declared available default. Explicit app settings override
automatic selection for that subtree, subject to container-owned overrides and
ancestor restrictions. A child setting never changes the page/container setting.
Choose the highest-precedence applicable preference source first, then match its
choices. An unsupported explicit choice falls back to the app's declared default,
not a lower-precedence browser choice; an explicit exact-match requirement fails
instead. Language and theme use the same source-selection rule.

A native adapter can report OS/application language changes; the browser exposes its own
language preferences and `languagechange`. A web application cannot promise to
observe every OS setting change immediately. Explicit app preferences take
precedence within the container's permitted context. See
[HTML language preferences](https://html.spec.whatwg.org/multipage/system-state.html#language-preferences).

Theme matching uses existing CEM theme/token contracts for light/dark,
native/high-contrast and supported variations. Preserve browser forced colors
and other accessibility requirements; a private theme setting is not permission
to disable them. Declarative scoped-style admission/projection must constrain
styles and resource URLs to the owning app under the existing CSS/token rules.
The guarded CEM profile does not expose a page-global style mutation API; hybrid
unmanaged styles require their appropriate host boundary. No parallel local
token system is introduced.
[CSS color adjustment](https://www.w3.org/TR/css-color-adjust-1/).

Prepare strings, direction, mnemonics, shortcuts and accessible text off the
active view. Fence affected input before applying the new generation. Each
live participant acknowledges adoption or leaves after its old endpoint is
fenced. A paused app invalidates that generation. Reopen eligible routes only
when the surviving projections and registry agree. Check current grants even
when the previous view is retained or restored. The manager retains only the
latest locale request for a stopped app.
[Locale publication and command dispatch](localization.md#locale-publication-and-command-dispatch)

Open forms keep their edited values, selection, native owner identity
and pending invocation. Relocalize labels and validation messages without
reopening the task or clearing user input. Resolve a new mnemonic map; retain
the dialog's entry and return-focus relationships.

Presentation may change while an invocation waits. Its semantic command/schema
revision remains pinned. If that semantic revision changes, revalidate or
cancel the pending invocation instead of interpreting old input under a new
schema. Locale changes alone neither cancel execution nor replay a result.

## Host adapters and activation

Keep native menus and browser menus on the same command registry and state-query
contract. A host-origin request carries an admitted application/context identity
and a correlation ID; it must not broadcast into every application in a window.
Host menu updates subscribe to the published locale and eligibility revisions.

The existing `host-command` bridge is a narrower scalar service boundary, not
this routing protocol. Extend it explicitly or add a separately named
adapter for typed parameters; preserve its nested-view and ownership checks.
An endpoint receives authority through the logical route and host grant.
DOM event `isTrusted` cannot grant execution permission.

Place the write journal in the admitting host, outside the editor lifetime.
Register the operation before the effect and correlate its ID with the command
invocation. In opted-in checkpoint domains, use the existing host journal and
its trusted reconciliation authority. The host can record a late service
receipt without resuming child business logic. A fresh, scoped status read can
report a later confirmation after the invocation ended. Persisting such
evidence across host loss requires a separately admitted service or receipt.
[Host-owned write outcomes and reconciliation](command.md#host-owned-write-outcomes-and-reconciliation)

Activation-gated operations must reach the permitted host API synchronously
from the originating click/key event, or from the final dialog submit gesture.
Do not await resource loading, a worker round trip or eligibility computation and
assume transient activation survives. Preload eligibility and schemas; the
browser/host still decides permission. The desktop file service checks the path
and confirms the write. The browser adapter obtains a writable handle and
confirms stream close. Only a confirmed write can establish the document’s new
save destination. Offer **Download a copy** as a separate action that reports
handoff and preserves dirty state. [Save As across hosts](command.md#save-as-across-hosts)

## Missing capabilities and implementation order

The two-editor Save As flow exercises command routing, parameter forms, locale
publication and receipt delivery for one desktop service. Implement the general
application capabilities in the following order. [Verified runtime scenario](../../../docs/todo.md#cem-application-acceptance)

1. Bind application frames to the native context tree and existing resolver,
   namespace, import and grant contracts. Construct private roots with explicit
   scoped family/group bindings and downward overrides; add guarded generic
   browser-service adapters, local/session key/event virtualization and named
   store admission. Do not add a general inheritance flag or raw API fallback.
   Define context-aware declaration/version routing and preserve document-global
   registration collision refusals until that capability is supported.
2. Define instance/manager identity, lifecycle admission and operation-control
   integration, including ancestor stops and active/background scheduling.
   Verify focused, selected-child and manager bindings with divergent targets.
3. Define command/resource/override vocabularies and schema revisions; implement
   locale/theme matching, typed parameters and cross-format import validation.
4. Add handler registrations, eligibility queries, local one-claim routing,
   explicit cross-app export/service bridges and lifecycle-fenced host adapters.
5. Add parameter-form sessions using existing dialog/form capabilities; verify
   final-submit activation. Add shortcut profiles and coherent resource/theme
   publication, including native-menu projection and stopped-app deferral.
6. Define portable application-state admission/migration and manager transactions
   for save/load/clone/offload. Prove all-owner/privacy/effect accounting and
   shared-runtime retirement before physical offload.
7. Only then add the declarative `cem-application` component and resource binding
   to actions/menu items, with colocated stories and property/gallery coverage.

Verify `embed-page` insulation parity and equivalent logical APIs in embedded
and iframe hosts throughout these stages. A cross-origin hybrid adapter is
additional enforcement/transport work, not a prerequisite for CEM-only guardrails.

Do not add per-component scripts to bypass a missing stage. Existing native
invoker behavior must remain independently usable throughout migration.

## Acceptance and limits

Verify the following cases as each application capability is implemented.

- With A selected and B focused, ordinary Save and contextual host-menu Save
  reach B once. Selected-child Save reaches A once and a manager shortcut
  reaches only the manager. Target loss cancels without retargeting. Verify
  both light-DOM and iframe hosts, nonmodal form editing and focus restoration.
- Two editors handling the same ID route by content context, including toolbar,
  menu, pointer context menu, keyboard and native-shell invocation.
- An unhandled inner-application command never executes in the outer app;
  disposal/rebinding prevents late execution and publication.
- Top-level/page and embedded apps start private and resolve native contexts
  consistently in CLI/WASM/browser/SSR. Partial/all resource overrides propagate
  down only, retaining native CSS/non-CSS and namespace behavior.
- Native property inheritance works inside the selected app environment, without
  a generic `inherited` keyword, new delimiter or ambient parent lookup. Named
  group membership/per-family sharing requires host admission.
- Private storage and logical navigation never fall back to ambient providers;
  shared provider writes and page URL projections require explicit ownership.
- Both local/session adapters automatically scope unprefixed keys; bindings to
  the same admitted store identity share values/events while private stores/host
  keys stay separate. Equal names in separate scopes confer no sharing.
  Complete clear/enumeration/event, session/cross-tab, empty/no-op and denial
  cases go beyond the reference suite's already demonstrated checks. Same-app
  readers stay coherent without a duplicate writer-self storage event.
- Hydrate named children after reorder and anonymous same-origin children after
  wrappers, delayed activation and a slot swap. Cover duplicate local IDs, the
  same ID under two containers, anonymous ancestors, opaque origins, database
  and cookie isolation, session boundaries and clones.
- Check a read-only preview against a writable editor. Reject a queued write
  downgraded to read-only before commit. Check write-only responses, both
  clear/write orders, stale key versions and scoped notifications. The
  CEM browser checks in Chromium and Firefox cover transaction ordering,
  conditional conflicts, write-only acknowledgments, ordered subscriptions and
  revocation during delivery in light DOM and same-origin iframe hosts.
- The same app produces equivalent service/resource/command outcomes with
  equivalent grants in embedded and iframe hosts. Ordinary same-origin frames
  still use the layer; cross-origin hybrid enforcement preserves its APIs.
- Parent-to-child commands, child service requests and MDI management target the
  correct instance; resource inheritance and active selection confer no grants.
- Active/background workloads obey budgets without starving control operations;
  paused/offline apps and their descendants capture/process no business events.
  Restart uses latest revisions without replay; unsupported scheduling APIs do
  not weaken the gate.
- Generated names remain stable on save/load; clone allocates fresh instance and
  storage identity. Collisions, changed parent policy, unsupported migrations,
  entered credentials, unknown effects and shared-worker retirement fail safely.
- An exported child command resolves its explicit, same-ID or generated form
  in that child. The host and siblings can take focus while the form is open
  in both embedding modes. Switching apps preserves the draft and target.
- Cancel, invalid submit, rejected close and target removal produce no operation;
  accepted submit executes once, even under rapid activation.
- Locale switch during an open menu, edited form, pending command and slow resource
  load preserves owner identity and rejects stale publication.
- Native Copy/Paste and form interaction remain available; shortcut/IME tests
  run on different keyboard layouts. Browser, native-shell and spoken AT
  verification are separate evidence.
- Inherited theme tokens, RTL, long labels, narrow viewports, keyboard focus and
  forced colors remain usable. Localization must not introduce component-local
  theme defaults or change the canonical token dimensions.
- With client hydration delayed, SSR displays the initial document and its
  localized labels. Delay or deny the optional export feature in both embedding
  modes. The document stays visible, host controls remain usable and no export
  effect occurs. On successful load, a fresh invocation executes once. A stale
  completion after disposal leaves the replacement app untouched.
- SSR can render resolved resources; hydration subscribes to the same semantic
  revisions without replaying invocations. Persist locale and user keybindings;
  never auto-resume a command with side effects from saved event state.

Complete guardrail coverage, `embed-page` behavioral parity, hybrid browser enforcement,
OS adapters, portable app-state codec/migration, physical offload, cross-process
transport and durable undo require implementation/evidence. The private keyed providers
cover local/session access and embedded logical URL changes.
Shared grants, coordinated writes and host history projection still require implementation.
