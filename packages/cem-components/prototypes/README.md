# Isolated component prototypes

These source-only pages evaluate proposed compositions. They are not exported
package components or additions to the 122-page playground acceptance inventory.
Serve them over HTTP from the workspace, using existing theme/component/runtime
builds; do not open them through `file://`.

- [Separate selection chooser](selection-chooser.html) preserves explicit
  super-compact select/time controls and offers normal-density alternatives in
  canonical dialogs. Both routes commit immediately to shared declarative values;
  Done and Escape dismiss the dialog without rolling changes back. Only dense
  originals own submission names. The sample's person/time forms demonstrate
  native GET submission and reset with fictional data.

The chooser is an authorized prototype, not a WCAG exception claim. It currently
covers grouped single selection and a generated 09:00–10:00 time range. See its
[verification and limits](../docs/selection-chooser-prototype.md) before reuse.
Native event bindings live on the outer owner, consuming bubbled value changes;
projected payload controls do not become a second application state owner.
No component-local JavaScript, theme-token override or canonical sizing change
is introduced. The page's JavaScript only installs the standard runtime.

```sh
node tools/cem-components/selection-chooser-probe.mjs dist/reports/chooser-new-chromium chromium --matrix
node tools/cem-components/selection-chooser-probe.mjs dist/reports/chooser-layout-new-chromium chromium --layout-only
```

Use Firefox separately and fresh output directories. The interaction matrix has
26 states per browser: Light, Dark and Contrast light × two widths × fine/coarse
input × baseline/text spacing, plus two narrow forced-colors states. Layout-only
has eight narrow fine-pointer states per browser (the same three themes and a
forced-colors case, each with/without spacing overrides). Neither replaces the
historical raw failures or physical-device acceptance.

For process-exit diagnosis, wrap a fresh run with the
[process observer](../docs/selection-chooser-process-diagnosis.md). It records the
child's exit code and signal separately from the shell/tool outcome and retains
stdout/stderr. Historical exit-143 reports remain unchanged.
