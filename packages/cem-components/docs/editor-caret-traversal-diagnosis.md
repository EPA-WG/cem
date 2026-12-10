# Source-editor Tab/reverse-Tab caret diagnosis

The retained wide gallery failure is a native selection-owner transition, not
an editor text rewrite. At 1280px, Tab moves from **HTML with nested CSS** into
**Incomplete CSS**'s editable control. That second control takes the document
selection; Shift+Tab returns to the first editor at offset zero. At 320px, an
intervening non-editable source preview is in the tab order, so the document
selection remains in the original editor and its caret is retained.

No production code, demo markup, tooltips, density tokens or acceptance assertions
change in this diagnosis. The [initialization repair](editor-initialization-repair.md)
and all earlier raw failures remain intact. At diagnosis time, 124 keyboard
conditions remained unrun; the approved acceptance follow-up is recorded below.

## Evidence

The retained traces use the fixture at `cc830711`, before the approved acceptance
update. A read-only trace runs that text-spacing interaction sequence in Light,
normal density, fine-pointer Chromium/Firefox at 1280px and 320px. It records
trusted keyboard/focus/selection events and text-DOM mutations. Each wide run
retains the `0 !== 382` assertion failure; both narrow runs pass.

| Engine | Width | Intermediate focus | Return caret | Text-DOM mutations during round trip |
| --- | ---: | --- | --- | ---: |
| Chromium | 1280 | Incomplete CSS editable control | 0 | 0 |
| Firefox | 1280 | Incomplete CSS editable control | 0 | 0 |
| Chromium | 320 | Incomplete CSS non-editable source preview | End, 382 | 0 |
| Firefox | 320 | Incomplete CSS non-editable source preview | End, 382 | 0 |

The raw Chromium narrow trace stores the final text-node offset 21; the unchanged
editor assertion verifies total source offset 382 across the preceding text and
break node. Firefox's native text node directly exposes offset 382. These are
native DOM representations of the same logical source position.

The previous [historical/current module comparison](editor-initialization-repair.md)
already reproduces the wide failure with both initialization implementations.
The new event trace isolates the selection-owner change and rules out a text-DOM
mutation during that particular focus round trip; it does not claim no runtime
activity anywhere on the page.

A separate **eight-case native comparison** uses plain `<pre contenteditable>`
elements, with no CEM runtime or application handlers. It exercises both engines,
both widths and two explicitly focusable neighbor types. Native typing places
the caret at the end of the first source, Tab moves to the neighbor, and Shift+Tab
returns. An editable neighbor resets the first caret to zero in all four cases;
a non-editable preview retains it in all four. The first surface's markup remains
identical in every case. Holding neighbor type fixed while changing width shows
that the focus destination, rather than viewport width alone, explains the result.

## Decision and follow-up

**Approved: retain native selection semantics and split the fixture checks.**
Keep exact caret retention when focus visits a non-editable boundary and the
selection remains owned by the original editor. Add an explicit editor-to-editor
transition check for native focus, value/DOM retention and keyboard editing after
return, recording the resulting caret separately. Retain the original failed
assertion reports as evidence of the former expectation; do not silently retry,
programmatically move the caret, or mark those runs passed.

The alternative is a new shared per-editor caret-memory policy across editable
focus transitions. That changes application behavior and requires a separate
contract for keyboard versus pointer focus, requested selections, composition,
external updates and native undo. This diagnosis does not implement that policy.

The user approved native semantics. The [updated fixture verification](editor-native-selection-verification.md)
now passes all 336 keyboard conditions, including the previously unrun 124.
The original reports above retain their former assertion and failed outcomes.
Runtime behavior is unchanged. Review source-editor spacing next; the earlier
Chromium coarse-input failure remains a separate investigation.

## Reproduction and retained artifacts

```sh
node tools/cem-components/editor-caret-trace-diagnostic.mjs \
  dist/reports/editor-caret-dom-trace-chromium --browser=chromium
node tools/cem-components/editor-caret-trace-diagnostic.mjs \
  dist/reports/editor-caret-dom-trace-firefox --browser=firefox
node tools/cem-components/editor-native-caret-diagnostic.mjs
```

These commands use the interaction fixture in the current checkout. After the
approved policy update, fresh traces use the revised expectations; use fresh output
directories to preserve the original failed reports.

Each trace writes `observations.json` with per-width outcome, native assertion
error, active control and event stream. A diagnostic exits successfully after
recording the expected failure; inspect `passed`, not just the process exit.
The trace retains up to 5,000 events per condition. The native comparison writes
eight before/away/return records under `dist/reports/editor-native-caret`.
`editor-caret-traversal-verification.json` records the audited focus paths and
mutation counts. Initial event-only traces remain in `editor-caret-trace-*`;
DOM-observing traces use separate `editor-caret-dom-trace-*` directories. Raw
acceptance reports from the full matrices remain unchanged.

The two new diagnostic modules pass syntax checks; `git diff --check` passes.
Dedicated page registration remains **119/122**. This bounded diagnosis is not
an all-theme acceptance run, physical-device result or WebKit support claim.
