# Visibility after remounting a named declaration

**An identical replacement acquired the original stylesheet in all eight
named cases. New hosts rendered in none of them.** Reconnecting the
original declaration instead restored rendering in all eight controls.
The lookup still inspected the detached original. No loader behavior,
component markup or sizing changed.

## One runtime, two ways to remount

The [collector](../../../tools/cem-components/registry-remount-review.mjs)
installed a single runtime per document and let the declaration elements'
connection callbacks perform registration. Each case used either a styled
inline template or the packaged `components.xhtml#cem-icon` fragment.
The original declaration was a direct child of the page, registry A or
a registry nested inside A. A sibling registry B stayed separate.

Each result below pairs an untouched package document with a second
document tracing the same operations. The trace observed which element
[instance lookup](../../cem-elements/src/lib/cem-elements.ts#L10327)
consulted. It also evaluated the existing
[visibility predicate](../../cem-elements/src/lib/cem-elements.ts#L2482)
on each candidate separately, leaving the actual selection unchanged.
All 24 pairs matched on registration, host results, sizing and styles.

| Declaration location | Fresh host rendered after original reconnect | Fresh host rendered after identical replacement |
| --- | ---: | ---: |
| Page | 4/4 | 4/4 |
| Registry A | 4/4 | 0/4 |
| Nested registry | 4/4 | 0/4 |

Counts cover Chromium 148.0.7778.96 and Firefox 150.0.2 with both
declaration forms. Each location was checked from the page, A, its inner
registry and B. A permits its own descendants, including the inner
registry. The inner registry excludes A itself. No out-of-bound host
rendered. All 24 live duplicate challenges and 24 claims from B were
rejected with their respective same-scope and browser collision diagnostics.

## What changed when the original returned

Both elements were bound to the same compiled declaration. The original
element's recorded registry was still A or the inner registry. Its current
registry was null after removal. That mismatch failed the visibility check.
The connected replacement passed the same check for the intended hosts.
Page declarations had no named owner to mismatch and kept resolving even
during the gap without styles.

In each named replacement case the same constructor survived the entire
sequence. The following observations are for a new host inside the
intended registry at each step.

| Connected declarations | Original style node held by | Fresh host rendered |
| --- | --- | ---: |
| Original before removal | Original | 8/8 |
| Neither | Detached | 0/8 |
| Replacement | Replacement | 0/8 |
| Replacement plus reconnected original | Replacement | 8/8 |
| Replacement alone again | Replacement | 0/8 |
| Original after replacement removal | Original | 8/8 |

The three middle steps kept the stylesheet on the replacement while
visibility followed the original's connection. Hosts rendered before
the gap retained their content. When styled, they matched the initial
geometry within 0.1 CSS pixels. Super-compact density and a zero coupling
zone were preserved. The four newly connected icon hosts at the failing
declaration locations measured 0×0 with the stylesheet present.

**Recovery is a separate observation.** The eight hosts first connected
at the failing declaration locations stayed blank after the original
returned. Reconnecting those same hosts then rendered all eight. Their
earlier `cem-element.registry_unavailable` diagnostics remained recorded.
The fixture uses reconnection to isolate the failure. It adds no automatic
host reconnection or retry.

## Next review

Review a bounded loader correction against the [unscoped comparison](registry-alias-review.md)
and [cross-runtime admission findings](registry-admission-review.md).
Separate the identity and lifetime of the compiled declaration from the
live owner used to validate visibility. Require a compatible accepted
owner in the original registry and preserve the existing ancestry,
duplicate, disposal and style handoff checks. Account for moved elements,
last-owner removal and aliases in other runtimes. Keep recovery of
previously refused hosts a separate decision. Stop before adoption.

## Reproduction

Use built playground dependencies and a fresh report directory. An
optional second collector argument selects saved npm archives with a
SHA256SUMS manifest.

```sh
d=dist/reports/registry-remount-fresh
node tools/cem-components/registry-remount-review.mjs "$d"
node tools/cem-components/registry-remount-report.mjs "$d"
```

The [report](../../../tools/cem-components/registry-remount-report.mjs)
exits 1 for retained remount failures. It also lists six Firefox inline
pairs with a worker startup fallback warning. The earlier alias and
admission failures remain open. Local `dist/reports/registry-remount-*`
retains the 48 documents' results, audit, process logs and checksums.
