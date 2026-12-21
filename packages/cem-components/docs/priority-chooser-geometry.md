# Priority chooser visibility at focus and local selection

**PS-01 remains open.** The unpaired fixture can commit High before the
list scrolls. With the list at its starting offset, the last 2 CSS px of
the row fall outside the list. The page viewport contains the list.

## Geometry and timing

The [listbox styles](../src/components/cem-select/cem-select.xhtml)
allocate three row heights to a border box. Both engines measured three
48px rows, a 144px client height, zero border and 2px of block padding
at each end. The scroll height is 148px. High ends at 146px relative
to the list top at offset zero. At offset 2px it ends exactly at the
client edge and Low starts at the top. The trailing padding can remain
outside the visible area.

The [render hook](../../cem-elements/src/lib/choice-select-capability.ts)
already moves just the list to the nearest edge. When the dialog is
closed, both row and list bounds are zero. A render then cannot reveal
High. Opening need not produce another render before the first key.
Reused lists often reopen at offset 2px even when hidden reads were zero.
Local marker writes take effect before input and change. The queued
render can follow keyup or even the next key.

## Keyboard evidence

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 24 sequences per
profile. The main comparison used fresh documents at 320px and reused
documents at 320px and 1280px, with ordinary and vetoed closes on
reused pages. A separate 320px reused-page run sent three alternating
Home and End keys without settlement waits between them.

| First opening | Sequences | Selected High clipped at first focus | High clipped at first endpoint key | Changes to High clipped through keyup | Still clipped at next key after change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fresh | 48 | 23/23 | 23/24 | 24/24 | 0 |
| Reused, including veto | 192 | 1/96 | 1/96 | 10/96 | 0 |
| Consecutive keys | 48 | 0/23 | 0/24 | 6/72 | 3 |

Focus counts use the actual live and selected row. At first focus the
chooser differed from the intended starting value in six main trials
and three consecutive trials. Those differences cleared by the first
endpoint key. Count an offscreen inactive High separately from a
clipped selection. All 24 first-key misses followed a hidden High
render without another measurable render before the key.

All 34 clipped main changes stayed clipped through input, change and
keyup. The next visible render moved the list from 0 to 2px before
Escape. In the consecutive run the second key encountered High clipped
twice in Chromium and once in Firefox. These are synchronous geometry
samples. They cannot establish which frames reached the screen.
Reading layout can also affect timing.

The [immediate reopening fixture](priority-reopen-scroll.md) already
reveals the row before this focus observer runs. It moved the list in
144 of 288 reopenings. All reopened selections fit. Keep the
[paired initial entry experiment](priority-entry-scroll.md) separate.

All 12 runners retained exit 1. All 288 sequences recorded the strict
closed-selection failure. Hidden selection lag at page return affected
103 main and 23 consecutive trials. The main comparison aligned all
480 launcher returns, respected 192 vetoes and settled both lists in
240 trials. No guard, active-marker correction, native default, sizing
rule or batching behavior changed.

## Reproduction

Use the [silent repeat procedure](priority-silent-repeat.md#reproduction)
with revision `247ac87d`, a fresh output directory and
`--trace-chooser-geometry`. For the two consecutive profiles add
`--rapid-endpoints` only to ordinary reused 320px runs. Run the
second-return and exposure reports separately for each set, including
`--keyup` for exposure. Pass each set of JSON files to the
[geometry audit](../../../tools/cem-components/priority-chooser-geometry-report.mjs).

```bash
out=dist/reports/priority-geometry-01
node tools/cem-components/priority-chooser-geometry-report.mjs "$out"/{fresh,reuse,veto}-*/second-return.json
node tools/cem-components/priority-chooser-geometry-report.mjs "$out"/burst-*/second-return.json
```

The audit rejected seven altered samples. Earlier comparisons reproduced
and 5,933 retained files matched their hashes.

## Decision

Test the existing nearest-edge calculation in the unpaired fixture at
first measurable focus and immediately after local marker changes.
Require agreement between live selection, active row and ARIA markers.
Keep stale initial values separately visible in the report. Compare
against these traces with unchanged page and ancestor offsets, native
focus, cancellation and ordinary rendering. Stop before implementing
this behavior pending approval. PS-02 remains blocked.
