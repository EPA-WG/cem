# API firewall design for cem-application

**Status: adopted design.** The existing browser policy implements location and storage.
The firewall applies one grant stack to browser services and gives each service
a matcher for its own resources. Provider selection determines **which** service
an app receives. The firewall determines **which operations** it can perform on
**which resources** within that service. A private storage partition can have a
read-only subtree. A shared provider can give two apps different views. [Application browser policy](../packages/cem-components/docs/application.md#browser-isolation-policy)

## All CEM consumers

**Every CEM element that reads, changes, enumerates or observes a protected API resource must check the owning application’s grant stack.** This includes operations that return only metadata.

**Every CEM element that opens, triggers or delegates a network connection must
obey the entire grant stack of its owning application.** This applies equally
to library elements, custom declarations, host adapters acting for an element
and future network consumers. Ownership follows the logical app through slots,
portals, frames, workers and shared services. A page-level element uses the
host's root policy. A missing owner or missing grant denies the operation.

| Where the request originates | Where to enforce the stack |
| --- | --- |
| HTTP requests, GraphQL actions, network-backed queries and command handlers | At the shared transport immediately before sending, including retries and follow-up requests. |
| External declarations, module or WASM loads, stylesheets and their imports, fonts and CSS URLs | After resolution against the admitted base or module map. Carry the requesting app through every dependent load. |
| Rendered images, media, frames, forms, navigations and resource hints | Before publishing an active URL, submitting a form or issuing a preload or preconnect. A logical route update needs a network grant only if it leads to network I/O. |
| Workers, server-side rendering, event streams and sockets | Carry the app's host-issued operation identity across execution boundaries. Apply the same decision before opening, reconnecting and delivering results. |

Adapters must retain control for the lifetime of the operation. If the browser
would automatically follow redirects, fetch subresources or reconnect beyond
that control, use a mediated loader or leave the consumer unavailable under
that policy. For example, a path-limited grant cannot authorize a speculative
origin-wide preconnect. Server-rendered markup must keep such URLs inert until
enforcement is available. Recheck the requesting app before serving a shared
cache entry or attaching it to an in-flight load. A loader's own broader grants
cannot authorize its callers. Raw vendor JavaScript requires a separate
execution boundary. [HTTP resource design](cem-elements-http-request-design.md#12-security-and-privacy)

## Network entry point inventory

| Entry point | Current authority | Verification still needed |
| --- | --- | --- |
| Declarative HTTP and repository query controls, application HTTP adapter, GraphQL requests and subscriptions | The application consumer pins its grant, checks each resolved request, and fences delivery on revocation. | Prove the inventory against all element declarations and integration adapters, including SSR routes. |
| Application WebSockets | A dedicated grant binds transport and destination and closes the connection on revocation. | Keep browser redirect behavior covered by the transport policy. |
| External declarations and compiled metadata | Browser acquisition checks the declaring app. SSR declaration proof reads require authority from a marked consumer as well. Each adopting consumer checks the source URL before reusing verified declaration bytes. | Keep external declaration acquisition and SSR adoption covered by their gate. |
| Template and XSLT imports, XPath function libraries | Each load checks the declaring and consuming apps. Pending acquisition and compilation lookup are keyed by the original grant pair. A different pair independently admits the full dependency graph before reusing the same declaration's native compilation. | Keep transitive import and revocation coverage in the browser gate. |
| Retained stylesheet imports and installation, legacy declaration CSS, instance styles, and inline CSS | Retained imports pin the consuming application's grant across the closure. A shared emission can be reused after the consumer proves its own imports. Before CSS publication inside an app, reject unmanaged resource syntax such as `url()`, string-based image functions, escaped CSS and residual imports. | Add a mediated asset path for fonts and images. Native SSR checks instance and shared declaration styles before publication. |
| Browser DOM loads from HTML and SVG, including images, responsive sources, media, frames, scripts, prefetch, navigation and forms | Runtime render plans and native patches reject unmanaged resource-bearing markup before mutation. Network-free form markup defaults to `method=dialog` so a native submit cannot navigate. A separate CEM command handler can receive that submit event. | Native SSR refuses unmanaged active markup before publication. Add mediated adapters for native capabilities that need external resources. |
| GraphQL preview factories and WASM | The deployment grant pins the factory and WASM. An application-owned preview uses a host-preloaded factory and its embedding app's pinned grant stack for WASM and GraphQL. Revocation aborts transport and disposes the frame controller. | Keep the preview transport and sandbox checks in the browser gate. |
| Live resource-map and artifact preview frames | Host capabilities publish script-free, CSP-restricted frames from supplied bytes. Live preview resource lookup stops at the frame boundary. Artifact CSS and images use the mount's own byte set. | Verify additional preview types before exposing them inside an application. |
| SSR resource proofs | Browser proof reads check the consuming app for declaration, payload and stylesheet receipts. Shared stylesheet proof bytes require permission from each participant using them. Cross-origin reads also require the exact host grant. | Keep the receipt and revocation checks in the browser gate. |
| Packaged runtime modules and fallback or worker WASM | Framework bootstrap uses host-selected build assets. | Keep deployment bootstrap separate from app-selected sources. |
| App-selected processing worker resources | The page host acquires resources under the initiating app's grant. Workers receive admitted bytes, dependency closures and instance-bound document handles. The host checks authority at dispatch, on fallback and before publication. | Keep the queue and late-reply checks in the browser gate. |
| Host-written DOM, browser-ambient requests and arbitrary executable code | The runtime guards its own publications and transports. | Document the host's parser and execution boundary, including the controls needed for hybrid apps. |

A native element can initiate a request as soon as a URL is assigned, even
before the element is connected. A subsequent observer cannot prevent that
request. The runtime guard runs before materialization or patch commit,
including the update of an existing attribute. A grant for the initial URL
cannot authorize unmanaged browser redirects or nested loads. The transport
or adapter must retain that control before an active URL can be published.
[HTML resource loading](https://html.spec.whatwg.org/dev/iframe-embed-object.html)

The native SSR page coordinator checks authored application markup and each
committed render range before publishing HTML. It also checks shared
declaration styles used by an application, including styles first used by a
participant outside that application. If the output contains unmanaged
browser loads, the coordinator refuses publication with
`cem.ssr.application_network_publication` or an earlier source or projection
diagnostic. An SSR form inside the boundary must declare `method="dialog"`.
Ordinary HTML templates can retain inert content for later processing.
Application markup cannot activate a template directly during HTML parsing.
The first-paint gate exercises light DOM and same-origin iframe hosts in
Chromium and Firefox. It observes no requests to the blocked destination
during initial parsing or canonical hydration. Server-side transport
authority and host-written HTML remain separate entry points.
[HTML templates](https://html.spec.whatwg.org/multipage/scripting.html#the-template-element)

A live or artifact preview inside an application starts from a blank sandboxed
iframe supplied by the preview capability. A GraphQL preview pins the network
grant at that iframe's placement. Its WASM fetch refuses redirects and its
query and action requests use the same original application grant. The
deployment supplies already-loaded factory bindings for scoped previews
because a browser module import can load its own dependency graph. Resource-map
and artifact previews remain available without a network grant.
[HTML module loading](https://html.spec.whatwg.org/multipage/webappapis.html#fetch-an-external-module-script-graph)

Template dependency resolution uses the declaration's module map. The
declaration and the calling instance each supply their own network authority.
Instances using the same grant pair can reuse pending loads or settled
results. Another grant pair must load its own dependency graph before it
can reuse an equivalent retained compilation. If the graph changes, the
existing declaration identity refuses reuse. Revocation closes a pending load
and fences publication. A replacement grant starts a new acquisition.

Processing workers return declarative resource controls to the embedding
runtime. The host resolves and fetches a control under the original application
grant. It rechecks the grant just before sending document bytes or a render
request through the worker queue. The worker validates document handles against
the consuming instance and processing scope. A late acknowledgment cannot make
a revoked document usable. The host releases documents from the retired grant,
discards late render output and publishes a revoked resource state. Fallback
execution uses the same host-side checks.

A retained stylesheet connects under one consumer and one application grant.
Each transitive import is read under that grant before the consumer can join
an installed emission. Revocation drops the consumer's stylesheet membership
and context marker. A scoped, precompiled stylesheet with network dependencies
requires current import evidence before it can be published.

External SSR declaration stubs wait until the parser exposes their marked
consumers. The browser proves the declaration source for an eligible consumer
and checks permission again when another consumer adopts the cached declaration.
Each participant checks the URLs used by its payload and styles before the
hydration proof reads begin. Revocation aborts pending reads and invalidates
the adopted stylesheet context for the affected consumer.

## Declaration and delegation

Under `browser-policy`, use `export` with `@api`, `@to` and an optional
`@scope` to offer rights to one direct child. Use `filter @api=…` in the
recipient to narrow its effective service. Both contain typed `allow` rules.
An export is a container-owned input installed by the trusted host against
the mounted recipient. An app cannot issue itself an export by editing markup.
In the example, the outer host has already granted the shell permission to
delegate reads and event streams at the indicated destinations.

```cem-ml
{cem-application @id=shell |
    {browser-policy |
        {export @api=network @to=editor @scope=workspace |
            {allow @transport=http @scheme=https @host="**.example.com"
                @path="/v2/**" @methods="GET HEAD" @redirect=checked}
            {allow @transport=event-stream @scheme=https @host=events.example.com
                @path="/projects/*/events"}
        }
    }
    {cem-application @id=editor @private |
        {browser-policy @scope=workspace |
            {filter @api=network |
                {allow @transport=http @scheme=https @host=api.eu.example.com
                    @path="/v2/projects/blue/**" @methods=GET @redirect=checked}
                {allow @transport=event-stream @scheme=https @host=events.example.com
                    @path="/projects/blue/events"}
            }
        }
    }
}
```

* The root host supplies the maximum authority. To use an exported service across an embedding edge, require a
  live grant for the recipient instance and selected scope. Omitting the scope
  selects that recipient's explicit default export. The same alias on another
  app, common origin, `@shared` and DOM reparenting confer no authority.
* Within each layer, any **one complete rule** can match. Across layers, **every
  layer** must match the concrete operation, including destination, transport,
  method and credentials. Never combine the host from one rule with the path
  or method from another. Evaluate the stack at use time so a broader child
  mask cannot enlarge a narrower parent grant.
* An omitted filter leaves that API's existing rights in force. An empty
  `{filter @api=network}` allows no network operations. A new network
  capability or shared provider requires an explicit export. Existing private
  local/session storage starts with its admitted app-local rights. Adding a
  filter can reduce those rights. Reject a malformed policy for the affected
  API before use. Diagnose duplicate filters for the same API.
* Forwarding requires an explicit upstream right to delegate and a fresh export
  to the next direct child. `@delegate=true` on an export permits
  further delegation within its ceiling. The default is use only. Each leaf
  operation retains the identities and generations of all contributing grants.
* In the example, the editor may read the blue project and subscribe to its
  events. A red-project GET, a blue-project HEAD and a sibling's use of the
  workspace alias all fail for different reasons.

## Network destination grammar

Keep `scheme`, `host`, `port` and `path` separate. Match the **entire** hostname
and pathname. Require an explicit transport, scheme, host and path so a typo
or omission cannot silently turn into a wildcard. An omitted port means the
scheme's default. A supplied port is one exact effective port.

| Intent | Declaration | Matches | Outside the grant |
| --- | --- | --- | --- |
| Exact domain | `@host=example.com` | `example.com` | `www.example.com` |
| Exact subdomain | `@host=api.eu.example.com` | Only that host | Its parent and its children |
| One subdomain label | `@host="*.example.com"` | `api.example.com` | The apex and `api.eu.example.com` |
| Descendants at any depth | `@host="**.example.com"` | Both examples above | The apex and `otherexample.com` |
| Mask within a DNS label | `@host="api-*.example.com"` | `api-west.example.com` | `api.west.example.com` |
| Exact path | `@path="/v2/docs"` | `/v2/docs` | `/v2/docs/` and `/v2/docs-old` |
| Path segment mask | `@path="/projects/*/report-*.json"` | `/projects/blue/report-1.json` | `/projects/blue/old/report-1.json` |
| Path subtree | `@path="/v2/docs/**"` | `/v2/docs`, `/v2/docs/` and descendants | `/v2/docs-old` |

A standalone host `*` label consumes one nonempty DNS label. Within a label,
`*` consumes zero or more label characters. Host `**` is valid only as the
leading whole label before a literal suffix and consumes one or more labels.
List the apex separately to grant both apex and descendants. V1 host masks
require a literal DNS suffix and do not match IP literals. IP grants, when
supported by the host, use exact addresses.

For paths, a standalone `*` consumes one nonempty segment. Within a segment,
`*` consumes zero or more characters up to the next slash. Whole-segment `**`
is valid only at the end and includes the subtree root. `/**` covers all
paths. There are no regular expressions, implicit prefixes or rule-order effects.

Resolve relative references before admission. Use the URL parser's canonical DNS
hostname (including IDNA), lowercased scheme, effective port and case-sensitive
pathname. Normalize an optional final DNS dot consistently. Compare the same
canonical URL that will be sent. Reject userinfo and ambiguous encoded separators
or paths the adapter and destination cannot interpret consistently. Fragments do
not participate. A path grant admits all queries at that path, so an API that
routes privileged operations by query also needs an application-level rule.
Server-side adapters retain their own endpoint and address restrictions.
[WHATWG URL](https://url.spec.whatwg.org/#url-parsing) · [Existing pinned SSR reads](archive/todo-completed-ssr-network-policy-2026-11-09.md)

## Cookies, storage and other APIs

Use the same `export`, `filter` and `allow` nodes. Each API defines its own
resource fields and operation names. Reject unknown fields and unsupported
rights before opening the provider. A missing filter never adds new operations
to a provider. Host policy, platform restrictions and grants on existing
named-store handles continue to apply.

| API | What a rule matches | Operations to distinguish |
| --- | --- | --- |
| Virtual cookie jar | Jar identity, canonical domain, host-only or domain scope, cookie path, case-sensitive cookie name, and the cookie partition when applicable | Read, enumerate, set, remove, subscribe. Sending cookies with a request and accepting response cookies require separate rights. |
| Local and session storage | Effective app partition or exported store, storage lifetime, and the **logical key** supplied by the caller | Read, set, remove, enumerate, clear, subscribe. Local and session grants are independent. |
| Named store | Host-granted store identity, lifetime and logical key. Resolve the recipient's alias first. | Preserve the existing read, write, subscription and version-check contract. Apply key masks within the granted key set. |
| IndexedDB | Database and object-store names, index when used, and typed primary key | Separate get, put, delete, scan/count, schema upgrade and database deletion. Cursor and index results also require authorization for the underlying primary records. |
| Cache Storage | Cache name and canonical request URL with method | Separate match, put, delete and enumerate. Fetching on a cache miss also requires a network grant. |

In this example the shell already owns the workspace draft provider and virtual
jar. The reviewer observes blue-project drafts and reads blue-project UI cookies.
It can keep its own session notes. The app's current route plays no part in a
storage-key decision.

```cem-ml
{cem-application @id=shell |
    {browser-policy |
        {export @api=local-storage @to=review @scope=workspace |
            {allow @key-mask="drafts/**" @operations="read subscribe"}
        }
        {export @api=cookies @to=review @scope=workspace |
            {allow @host=api.example.com @cookie-scope=host-only
                @path="/projects/**" @name-mask="ui-*" @operations=read}
        }
    }
    {cem-application @id=review @private |
        {browser-policy @scope=workspace @local-storage=shared @cookies=shared |
            {filter @api=local-storage |
                {allow @key-mask="drafts/blue/**" @operations="read subscribe"}
            }
            {filter @api=cookies |
                {allow @host=api.example.com @cookie-scope=host-only
                    @path="/projects/blue/**" @name=ui-theme @operations=read}
            }
            {filter @api=session-storage |
                {allow @key=layout @operations="read set"}
            }
        }
    }
}
```

**Storage keys.** Use `@key` for an exact key, including an empty key or a
literal asterisk. Use `@key-mask` for slash-delimited segment matching.
`drafts/*` grants direct entries and `drafts/blue/**` grants that prefix as
a whole key plus descendants. It excludes `drafts/blueprint`. Match the original
case-sensitive string before applying any physical storage prefix. Slashes are
ordinary characters with significance only to the mask. Preserve empty segments,
dots and percent signs literally. Never URL-decode or resolve a storage key.
For IndexedDB, key masks apply only to string keys. Numbers, dates, binary and
array keys require typed exact or range selectors in a future adapter. A string
mask cannot authorize them by coercion. [Web Storage](https://html.spec.whatwg.org/multipage/webstorage.html) · [IndexedDB keys](https://www.w3.org/TR/IndexedDB-3/#key-construct)

**Implemented storage policy.** The runtime compiles `local-storage`,
`session-storage` and `named-store` rules at application admission. Direct
Web Storage views provide keyed `read`, `set`, `remove` and `subscribe`.
The named-store adapter also supports `enumerate` and `clear` and keeps its
existing conditional-write contract. Match each operation and key in every
applicable layer. Keep changes to the declaration inert until a fresh
application admission.

A trusted host grant still selects the provider. If the issuer declares
exports for that API and recipient, an export must match the granted scope.
For named stores, the export scope is the recipient alias, and the optional
`lifetime` is `local` or `session`. Named-store filters can narrow a single
alias or lifetime. Omitting both applies the filter to every named-store
binding for that app. Existing host grants continue to work when there are
no exports for the recipient and API. The recipient's filters and any exact
key set in a host grant still apply.

A rule can omit both key selectors to authorize the operation for all keys.
An exact `@key` preserves empty strings and literal asterisks. A bare `*` in
a mask matches one nonempty segment. A terminal `**` includes all descendants
and the prefix key itself. Named-store `clear` requires a selector-free
`clear` rule in every declared layer and a whole-store read/write host grant.
Enumeration and notifications include only keys with both read and the
corresponding operation granted. The IndexedDB backend for durable named
stores stays inside that provider.

**Implemented browser group forwarding.** The trusted host can place a
per-service `delegate` ceiling on a grant for location, local storage or
session storage. `delegateCemApplicationBrowserServices` forwards the
issuer's original upstream provider to a mounted direct child with its own
scope alias. Each hop intersects the upstream storage layers, the issuer's
filters and the matching export. The child's filters apply on access. A grant
replacement or revocation invalidates every downstream binding issued from
that generation, including subscriptions. A downstream binding requires a
fresh forwarding call after replacement. Browser group forwarding carries
only these three services. IndexedDB uses the delegation contract below.
Cross-origin adapters use the separate, asynchronous provider contract below.

**Implemented IndexedDB policy.** The trusted host grants a logical database,
scope and fixed list of out-of-line-key object stores with
`grantCemApplicationIndexedDatabase`. A shared grant requires a direct child
opted into `indexed-db=shared` and a matching export. A private grant requires a
local filter and explicit host admission. The owning app and logical database
identify a separate physical database. The host's schema initializes a new
database. Applications receive a bound handle with `get`, `scan`, `count`
and atomic `write`. An optional host schema can define non-unique indexes
for `scanIndex` and `countIndex`.

Each rule names its exact `database`, `store` and `operations`. `key-mask`
matches strings only. Alternatively, `key-type` selects `string`, `number`,
`date`, `binary` or `array`. Use `key` for exact matching or `lower` and/or
`upper` for inclusive bounds in IndexedDB key order. Number literals use
JSON, dates use canonical ISO UTC, binary literals use even-length hex, and
arrays use JSON pairs of type and encoded value. For example,
`[["string","draft"],["number","1"]]` selects the compound key
`["draft", 1]`. The key type must match before comparison.

Scans and counts include a record only when every layer allows both the
requested operation and `get` for that record. A write batch preflights every
mutation and commits in one native transaction. A selector-free `clear`
rule must cover the whole store in every applicable layer. Revocation
aborts in-flight work before native commit and suppresses later read
delivery. Committed writes retain their effect.
[IndexedDB keys and transactions](https://www.w3.org/TR/IndexedDB/)

**Index rights.** `index-scan` and `index-count` require an exact index name.
The ordinary key selectors in that rule apply to the underlying primary key.
Prefix a selector with `index-` to constrain the index key independently.
For each cursor entry, the complete index rule must match in every layer
and the primary key must also pass the ordinary `get` grant. Optional query
keys are exact. Index scans return primary keys and values in cursor order.
Counts include only entries that would be visible to the corresponding index
operation, including repeated entries for a multi-entry index. Unique indexes
are excluded because a uniqueness conflict can disclose an unreadable row
through a write-only grant.

**IndexedDB delegation.** A trusted host can attach a `delegate` ceiling to
an IndexedDB data grant. Each entry names a store and its forwardable
operations. Index operations require an exact index name. Omitted rights
are available only for direct use where the app's policy permits them.

```js
grantCemApplicationIndexedDatabase(shell, editor, {
    database: 'workspace',
    scope: 'records',
    stores: ['drafts', 'audit'],
    delegate: [{ store: 'drafts', operations: ['get', 'scan', 'count'] }]
});
delegateCemApplicationIndexedDatabase(editor, preview, {
    fromScope: 'records',
    scope: 'draft-preview',
    stores: ['drafts']
});
```

A forwarding call selects a live incoming alias and a subset of its
delegable stores. The mounted direct child opts into shared IndexedDB and
has a matching authored export from its immediate container. The effective
rules intersect every upstream export, filter and delegation ceiling with
the new export and recipient filter. Primary-key and index selectors
continue to apply independently. An optional downstream `delegate` ceiling
can narrow a further hop.

The delegated handle uses the original physical database, schema and native
generation. Ancestor revocation or replacement fences descendants and aborts
transactions before commit. A native schema change or deletion retires the
entire generation. Fresh grants at each hop are required to use a replacement
generation. Maintenance uses its own host authority.

**Schema upgrades and database deletion.** Any application data grant can
initialize its host-defined schema on first use. Reissuing a grant with a
different definition rejects the mismatch in an existing database.
Application handles and their policy declarations carry no upgrade or
database-deletion rights. A whole-store `clear` has no schema effect.

Trusted hosts get a maintenance handle with
`getCemApplicationIndexedDatabaseMaintenance(owner, database, right)`. The
right is either `upgrade` or `delete`. The handle pins the owner partition,
logical database and durable generation. Neither right can be acquired from a
data grant. Upgrades add stores and non-unique indexes in a native versionchange
transaction. Attempts to remove or redefine existing schema roll back.

Database operations hold a shared Web Lock while using the native database.
Maintenance holds the same lock exclusively and advances the durable generation
before submitting the native operation. A blocked callback reports progress.
Deletion remains pending until IndexedDB reports completion, and the durable
tombstone prevents recreation. A trusted host can explicitly provision a new
generation by upgrading the retired database with a fresh maintenance handle.
Data access then requires a new grant. If a native outcome was interrupted,
the pending record keeps data access closed. A fresh maintenance handle can
retry the same upgrade schema or resume deletion.
[Web Locks coordination](https://www.w3.org/TR/web-locks/) ·
[IndexedDB versionchange and deletion algorithms](https://www.w3.org/TR/IndexedDB/#database)

**Implemented Cache Storage policy.** A trusted host installs one adapter with
`grantCemApplicationCache(owner, recipient, { cache, scope })`. Private grants
use the owner's filter. Shared grants require a direct child opted into
`cache-storage=shared`, a matching export and the child's filter if declared.
`getCemApplicationCache(application, scope)` returns the bound handle.

Each rule names an exact cache and `method=GET`, with a scheme, host and path
using the destination grammar above. An omitted port uses the scheme default.
An omitted query matches URLs without a query. A rule can specify an exact query
including the leading question mark or use `query=any`. Keys are canonical
absolute HTTP(S) URLs with fragments removed. Match checks the full key.
Enumeration exposes only keys admitted for both match and enumerate. Put and
delete return completion without reporting whether the key previously existed.

The adapter stores status, headers and body bytes from supplied responses in
a separate IndexedDB partition so a mixed put/delete batch can preflight every
key and commit atomically. It does not open the browser's Cache Storage
namespace or fetch on a miss. Header variants, opaque and redirected responses,
partial responses and native response provenance are outside this profile.
Cookie-setting headers are excluded. Revocation fences pending batches and
read delivery. [Native Cache interface and batch semantics](https://www.w3.org/TR/service-workers/#cache-interface)

**Cookie scope.** Select the virtual jar first. Apply the host grammar above
to the cookie domain and the path grammar to the cookie path. Use `@name`
for an exact cookie name or `@name-mask` for a case-sensitive name glob.
For a read at a URL, check the URL and the cookie identity and apply native
domain, path, security and partition eligibility. A host-only grant cannot
create or remove a domain-wide cookie. For writes, prove that the **entire
delivery scope** of the proposed cookie is permitted. A grant for
`/projects/blue/**` must refuse a cookie scoped to `Path=/projects`, even
when the app currently displays the blue project. Refuse an operation whose
delivery scope the adapter cannot establish. Keep HttpOnly values opaque to
CEM readers, including through enumeration and change events.
[Cookie domain and path matching](https://www.rfc-editor.org/rfc/rfc6265.html#section-5.1)

The implemented virtual jar is memory-backed and scoped to the granting
application and host-selected jar ID. Distinct jar IDs are separate partitions.
The trusted host installs a binding with
`grantCemApplicationCookieJar(owner, recipient, { jarId, scope })`. A shared
binding needs a direct child opted into `cookies=shared` and a matching export
and scope. A private binding needs an explicit same-app grant and a local
filter. The application gets only its bound handle via
`getCemApplicationCookieJar(application, scope)`. Bindings and cookies are
discarded with their owning instance. Trusted host code can provision values,
including opaque HttpOnly entries, through `seedCemApplicationCookie`.

Read and subscribe require a matching URL and cookie identity. Enumeration and
subscriptions each need their own operation in addition to read. A write or
removal requires a terminal recursive path rule to cover every descendant of
the cookie path. Domain cookies additionally require a recursive host rule
whose suffix is a strict ancestor of the cookie domain. Secure cookies are
available only at HTTPS URLs. Writes are synchronous and queued notifications
recheck the grant before delivery. Revocation preserves already committed
writes. The adapter uses virtual identities and does not attach request
credentials or ingest response cookies. Network integration needs its own
credential authority and eligibility checks, including public-suffix and
request-context rules.

**Operations spanning two APIs.** A credentialed request needs the network grant
and authority to attach credentials for that destination. A cookie received
from a response also needs authority to update the jar. Recompute those rights
for each redirect. Browser Fetch cannot select native ambient cookies by
cookie name or expose individual Set-Cookie response headers to app script.
Use an enforceable host-managed jar or issue a credential-omitting request
when the caller permits it. Otherwise refuse before sending.
[Fetch credentials](https://fetch.spec.whatwg.org/#credentials) · [Forbidden response headers](https://fetch.spec.whatwg.org/#forbidden-response-header-name)

**Operations over multiple entries.** Filter enumeration, counts, cursor results
and subscription events before exposing keys, values or metadata. Subscribe
requires read access to each delivered resource. A write-only caller receives
the same acknowledgment for an insert, replacement or removal and cannot
request the old value, an existence test or a version precondition. Clearing a
store, dropping a database or upgrading a schema requires an explicit right
over the whole affected resource. A partially authorized atomic mutation fails
before any write. If the provider cannot enforce these semantics, deny that
operation. [Existing shared-store contract](../packages/cem-components/docs/application.md#shared-storage-access-and-commit-order)

**Revocation for data APIs.** Fence handles, transactions and subscriptions
with the same grant generations as connections. Recheck queued mutations at
the provider's commit boundary. Abort uncommitted work when revocation wins.
When commit wins, preserve its authorized effect and record its disposition
even if the app closes before acknowledgment. Suppress later reads and queued
notifications from that generation. Reopening the same alias requires a fresh
binding.

## Redirects and live connections

**Default to refusing redirects.** `@redirect=checked` permits a
trusted adapter to follow an HTTP GET or HEAD redirect only when every applicable
layer permits following it. Resolve each target against the previous URL and
authorize the complete next request before contacting it. Recheck the actual
method, effective port, path, credentials and header policy at every hop.
Keep one bounded hop budget across the chain. A denial stops the chain before
the target receives a request. Keep the existing POST redirect refusal.

Browser Fetch exposes an opaque redirect to ordinary script in manual mode.
Use `redirect: "error"` for direct browser requests unless an admitted transport
can inspect and authorize each hop before sending it. Checking the final URL
after automatic following is too late. A mediated transport also needs its own
endpoint policy. [Fetch redirect processing](https://fetch.spec.whatwg.org/#http-redirect-fetch) · [Opaque redirects](https://fetch.spec.whatwg.org/#concept-filtered-response-opaque-redirect)

Scope grants by transport. V1 candidates are HTTP, event streams and WebSocket.
HTTP rules name their methods explicitly. Event streams use GET. WebSocket rules
use the logical `ws` or `wss` scheme. Credentials default to omitted and require
separate explicit host authority wherever the adapter uses them. A credentials
rule is a ceiling. An `include` grant also admits a request that omits credentials. Native WebSocket
handshakes include credentials and refuse redirects. Admit that adapter only if
the grant permits its credential behavior. Use a controlled stream reader when
native EventSource would hide a redirect or automatic reconnect.
[WebSocket handshake](https://websockets.spec.whatwg.org/#opening-handshake) · [EventSource processing](https://html.spec.whatwg.org/multipage/server-sent-events.html#processing-model)

**Revocation takes effect at the grant boundary.** When an issuer withdraws or
replaces a grant, invalidate that generation and its dependent leases before any
new send, retry, callback or publication. Abort pending fetches and body readers,
close event streams and sockets, discard application-queued sends and suppress
late data. Publish one terminal `grant-revoked` result to the still-live owning
app. Siblings using independent grants continue. A replacement grant permits a
newly authorized open. It never revives an old handle or retries a write.
Bytes already sent or handed to the browser for transmission can still reach the
peer. Completed remote work and data already delivered remain effective.
[WebSocket close semantics](https://websockets.spec.whatwg.org/#dom-websocket-close)

## Browser implementation

The trusted host calls `grantCemApplicationNetwork(null, root, ceiling)` with
an out-of-band `export` element targeting the mounted root. For each embedding
edge it calls `grantCemApplicationNetwork(container, child)`. The runtime
selects the container's snapshotted export by recipient ID and scope, intersects
it with the child's filter and returns a generation-specific `revoke()` handle.
Reissuing an ancestor grant requires reissuing dependent child grants.

`openCemApplicationHttpResource(consumer, request)` supplies guarded HTTP to
host services. Declarative `http-request` resolves its owner at initiation.
The same grant checks cover app-bound GraphQL requests, compiled declaration
assets, external declaration and template reads, and retained stylesheet reads.
Application HTTP reads use the guarded transport. The runtime option
`applicationHttpHop` is for a trusted transport that honors the abort signal and
exposes each redirect without following it. Direct browser Fetch refuses redirects.
`openCemApplicationWebSocket(consumer, url, events)` guards native socket
opens, sends and incoming messages and requires `credentials="include"`.

The [browser check](../packages/cem-elements/tests/application-network.mjs) runs
against two loopback endpoints in Chromium and Firefox, in light DOM and
same-origin frame hosts. Run `nx run cem-elements:test:application-network`.
The complete consumer inventory, browser-initiated subresources in rendered DOM
and CSS, native EventSource, worker and SSR grant propagation, and cross-origin
network bridges remain implementation work. Existing page-level code outside a
mounted application continues to use its host's page policy. Cookie and
storage resource masks remain at the design stage.

## Cross-origin provider grant contract

A cross-origin iframe starts with no host providers. A trusted host offers one
terminal alias after the iframe's initial load. The offer names a directly
owned iframe, an exact HTTP(S) origin, a recipient app ID, a service family and
an app-local scope alias. Each side calls its runtime in its own document.
The guest connects from a uniquely named root
`cem-application` and supplies the exact parent origin. The app ID selects a
recipient within the frame. The browser origin and that specific frame's
WindowProxy authenticate the request. Documents and scripts at the same
granted origin are part of the same trust principal.

```js
// Host, after the child iframe loads.
const lease = grantCemApplicationCrossOriginProvider(host, iframe, {
  api: 'named-store',
  origin: 'https://editor.example',
  recipient: 'editor',
  scope: 'drafts',
  storeId: 'workspace',
  kind: 'session',
  read: true,
  write: false,
  subscribe: true,
});

// Guest. The connection may wait for the host offer.
const connection = await connectCemApplicationCrossOriginProvider(editor, {
  api: 'named-store',
  scope: 'drafts',
  parentOrigin: 'https://host.example',
});
const drafts = getCemApplicationSharedStore(editor, 'drafts');
```

- **Named stores.** The host selects the original provider, lifetime, and
  read, write, subscription and optional key rights. A matching host
  `export api="named-store" to="editor" scope="drafts"` is required.
  The guest runtime contributes any matching local filters. Each operation
  is evaluated against the intersection. Write-only bindings retain opaque
  results and cannot use version-conditional writes. Subscription setup and
  delivery retain the underlying grant's key-visibility and ordering rules.
- **IndexedDB.** The offer specifies `api: 'indexed-db'`, `fromScope` and
  `stores` instead of named-store rights. The issuer must hold a live
  IndexedDB binding with an explicit delegation ceiling for those stores.
  The offer retains the original database and native generation. The
  upstream layers, delegation ceiling, matching host export and guest
  filters all apply. The guest declares `indexed-db="shared"` with the
  offered scope and resolves it through `getCemApplicationIndexedDatabase`.
  The facade exposes the existing asynchronous data operations, including
  atomic mutation batches. Maintenance and further delegation are outside
  the grant.

The guest can request discovery before or after the host offers a grant.
The host's versioned invitation carries a fresh challenge for that offer.
The guest verifies the parent window and origin, then returns the challenge
and transfers one end of a `MessageChannel` to the exact parent origin.
The host verifies the source window, origin, service, recipient, alias and
challenge. It answers through that port and consumes the offer. Guest-supplied filters can only add restrictions
to the host's checks. The port carries allowlisted service calls, sanitized
error categories and authorized subscription events. Requests run in order.
Each connection allows up to 16 outstanding calls and 16 subscriptions.
Structured-clone payloads are limited to primitives, plain objects, arrays,
dates and binary buffers or views. Each payload allows up to 16 levels of nesting, 4,096 visited values and keys,
and 256 KiB of string and binary content. A handshake or call timeout after
10 seconds closes the connection. [HTML cross-document and
channel messaging](https://html.spec.whatwg.org/multipage/web-messaging.html).

`lease.revoke()` or `connection.dispose()` retires the connection and its
subscriptions. Replacing the offer, removing or changing the frame, a
subsequent frame load, page exit, or IndexedDB ancestor revocation also
retires the binding. The host checks liveness before execution and before
posting replies or changes. Messages posted while the grant was live can
still arrive before the close notification. A request that already committed can lose its acknowledgment when the
connection closes. The guest must reconcile through an authorized readable
binding before retrying an uncertain mutation. A later load or replacement
needs a fresh offer and connection.

Version 1 covers these two asynchronous provider facades. Cross-origin
declarative provider discovery, synchronous browser services, Cache Storage
responses and streams, and the application manager and command bridge require
their own contracts. The cross-origin wire never exposes native browser
handles or grants ambient access to the host's services. The cross-origin
browser check runs against independent loopback origins in Chromium and
Firefox with `nx run cem-elements:test:application-isolation`.

## Implementation acceptance

1. Inventory every network-producing CEM element and adapter. For each, prove
   that a denied operation produces zero hits at a controlled destination,
   including indirectly rendered resources and worker-initiated reads.
2. Exercise every matcher row, combining allowed hosts with disallowed ports,
   methods, paths and credentials. Cover IDNA, trailing dots, dot segments,
   ambiguous encodings and exact apex versus nested subdomains.
3. Run a three-level app and an independent sibling in light DOM and same-origin
   iframes in Chromium and Firefox. Check narrower grants, missing delegation,
   equal scope names, shared loaders and a cached response after revocation.
4. Use two local endpoints to distinguish a refused first hop, a permitted
   redirect chain and a denied later hop. Count requests at each server.
   Direct browser Fetch must refuse the redirect when per-hop checks are unavailable.
5. Revoke an ancestor grant during a streaming read and during a socket
   session. Verify closure, suppression of queued delivery and reconnects,
   one terminal outcome, and uninterrupted delivery to the independent sibling.
6. Give two apps the same key strings in different partitions. Verify exact and
   masked local/session keys, a literal asterisk, filtered enumeration and
   subscriptions, write-only privacy and all-or-nothing refusal of a bulk mutation.
7. Give a child a host-only, blue-project cookie grant. Exercise a matching
   cookie, a sibling path, a broader Domain or Path write, HttpOnly filtering,
   and a credentialed request where only one of the two required grants exists.
8. For every additional adapter, test its indirect operations. Include an
   IndexedDB index scan or count, a Cache Storage network fill and revocation
   on either side of an atomic commit.
