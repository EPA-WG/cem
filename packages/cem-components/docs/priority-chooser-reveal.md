# Priority list reveal at first focus and local commits

**Fixture only. PS-01 remains open.** The [earlier geometry trace](priority-chooser-geometry.md)
found High clipped at 24 initial keys and three rapid second keys.
The [opt-in hook](../../../tools/cem-components/priority-chooser-geometry.mjs)
checks the retained list at the first trusted measurable focus of the
initial opening and just after local marker writes in either opening.
The [existing reopening hook](priority-reopen-scroll.md) still owns
second admission.

The hook requires a modal dialog with focus inside it and, for local
writes, focus on the list. One enabled row must match the live value,
selection, active marker and active descendant. The disposable fixture
uses the three known label names. It scrolls only the list by the
distance to the nearest clipped edge. It never changes the selection.
The geometry trace retains the **before** sample at focus or commit and
adds a separate **after** sample. Both request guards, both scalar
checks, active markers, late patch protection, native defaults and
batching remain in place. No application or component code changed.

## Keyboard results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran the same 12 profiles
as the earlier trace. No sampled key exposed clipping. Each movement
below was 2 CSS px. The list retained its 144px client height, 148px
scroll height and three 48px rows.

| Profile | Sequences | First focus moves | Local moves | First key mismatches |
| --- | ---: | ---: | ---: | ---: |
| Fresh 320px | 48 | 21 | 24 | 0 |
| Reused 320px and 1280px, including veto | 192 | 2 | 10 | 1 |
| Consecutive keys at 320px | 48 | 0 | 2 | 0 |

All 288 first-focus checks and 527 local marker checks preserved
focus, list bounds, page scroll and ancestor scroll. High fit at input,
change and keyup after local changes. Immediate reopening also remained
clear. These synchronous samples cannot establish frame paint or spoken
output. The main profiles retained 480 aligned launcher returns and
192 vetoes. Both lists settled correctly in all 288 sequences.

The chooser differed from the intended setup selection at ten first
focus samples and ten initial Shift+Tab samples. The sets can overlap.
None of the first-focus mismatches triggered scrolling. One mismatch
remained at the first endpoint key. All 12 runners still exited 1.
Keep all 288 strict closed-selection failures and the 111 main and 23
consecutive hidden marker mismatches at page return.

## Retained selection evidence

In the reused 320px Firefox ordinary-close profile, zero-based trial 9
started with High on the original. The chooser showed Low at focus and
Shift+Tab. The focus hook moved the list by zero. At the ready sample
and Home key, the owner and both live values were High at revision 34.
The chooser still marked Low. Home changed the live value to Low,
emitting input and change with zero marker writes. The audit uses events
to distinguish this from a silent repeat. Both rows fit throughout.
These observations do not establish the cause of the stale markers.

## Reproduction

Use the [geometry profiles](priority-chooser-geometry.md#reproduction)
with revision `da30e76c`, a separate output directory and the additional
flag `--reveal-chooser`. Keep the 48 consecutive trials separate from
the ten main profiles. Run the same three reports for each group. Local
evidence is under `dist/reports/priority-reveal-01/`.

Run `node tools/cem-components/priority-chooser-reveal-check.mjs` for
the isolated browser controls. With the hook off and on in Chromium
and Firefox, the controls verified both scroll directions, focus,
nonzero horizontal and vertical offsets on the page and ancestors,
and no movement for a silent repeat. They also exercised disagreement
in live value, duplicate active or selected rows, a stale active
descendant, a disabled row and focus outside the list. The report
rejected 12 altered samples. Earlier reports reproduced and all 6,013
retained files matched their hashes.

## Next check

Trace the initial dense edit through the owner, dialog, chooser and
retained marker publications before and after the setup wait. Compare
reused Firefox at 320px with fresh pages. Preserve the first-key
failure even if subsequent runs converge. Stop before changing
scheduling or synchronization. Rapid launcher delivery and the
[paired-selection constraints](priority-ps01-review.md) remain open.
