# Firefox first Tab on the settled bundle page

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
- **Recommended decision** Apply the inert outer `<template>` only around
  the [bundle demo's Draft input](../playgrounds/cem-bundle.html). This
  preserves `autofocus` and the [eager default slot](dialog-contract.md)
  without changing the shared dialog, native focus handling or sizing.
  Neither response variation was applied to the page or package.

## Reproduction

Use fresh paths. The current workspace includes the existing text-scale
metadata edit. The saved package is served from its own extracted files.
The earlier archive set changes the packaged runtime, while the workspace
repeat continues to use workspace files.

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
