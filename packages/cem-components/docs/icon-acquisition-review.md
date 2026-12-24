# Explicit and automatic icon and button acquisition

**Fixture only.** The [proposal](icon-dependency-design.md) let a page
declare its first compatible icon or button before, during or after an
automatic request. A second authored declaration still received
`cem-element.registry_same_scope_duplicate`. The installed packages,
production syntax and component sources are unchanged.

## What ran

The [collector](../../../tools/cem-components/icon-acquisition-review.mjs)
loads a fresh page for each packed control and candidate. It uses the
same five archives as the final [shared loader verification](registry-loader-adoption.md).
Playwright serves the extracted files locally. The candidate substitutes
two JS responses in memory. Its [fixture](../../../tools/cem-components/icon-acquisition-fixture.mjs)
moves the five known leading nested instructions into proposed template
metadata before parsing the selected source. The original loader still
resolves fragments, computes effective bases, compiles declarations,
defines native elements and installs styles.

The fixture serializes publication by page root and tag while allowing
reads to overlap. Only internal detached requests can borrow a compatible
definition. They leave the authored registration slot free. An explicit
claim uses the existing collision decision. Managed styles can fall back
to a requesting declaration until an explicit owner arrives. The fixture
retains those relationships for the document's lifetime.

| Matched cases across Chromium and Firefox | Pairs | Observation |
| --- | ---: | --- |
| Single button and siblings, individual XHTML and bundle fragment | 8 | The button alone acquired the icon. A sibling link reused it. |
| Gallery page and gallery navigation | 4 | Each rendered header and its Theme switch shared the same button. |
| Explicit icon with an individual button | 8 | Both serial orders and both reversed completions preserved the explicit slot. |
| Explicit button with navigation | 8 | Navigation, Theme and the two header declarations shared one button and one downstream icon. |
| Explicit icon and button together in a second runtime | 4 | Both orders preserved one constructor and style set per tag across the shared root. |

The navigation cases render a collapsible navigation control and a Theme
trigger. They also register the two header declarations without instantiating
them. The dedicated header cases render each header. The two-runtime cases
use a second declaration tag for explicit bundle owners. Both runtimes use
the same document, logical root and installed module graph.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 completed 32 pairs, 64 fresh
documents in total. Counts in each column are from its own 32 documents.

| Check | Packed control | Fixture |
| --- | ---: | ---: |
| Duplicate diagnostics at the measured startup snapshot | 68 | 0 |
| First explicit claims added after the startup snapshot and accepted | 0 of 24 | 24 of 24 |
| Deliberate second authored claims refused | 64 of 64 | 64 of 64 |
| Expected controls with glyph, `aria-label` and resolved bases | 60 of 60 | 60 of 60 |

The [audit](../../../tools/cem-components/icon-acquisition-report.mjs)
checks the runtime owner map alongside diagnostics. It checks individual
source URLs on the hosts and each selected candidate edge, including the
bundle's `xml:base` and the second hop from button to icon. The candidate
recorded 88 dependency handles across all documents. Each effective button
acquired the icon once. All 60 pairs of control dimensions agreed within
0.1 CSS px in super-compact density with a zero coupling zone. The same
managed nodes moved to late explicit owners. Styles were measured after
host use because a declaration alone need not have mounted its styles.

For the eight reversed completions, the collector held both actual source
reads before parsing. It released the later request first and waited for
its resolved template and base before releasing the earlier request.
The fixture published the first reservation in all eight. These are
controlled response orders, with no claim about natural network timing.

## Evidence and limits

Local `dist/reports/icon-acquisition-*` directories keep the pilot runs
and intermediate captures separate. Run 01 gated parsing only. Run 02
stopped in the packed Chromium control when the barrier interpreted a
nested relative URL against the page. Run 03 used the resolved source
reference and completed the comparison. Run 04 added direct ownership
checks and supplies the table above. The audit rejected 12 altered
copies covering ownership, order, source, styling and controls.
A separate two-runtime pilot captured five additional icon
declarations with no diagnostics during late menu creation. Their ownership
was unverified in that pilot. The measured controls cover the initial
header, navigation and button output. Popup readiness and keyboard timing
remain separate.

The original [consumer](icon-dependency-review.md#observed-registration-and-focus)
and [scope](icon-scope-review.md#browser-evidence) failures remain recorded.
Both consumer reports and the scope report replayed with identical logs
and exit code 1. Keep the gallery timeouts, extended observations, early
zero-size focus and Firefox bundle navigation misses open.

The candidate assumes a known acyclic graph and one compatible read
policy. This run does not establish safe cancellation, rollback, release,
named-registry support, SSR, compiled admission or behavior on unavailable
resources. No production change follows from these results alone.

**Next** — test the same bytes under a different source base in both
orders, plus wrong targets and invalid authority. Require refusal before
acquiring a handle or moving a style. Then check cancellation, cycles,
failed definition, disposal, last release and remount. Compare slow,
missing and denied icon loads before deciding whether native button
creation may wait for the icon.

## Reproduction

Use a fresh output directory with Playwright Chromium and Firefox and
the archived packages from the shared loader run. Omitting the archive
argument packs local builds and constitutes a different baseline. The
fixture checks its patch anchors and stops on an unexpected loader shape.

```sh
out=dist/reports/icon-acquisition-fresh
saved=dist/reports/registry-adoption-02/archives
node tools/cem-components/icon-acquisition-review.mjs "$out" "$saved"
node tools/cem-components/icon-acquisition-report.mjs "$out"
```
