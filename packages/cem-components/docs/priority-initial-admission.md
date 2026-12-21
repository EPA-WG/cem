# Reconciling Priority before the first native opening

**All 12 previously lost Home edits published Low once.** The owner
revision advanced once per edit. No delayed High assignment reversed
Low before Escape. These results apply to the disposable fixture.
The [original losses](priority-initial-home.md) remain open and PS-02
stays blocked.

## What changed

After native preparation, the [fixture](../../../tools/cem-components/priority-open-chooser.mjs)
checks the captured owner revision and verifies the original's live
value. It uses the existing reopening logic to synchronize the retained
chooser silently, including selection, active flags and active descendant.
It rechecks the revision and live value before calling the original
`showModal()`. The browser still handles focus, key delivery, dismissal
and return. The focus hook still scrolls only the list.

The [chooser guard](../../../tools/cem-components/priority-late-chooser.mjs)
previously cleared the history of an in-flight setup request at the
start of edit recording. It now reconstructs that request's origin from
the setup capture, owner snapshot, dialog data revision and projected
request writes available at the key. Subsequent publications continue
the same checks. This does not replay events or run the edit guards
during setup. Both request guards, both scalar checks, active markers,
late patch protection, ordinary batching and queued work remain enabled.
No application code changed.

## Matched keyboard evidence

Chromium 148.0.7778.96 and Firefox 150.0.2 repeated the eight 320px
profiles. Each cell below counts the 12 sequences where the original
changed from Low to High before the initial Home key.

| Wait after dense High | Wait after Shift+Tab | Previous Low captures | With initial reconciliation |
| --- | --- | ---: | ---: |
| Yes | Yes | 12 | 12 |
| Yes | No | 12 | 12 |
| No | Yes | 12 | 12 |
| No | No | 0 | 12 |

In the last row, the guard rejected six late High reads in Firefox and
four in Chromium. Chromium consumed one request before Home. One other
trial had no High request read through Escape. The 48 controls starting
on High also captured Low once each. Across all 192 sequences, including
96 starting on Low, the chooser needed 31 silent live-value updates.
All 192 chooser selections agreed with the owner at admission, first
focus and first key. Two first-focus reveals moved the list by 2 CSS px.
No sampled key showed clipping.

## Retained failures

All eight strict runners exited 1. Nine rapid trials retained the
`open selection` failure, three in Chromium and six in Firefox. At
Home the original behind the modal held High while marking Low. The
chooser was focused and aligned. Seven of these originals marked High
while holding Low at the later close request. All nine agreed on Low
before native focus returned. All 384 launcher returns aligned.

Keep the 192 hidden chooser mismatches at dense keyup and 77 at page
return. Both lists reached the expected final selection in all 192
sequences. These observations do not establish what was painted or
announced before the modal opened.

The two rapid return audits initially lacked original worker snapshots
created during setup and published after Home. Their original errors
are retained. The audit now includes only matching pending tokens and
rejects a token already published during setup. All eight return audits
completed with their strict failure counts intact.

## Reproduction

Use the [initial Home comparison](priority-initial-home.md#reproduction)
with revision `b749c0fd`, a separate directory and `--initial-admission`
added to each profile. Run the same three per-profile reports and the
combined audit.

```bash
node tools/cem-components/priority-initial-home-report.mjs dist/reports/priority-initial-admission-01/*/second-return.json
```

The audit rejected eight altered admission or guard records. Earlier
comparisons reproduced and all 6,386 retained evidence files matched
their hashes.

## Next check

Observe the dense original at its initial edit, Tab and launcher Enter
before native admission. Compare the live selection, active descendant,
selected row and outline. The current setup trace follows the chooser,
so the nine background mismatches cannot establish whether the user
encountered stale markers while the original still had focus. Stop
before changing initial dense behavior.
