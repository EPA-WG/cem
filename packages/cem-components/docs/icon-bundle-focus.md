# Firefox first Tab on the settled bundle page

## Adopted demo repair

The [bundle demo](../playgrounds/cem-bundle.html) now wraps only the Draft
input in an inert outer template. The input keeps `autofocus` and uses
the [eager default slot](dialog-contract.md). The native dialog receives it
when rendered. No shared dialog, keyboard, theme or sizing code changed.

**All 16 visits followed Playground → Theme → Playground** using Tab,
Tab and Shift+Tab after settlement at 320 × 900. Chromium 148.0.7778.96
and Firefox 150.0.2 each visited workspace and freshly packed pages,
first without instrumentation and then with the startup observer.
The same checks ran on an isolated copy of the staged sources with
regenerated playgrounds and fresh archives, excluding the unrelated
workspace text-scale metadata edit.

- In all eight traced visits the first connected Draft was inside the
  closed dialog. No startup focus entered it. Native Tab reached Task,
  Enter focused that same Draft input and Escape returned focus to the
  original launcher. The observed controls passed focus and hit checks.
- The first eleven controls matched their pre-change dimensions in each
  browser and delivery. The super-compact header kept its 0px minimum
  height and coupling zone. Declaration ownership and request counts
  matched the pre-change traces. The 15 icon and three icon-button
  duplicate diagnostics per visit remain open.
- The [adoption audit](../../../tools/cem-components/icon-bundle-focus-report.mjs)
  checks both distributed HTML files, the unmodified browser routes and
  the traced events. It rejected 15 altered copies. The original audit
  output reproduced exactly, including the Firefox misses. The historical
  consumer and scope failures retained exit 1 and their original logs.

## Verify the adopted page

Run from the repository root with fresh output directories. The trace
reuses the five newly packed archives without HTML substitutions.

```sh
set -e
yarn nx run @epa-wg/cem-components:build
base=dist/reports/icon-bundle-adopt-fresh
tool=tools/cem-components/icon-dependency-review.mjs
node "$tool" "$base-plain" --fresh cem-bundle.html
(cd "$base-plain" && sha256sum ./*.tgz > SHA256SUMS)
node "$tool" "$base-trace" "$base-plain" --bundle-trace authored
node tools/cem-components/icon-bundle-focus-report.mjs --adopted "$base-plain" "$base-trace"
```

The local `dist/reports/icon-bundle-adopt-` runs retain `plain-01` and
`trace-01` for the workspace, `staged-plain-02` and `staged-trace-02`
for the isolated repeat, and `audit-01` for both reports. The first
isolated transform omitted the legacy icon HTML import. The repeat
included that tracked input before packing. All 149 manifests verified.

## Original Firefox failure

**Firefox focused the task's Draft input during startup.** The input
briefly entered the document with `autofocus` before `cem-dialog` was
defined. When the runtime detached it, the active element became
`body`. The next Tab still started near the former input, at the task
launcher. This explains the [earlier bundle-page misses](icon-dependency-review.md#observed-registration-and-focus)
separately from the [icon loading experiment](icon-startup-review.md).

## Native route

Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 × 900. The first
three keys after settlement were Tab, Tab and Shift+Tab. Each cell below
covers both the workspace page and an installation from saved packages.

| Visit | Chromium | Firefox |
| --- | --- | --- |
| Uninstrumented page | Playground → Theme → Playground | Task → Shell → Task |
| Authored page with trace | Playground → Theme → Playground | Task → Shell → Task |
| Remove only Draft autofocus in the response | Playground → Theme → Playground | Playground → Theme → Playground |
| Enclose Draft in an inert template in the response | Playground → Theme → Playground | Playground → Theme → Playground |
| Authored repeat with earlier archives for packaged delivery | Playground → Theme → Playground | Task → Shell → Task |

The [trace](../../../tools/cem-components/icon-bundle-focus.mjs) records
focus and node identity before any keyboard input. On Firefox the initial
Draft input was a direct child of the undefined host, outside a native
dialog. The recorded sequence in milliseconds from the page time origin
was as follows for the first authored trace.

| Delivery | Draft connected | Draft focusin | Detached into payload | New Draft in closed dialog |
| --- | ---: | ---: | ---: | ---: |
| Workspace | 1,147 | 1,161 | 1,234 | 7,076 |
| Packaged | 1,834 | 1,848 | 1,920 | 8,227 |

Both browsers reported `body` and zero vertical scroll at settlement.
Chromium first observed Draft inside the closed native dialog. Removing
only `autofocus` left the early direct input visible to the Firefox
observer but eliminated early focus. The template kept it out of the
document until the closed dialog existed. The browser's internal Tab
starting point is inferred from the observed key and focus events.

## Checks and decision

- In all four traced Firefox misses, nine reverse Tabs from Task reached
  Playground through seven intervening controls and Theme. Forward Tab
  traversed the same controls back to Task. Across all 16 traced visits,
  Enter opened the task with Draft focused and Escape returned focus to
  the original launcher. The collector never assigned focus or replayed a key.
- In each browser and delivery the first eleven controls kept their
  dimensions. The super-compact link measured about 104.1 × 19 CSS px
  and Theme about 14 × 16 with a 0px coupling minimum. The task and shell
  launchers retained normal density. Request paths and counts matched
  the baseline. The existing 15 icon and three button duplicate
  diagnostics per page remain open.
- These diagnostic controls used response substitutions only. The
  [adopted repair](#adopted-demo-repair) subsequently applied the inert
  outer template and kept autofocus.

## Reproduction

For the original comparison, use the pre-repair page and collector from
`2262d227` with the saved archives and fresh output paths. The earlier
archive set changes the packaged runtime. The workspace repeat uses the
same workspace files. Use the [adoption check](#verify-the-adopted-page)
for the current page.

```sh
set -e
base=dist/reports
run="$base/icon-bundle-fresh"
saved="$base/registry-adoption-02/archives"
tool=tools/cem-components/icon-dependency-review.mjs
node "$tool" "$run-baseline" "$saved" cem-bundle.html
for variant in authored without-autofocus inert-payload; do
    node "$tool" "$run-$variant" "$saved" --bundle-trace "$variant"
done
node "$tool" "$run-historical" "$base/icon-dependencies-pack-01" --bundle-trace authored
node tools/cem-components/icon-bundle-focus-report.mjs "$run-baseline" "$run-authored" "$run-without-autofocus" "$run-inert-payload" "$run-historical"
```

Keep `dist/reports/icon-bundle-{baseline,authored,without,inert,historical}-01`
and the adjacent process logs. The [audit](../../../tools/cem-components/icon-bundle-focus-report.mjs)
checks reproduction of the original miss separately from the two controls.
It rejected 16 altered traces. All 137 manifests verified. Both consumer
audits and the scope audit retained exit 1 and their original logs.
