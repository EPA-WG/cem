# Rapid second edits in the Priority chooser

**A second selection can be lost.** Start at Normal, choose High on the
[select property page](../playgrounds/cem-select.html#examples), open
**Larger priority choices** immediately and choose Normal. The trusted click
reached Normal, but the chooser still held Normal locally. It emitted no
input or change. Both lists settled on High and still showed High after
closing and reopening. A rapid choice of Low instead survived.

This extends the [opening investigation](priority-chooser-pilot.md#evidence).
Those 24 stale first frames showed lag. These tests also observed a lost
edit with the dialog open. The [multiple-selection lost toggles](selection-chooser-paired-verification.md)
are a separate finding involving a different selection contract.

## Shipped pilot

The [second-edit probe](../../../tools/cem-components/priority-second-edits.mjs)
used the committed HTML from `dca95259` with local browser dependencies,
Light, super-compact page density and the nested normal-density chooser.
The counts below exclude repeat runs and experimental variants.

| Cases | Rapid return to starting value lost | Rapid choice of third value retained | Synchronized second choice retained |
| --- | ---: | ---: | ---: |
| 320 CSS px, Chromium and Firefox, mouse and emulated touch | 24/24 | 24/24 | 48/48 |
| 320 CSS px, Chromium and Firefox, Home and End | 4/4 | 4/4 | 8/8 |
| 1280 CSS px, Chromium mouse and Firefox emulated touch | 12/12 | 12/12 | 24/24 |

All 40 lost edits reached the intended listbox. Each original emitted
one host input/change pair. At the second edit the chooser still had the
starting value. Only the 40 rapid edits to the third option emitted a
second pair. All 80 synchronized comparisons produced both pairs.
There were no missed clicks or misdirected keys in these 160 sequences.
These are deliberately fast scripted inputs. The counts do not estimate
how often people encounter the race.

The [select capability](../../cem-elements/src/lib/choice-select-capability.ts)
compares the selection before and after a click or keyboard move.
An unchanged local selection suppresses events. The [demo](../playgrounds/cem-select.html)
publishes only on change, so its owner receives no second intent to
replay. The original value then reaches the chooser. Changing what an
ordinary same-value selection publishes would affect other consumers.

## Demo-owned alternatives

The probe served modified Priority markup in memory. No page, component,
runtime, theme, native selection or tooltip behavior changed.

- **Publish on input.** Both lists used input instead of change. All
  12 rapid returns still failed in the two browsers at 320 CSS pixels
  with a mouse. Both events occur in the same synchronous update.
- **Revision replay.** The chooser used the Priority event revision as
  `value-request`. All 12 rapid returns still failed. The request changed
  when the owner rendered. A replay cannot supply an edit that never
  produced a change. In each of these first two variants all 12 rapid
  third choices and 24 synchronized sequences passed.
- **Conditional opening.** A native test launcher requested a conditional
  `default-open` dialog. The chooser was created with the current value.
  An initial attempt failed focus return in both browsers. Explicit
  `return-focus` restored the launcher, including the keyboard check.
  In the four mouse and emulated-touch runs, all eight clicks or taps
  after the modal became visible selected Normal correctly. All eight
  immediate hits at the same calibrated coordinates reached the dense
  listbox before the modal opened. They hit High in Chromium and Normal
  in Firefox. These were missed chooser hits, even when the final value
  happened to be Normal. This variant also replaces the chooser on close.

None of these variants preserved the existing controls and delivered
every rapid edit. Keep the pilot flagged and pause rollout. The next
question is whether shared preparation can protect the underlying page
and make the pending owner selection available before the chooser accepts
input, while preserving the established event batching and focus contract.

## How to reproduce

Run from the repository root after building the packages. Each invocation
requires a fresh output directory and intentionally exits nonzero while a
loss or misdirected hit remains. Run the commands without shell fail-fast
to retain every result.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for engine in chromium firefox
do
  for input in fine coarse keyboard
  do
    node "$probe" "$out/$engine-$input" "$engine" 320 "$input" dca95259 --second-edit
  done
  for variant in input replay
  do
    node "$probe" "$out/$engine-$variant" "$engine" 320 fine dca95259 --second-edit --candidate="$variant"
  done
  for input in fine coarse
  do
    node "$probe" "$out/$engine-conditional-$input" "$engine" 320 "$input" dca95259 --second-edit --candidate=conditional
  done
done
node "$probe" "$out/wide-chromium" chromium 1280 fine dca95259 --second-edit
node "$probe" "$out/wide-firefox" firefox 1280 coarse dca95259 --second-edit
```

The probe calibrates coordinates before the burst. It checks trusted
pointerdown and click targets, or trusted Home and End on the intended
controls with Tab and Enter to reach the dialog. Keyboard cases use
absolute destinations, so Normal is excluded as a key destination. For
synchronized comparisons, both host values and rendered selections must
agree on the first edit before the second. Rapid runs insert no readiness
wait between inputs. Afterward the probe records initial settlement,
resamples after 250 ms and another settlement, then closes and reopens.
It never retries an edit or waits for the desired final value.

The local evidence directory is `dist/reports/priority-second-edit-01/`.
`checked-*` and `wide-*` contain the shipped runs. `demo-*` and
`evidence-conditional-*` contain the isolated candidates. Earlier pilots,
the initial focus failures, repeats and process outcomes remain separate.
The original 4,154 evidence files were checked by hash.
