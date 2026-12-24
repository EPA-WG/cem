# Loader lifecycle checks

**Adoption remains blocked.** The [bounded loader fixture](registry-loader-fixture.md)
left a verified-source record after two refused registrations. In four
other documents a stale style still applied after lookup was refused.
The fixture and production loader are unchanged.

The [collector](../../../tools/cem-components/registry-lifecycle-review.mjs)
ran 14 scenarios in Chromium 148.0.7778.96 and Firefox 150.0.2. Each
pair used fresh documents with the same five saved packages, once as
shipped and once with the existing in-memory override.

## Upgrade and rollback

Both browsers connected a pre-existing in-scope host inside the native
`customElements.define` call. The logical registration, document entry
and owner were already visible. A second declaration submitted from
the connection callback received `registry_same_scope_duplicate`.
A sibling host outside the registry stayed excluded.

A separate run injected a synchronous exception immediately before the
native definition. All four documents reported `browser_define_failed`
and retained no constructor, logical registration, document entry,
owner, visible declaration or style. A fresh declaration succeeded.
Submitting the same failed element again returned true but left it
unregistered with the original diagnostic in all four documents. This
records the existing [early return](../../cem-elements/src/lib/cem-elements.ts#L2651).
Retry policy remains separate. The exception covers rollback before
browser registration, with no claim about undoing a native definition.

## Registry changes and style handoff

With a declaration inside `a/middle/inner`, the fixture blocked immediate
lookup, reconnect, peer ownership and fresh rendering in all six changed
documents. The package continued to resolve all six. Returning to the
original boundary restored rendering in all six fixture cases.

| Change | Fixture result before inserting a new host |
| --- | --- |
| Move `middle` under sibling B | No style remained in either browser. The move disconnected the old consumers. Restoration produced a new style node. |
| Rename ancestor A | The original style still applied after two animation frames in both browsers. |
| Remove the declaration's registry receipt | The same stale style still applied in both browsers. |

In the four attribute-only cases the text still had the declaration's
`rgb(1, 2, 3)` color. Inserting a fresh host caused reconciliation and
removed the style. The [ownership observer](../../cem-elements/src/lib/declaration-style-ownership.ts#L109)
watches child-list changes. The fixture checks eligibility during
reconciliation but attribute edits alone do not trigger it.

Across the ten inline fixture documents, the current style node transferred
to the replacement and detached after the last removal. All ten fresh
replacement hosts rendered. All ten package counterparts stayed blank.
Live duplicates were rejected. Rendered dimensions stayed within 0.1
CSS px of the paired initial host and the super-compact coupling zone
stayed at zero.

## Server receipts

The [CLI fixture](../../../tools/cem-components/registry-lifecycle-ssr.mjs)
generated a nested registry path, an external declaration receipt and
a server-rendered host. Playwright served the exact same-origin source
locally. Late mutations ran after the fetch response arrived and before
the loader consumed it.

| Scenario | Package and fixture observations in both browsers |
| --- | --- |
| Valid path and source | One read with credentials omitted. Adoption retained the original paragraph and cleared the server marker. |
| Wrong path, missing path or missing source receipt | Refused before a source read. |
| Remove the path or source receipt during loading, move the inner registry, or replace its direct parent with a same-named element | Refused after one read. No verified record or registration remained. |
| Replace ancestor A while keeping `middle`, `inner` and all path names | The package adopted the content. The fixture refused registration and left the server marker intact, but retained the verified-source record. |

The [post-fetch check](../../cem-elements/src/lib/cem-elements.ts#L3109)
checks the path and immediate parent. The runtime then records verification
before registration. The fixture's full ancestry comparison refuses
registration by recording a diagnostic and returning normally, so the
[exception cleanup](../../cem-elements/src/lib/cem-elements.ts#L3128)
does not run. Neither fixture case gained a constructor, ownership or
host visibility. Reuse of the retained record was not demonstrated.

The [follow-up comparison](registry-ancestry-review.md) tested full ancestry
validation and publication timing in a separate fixture. Both original
failures remain in this audit. The [filtered observer fixture](registry-style-review.md)
addressed the four attribute-only cases separately. The
[runtime verification](registry-loader-adoption.md) covers the adopted change.

## Reproduction

Use the [saved packages](registry-loader-fixture.md#reproduction-and-limits),
Playwright browsers and the debug CLI at `dist/target/cem_ml_cli/debug/cem-ml`.
Choose a fresh output directory.

```sh
out=dist/reports/registry-lifecycle-fresh
node tools/cem-components/registry-lifecycle-review.mjs "$out" dist/reports/icon-dependencies-pack-01
node tools/cem-components/registry-lifecycle-report.mjs "$out"
```

Run `04` collected 28 pairs with exit 0. The [audit](../../../tools/cem-components/registry-lifecycle-report.mjs)
reported the six open findings with exit 1. All ten Firefox inline
documents recorded worker startup fallback. Earlier runs remain local,
including two collector errors from sampling styles before render settlement
and the first 24-pair comparison. The final run measures the synchronous
upgrade inside definition and waits for rendering before sampling styles.
Checksums verified, twelve altered captures triggered assertions and the
earlier loader and failure reports reproduced their recorded results.
