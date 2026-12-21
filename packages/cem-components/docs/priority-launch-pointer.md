# Priority launcher hit targets and owner publication

The [pointer fixture](../../../tools/cem-components/priority-launch-pointer.mjs)
runs the same Normal → High → Low edit as the [keyboard comparison](priority-launch-keys.md).
It uses Light, a super-compact original and a normal-density chooser.
Each engine, width and input combination has six uninterrupted trials
and six observed controls, alternating order by pair on fresh pages.
Touch uses Playwright emulation. Physical touch remains unverified.

A separate calibration page supplies the center of Low in the open
chooser. Each trial measures High and the launcher before the burst.
The rapid arm sends three mouse clicks or three taps to those fixed
points. It does no locator action, hit correction, assertion, retry or
settlement between actions. Controls settle after High and check native
visibility and settlement before Low. Both arms use the same coordinates
for Low. Passive listeners retain actual targets even on a miss.

The setup trace begins at the first trusted pointer-down. The third
pointer-down starts edit recording regardless of target. Initial
admission remains armed if the modal has yet to open. The two request
guards, scalar checks, list-only reveal and native admission checks
stay enabled. Existing local marker hooks require a trusted Home or End.
The experiment does not grant a pointer event that authority.

## Results

**Delivery and publication passed in 96/96 trials. The original list
still marked Normal at launcher activation in all 48 rapid trials.**
Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 and 1280 CSS px.
Each table row covers both browsers and widths.

| Input | Trials | All three hits correct | High then Low captured | Stale at launcher down and click |
| --- | ---: | ---: | ---: | ---: |
| Rapid mouse | 24 | 24 | 24 | 24 |
| Observed mouse | 24 | 24 | 24 | 0 |
| Rapid emulated touch | 24 | 24 | 24 | 24 |
| Observed emulated touch | 24 | 24 | 24 | 0 |

Every trusted pointer-down, pointer-up and click hit High on the
original, the launcher, then Low in the chooser. Each click had focus
on the corresponding list or button. The owner captured High at revision
1 before launcher pointer-down. The modal opened before the third hit
and the chooser agreed on High at admission and pointer-down. The owner
captured Low once at revision 2. The guard rejected one late High
request in rapid Chromium touch at 1280px. Both lists settled on Low.

During input and change in all 96 trials the original held High while
its selected row, active marker and active descendant still indicated
Normal. The chooser held Low while its markers indicated High. These
observations overlap the launcher findings. They measure DOM state,
not frames painted or speech output. All eight delivery runners exited
0. The exposed lag keeps PS-01 open. Earlier timing failures and the
[shared scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
remain in force.

The audit rejected 13 inconsistent records and classified a simulated
miss and absent publication separately. Earlier keyboard reports and
guard checks reproduced. All 6,706 retained files matched their hashes.

## Decision

Test a fixture-only extension of local marker updates to verified
trusted option clicks on both lists. Require the matching active list,
retained row and committed value. Check silent repeats, newer edits
and the launcher boundary. Stop before changing production or expanding
the keyboard hook without approval.

## Reproduction

Follow the [keyboard command](priority-launch-keys.md#reproduction) at
revision `90d38204` in a fresh directory. Replace `--launch-keys` with
`--launch-pointer`. For each engine and width replace `keyboard` with
`fine` and then `coarse`, using a distinct output path for each run.
Keep the remaining flags. The route stops after the chooser edit and
settlement. Run the [pointer audit](../../../tools/cem-components/priority-pointer-report.mjs)
on the eight raw reports.

```bash
node tools/cem-components/priority-pointer-report.mjs dist/reports/priority-pointer-01/*/pointer-launch.json
```

The first shell invocation passed an invalid pointer argument after
resetting its positional parameters. All eight startup errors were
retained separately. No browser trial started in that invocation.
