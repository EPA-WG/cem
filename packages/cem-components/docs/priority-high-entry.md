# Recorded High request at Priority entry

The [previous live run](priority-low-reopen.md) did not reproduce the
old High read. This controlled replay asks what happens if the model
consumes it at two precise points. It does **not** show that ordinary
queued work can interrupt a synchronous call to `showModal()`.

## Method

The [fixture](../../../tools/cem-components/priority-high-entry.json)
contains the six provenance records from row 5 of the Firefox 1280px
mouse report in `priority-high-01`, plus the original file digest and the
two recorded inputs. The [extractor](../../../tools/cem-components/priority-high-entry.mjs)
checks the source digest and owner-to-dialog chain. The historical
render tokens are isolated from the current trace. The live revision
4 capture from the original list remains authoritative for both guards.

The disposable module passes High and request 1 through the real
synchronous selection model once. It does not replay an entire worker
publication, mutate host attributes, assign selection directly or flush
pending renders. The audit requires a matching guard receipt and both
model writes around the assignment. It separates a fresh request from
a repeated request whose scalar changed.

The first injection precedes entry reconciliation. The second follows
the admission sample and precedes native opening and focus. Both use
the immediate launcher and wait for dialog visibility before the next
trusted click. This isolates selection from the 32 previous rapid misses.
Each browser runs mouse and emulated touch at 320 and 1280 CSS px,
crossing Escape and Done with High changes and Low repeats.

## Results

All 64 clicks reached the intended option. Both guards stayed enabled.
The chooser guard requires a current chooser capture. Revision 4 came
from the original, so the guard admitted the older High input.

| Injection | Fresh requests | Scalar repeats | Live Low at first focus | Live Low before edit | Correct High edits | Silent Low repeats |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before reconciliation | 27 | 5 | 32/32 | 32/32 | 16/16 | 16/16 |
| After admission | 29 | 3 | 0/32 | 6/32 | 2/16 | 4/16 |

After admission every first focus exposed live High while the selected
row, active descendant and visible outline still indicated Low. In six
Chromium trials the queued revision 4 read restored Low before the
click. The other ten Chromium and all sixteen Firefox clicks found
live High. Fourteen High edits produced no events and left the owner
on Low at revision 4. Twelve Low repeats published an input and change
pair and advanced the owner to revision 5. Fresh requests account for
13 lost edits and all 12 duplicate publications. One scalar repeat
accounts for the remaining lost edit.

All eight runners and the strict audit exited 1. Keep the 32 first-focus
failures, including the six later recoveries. Preserve the earlier
rapid misses, timeouts, hidden original marker failure and both
naturally observed Firefox High reads independently.

## Next check

Test delivery of the historical request through queued chooser work
after native opening and before the next edit. Record whether the real
model consumes it in that window, and when the revision 4 update arrives.
Keep forced ordering separate from natural observations. Stop before
widening guard eligibility or changing scheduling. PS-02 remains blocked.

## Reproduction

Follow the [visibility control](priority-low-reopen.md#reproduction)
at baseline `3545668a` with `--observe-open --low-reopen` and add
`--replay-high=recorded` to all eight profiles in a fresh directory.
To verify the extract, replace `recorded` with the original report path
in both commands. Preserve each nonzero runner exit and the audit JSON.

```bash
node tools/cem-components/priority-low-reopen-report.mjs --replay-high=recorded \
  dist/reports/priority-high-entry-01/run*/pointer-launch.json
```
