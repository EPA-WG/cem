# Registry ancestry before SSR verification

**Fixture result.** Both valid cases adopted the server-rendered paragraph.
All 26 refusals in the final comparison left the server marker intact
and made zero writes to the verified-source map. The
[original findings](registry-lifecycle-review.md#server-receipts) remain
open against the tested package. Production code is unchanged.

## What the fixture checks

The [response override](../../../tools/cem-components/registry-ancestry-fixture.mjs)
checks the pending declaration's document, logical scope, registry element
identities, names and receipt against its original chain. It checks before
selecting a consumer for a source read, before and after canonical source
verification, and again at registration and publication. The existing
consumer and resource authorization checks still run. Verification belongs
to the exact declaration element.

The [browser scenarios](../../../tools/cem-components/registry-lifecycle-review.mjs)
use the CLI-generated path `a/middle/inner`. Replacing A with a same-named
element preserves the path string and direct parent. Across both browsers
the final fixture gave the following results.

| Change | Observed outcome |
| --- | --- |
| Replace A before the source read | No read or verifier call |
| Replace A after fetch, before consuming the response | One read, no verifier call |
| Replace A while the verifier is pending | Verification started, registration never started |
| Replace A at registration | Registration refused before definition or record publication |
| Replace the declaration with a copy lacking its source receipt | Neither element gained ownership or verification |
| Throw immediately before native definition | No record write, constructor or owner |
| Leave the declaration and registry intact | One source read with credentials omitted, one verification write and successful adoption |

The other seven scenarios cover missing or wrong registry paths, missing
source receipts, late source or path removal, a registry move and direct
parent replacement. All were refused.

## When to publish verification

Each row covers 14 cases per engine in Chromium 148.0.7778.96 and Firefox
150.0.2. Both paired runs used identical saved packages and generated SSR
markup. Their packed SSR results matched exactly and are counted once.

| Loader or fixture | Valid adoptions | Stale adoptions | Refusals | Writes on refusal | Records left on refusal |
| --- | ---: | ---: | ---: | ---: | ---: |
| Saved package | 2 | 8 | 18 | 2 | 2 |
| Previous loader fixture (`control`) | 2 | 0 | 26 | 10 | 10 |
| After awaiting registration (`late`) | 0 | 0 | 26 | 0 | 0 |
| Before definition with rollback (`ancestry`) | 2 | 0 | 26 | 2 | 0 |
| Immediately after successful definition (`commit`) | 2 | 0 | 26 | 0 | 0 |

A refusal here means the declaration never acquired a definition. Both
valid `late` cases got a definition but failed adoption with
`cem.ssr.resume_declaration_resource`. Waiting for the registration promise
delayed publication too long. Writing before definition required removing
a provisional record on both injected failures. The final candidate
writes after the definition succeeds, before stylesheet work can delay
settlement. No proof lookup was observed inside the native definition
call in these cases.

## Verification and limits

The [SSR audit](../../../tools/cem-components/registry-ancestry-report.mjs)
checks event order, reads, diagnostics, ownership, host visibility, original
paragraph identity, server markers and final records. Local run `01` passed
and eleven individually altered captures triggered assertions. The two
inline comparisons and the matching SSR controls reproduced 76 observations
from lifecycle run `04` after excluding the new event traces.

The inline audit still exits 1 for the [four stale styles](registry-lifecycle-review.md#registry-changes-and-style-handoff).
Each comparison preserved live duplicate rejection, style handoff in all
ten fixture documents and super-compact sizing within 0.1 CSS px. The
Firefox worker fallback warnings and same-element retry observations remain
recorded. Earlier reports and checksums were replayed separately.

The result covers one external declaration in one installed module graph.
It does not establish behavior for all adoption groups or mutations inside
a successful native definition. The [filtered observer comparison](registry-style-review.md)
tested registry names and receipts without inserting a host. See the
subsequent [runtime verification](registry-loader-adoption.md).

## Reproduction

Use the [lifecycle prerequisites](registry-lifecycle-review.md#reproduction)
and a fresh run identifier. The collector retains each variant separately.

```sh
set -e
base=dist/reports
run=fresh
for mode in control late ancestry commit; do
  node tools/cem-components/registry-lifecycle-review.mjs "$base/registry-ssr-$mode-$run" \
    "$base/icon-dependencies-pack-01" "--ssr-$mode"
done
node tools/cem-components/registry-ancestry-report.mjs "$base" "$run"
# Separate inline audit with the four open style findings.
node tools/cem-components/registry-lifecycle-report.mjs "$base/registry-ssr-commit-$run" --inline
```
