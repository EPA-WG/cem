# Native table and sort header design

MW-05 defines the native composition for new tabular views and the migration
path for existing CEM tables. The native profile is an opt-in composition
of HTML elements in a declarative template. The published
[`cem-table` API](component-reference.md) and [sort header contract](sort-header-contract.md)
continue to serve existing ARIA table callers during migration.
[`cem-data-view`](../src/components/cem-data-view/cem-data-view.xhtml)
provides a local reference for a caption, scoped headers and a scroll container.

## Native ownership and authoring

| Owner | Responsibility |
| --- | --- |
| `table` | Native table semantics; a visible `caption` supplies its name. |
| `thead`, `tbody`, `tfoot` and `tr` | Native row-group and row placement. Use explicit groups in authored templates so HTML parsing and hydration agree. |
| `th` and `td` | Use `scope="col"` and `scope="row"` for simple headers. For spanning or irregular layouts, use appropriate group scope or explicit `id` and `headers` relationships within the same table. |
| `button[type="button"]` | One enabled activation target per sortable header. The visible column text supplies the stable accessible name. A separate instruction can explain sorting. Put the decorative direction mark inside the button with `aria-hidden="true"`. |
| `th[aria-sort]` | The header for the one committed ascending or descending column. Clear the attribute when returning to default order. |
| Application view | Owns the order of records, pending sort intent, and the localized result status. |

Use native structural nodes as the immediate children required by the table
model. The passive profile accepts a complete authored table inside
`<cem-table native>`, whose scroll wrapper keeps the native table intact.
Use the table's own caption. Typography and layout constraints apply at
the wrapper and table root. The consuming view owns cell styles and may
use canonical density, stroke and color tokens as the
[table gallery](../playgrounds/cem-table-gallery.html) does.
Place other CEM hosts above the whole structure, or reuse a template that
emits the native button inside a header cell. Author nested tables inside
cells with separate captions and sort ownership. A scroll wrapper may provide
keyboard access and a name where needed. Keep native table layout and let the
wrapper scroll when content cannot fit. The table and its cells add no
composite keyboard model or manufactured tab stops.
[HTML table model](https://html.spec.whatwg.org/multipage/tables.html#the-table-element)
· [WAI-ARIA sortable table example](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)

This is example output after an ascending sort is committed.
`data-cem-sort-key` identifies the native button to a table-owning CEM
declaration with `capability="native-sort-action"`. The marker supplies the same stable column name carried by
the existing event. Applications map it to a declared comparator or query.

```html
<p id="records-sort-help">Activate a sort button to change the row order.</p>
<table aria-describedby="records-sort-help">
  <caption>Records</caption>
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col" aria-sort="ascending">
        <button type="button" data-cem-sort-key="created">
          Created <span aria-hidden="true">▲</span>
        </button>
      </th>
    </tr>
  </thead>
  <tbody>
    <tr><th scope="row">Ada</th><td><time datetime="2026-11-01">1 Nov</time></td></tr>
    <tr><th scope="row">Grace</th><td><time datetime="2026-11-02">2 Nov</time></td></tr>
  </tbody>
</table>
<p role="status">Sorted by Created, ascending.</p>
```

Keep caption, instruction, column labels and result messages localizable.
Use the canonical table row, data typography, contextual action, target size
and focus tokens. Verify the indicator in forced colors and use distinct
shapes for sortable, ascending and descending states.

## Activation and commit

The two profiles share sort action code in `cem-elements`. Select
`native-sort-action` on the table-owning declaration to keep direction
and announcements under application control. The separate legacy
`sort-action` profile retains its eager direction slices. The native
listener attaches after render or hydration and delegates to an opted-in
button directly inside a `th` in its own `thead`. Resolve the nearest table
and the active CEM owner before routing.
Nested tables, legacy headers inside another table, and incidental buttons
inside cells have separate ownership. Reject ambiguous duplicate keys within
the managed table. The native binding neither handles arrow keys nor adds
a second click path for Enter or Space. Use native `disabled` for an
unavailable sort control. For declarative delivery, bind `slice-event=cem-sort`
on the button and read the event detail from the data island. Declare the slice
in templates that use canonical SSR. Hydration admits the exact native capability
and the authored button binding after verifying the server output.

Dispatch one bubbling, composed, non-cancellable `cem-sort` event from the
native button for each valid activation. Keep the event detail
`{name, direction, previousDirection}`. Read `previousDirection` from the
committed direction of that column, or use `none` when it is unsorted. The
cycle stays none → ascending → descending → none. `none` restores the
application's defined default order. Preserve a deterministic tie order using the same
default ordering. For the legacy profile, the existing event target, eager
direction reflection and nearest-table peer clearing remain compatible.

For the native profile, treat the event as a request. The application admits
a request against the current table and view revision. It coalesces a request
for the same column and direction while it is pending, and supersedes it
when a different column is requested. Keep the committed rows, `aria-sort`, and
indicator until the current result can be applied. Reject stale replies,
including a reply for an unmounted or replaced table. If the latest request
fails, retain the committed model and use the application's failure feedback.
Keep controls available for superseding requests and preserve their identities.

Publish the new DOM row order, the committed header state, and the result
from the same successful application revision. After the row/header update
settles, change the text of one already-mounted `role="status"` outside the
table, in the same view. Mount it before the first interaction. Use the
locale current at commit for the label and direction, or for the default
order when cleared. Include a count if it helps describe the result.
The sort control never announces a result on click. Programmatic sorting uses
the same publication order and emits no user activation event. Keep focus off
the status, and keep stale, failed and cancelled requests from publishing a
success announcement. [WAI-ARIA status role](https://www.w3.org/TR/wai-aria-1.2/#status)

## Identity and focus

- Render the new order in the DOM. Keep one live `tr` and its cell/control
  descendants per stable record key within the same `tbody`. Reuse them
  when the record moves. Use an application record identity with table and row
  group scope. Array position, visible text and editable values are unsuitable
  keys. Reject a reorder with missing or duplicate keys before changing the
  rendered state. Passive static tables can render without record keys.
  Preserve header IDs and explicit `headers` associations across each move.
- Keep the header button mounted across pending, commit and failure. On
  keyboard sorting it keeps focus while the body changes. When an external or
  programmatic sort occurs while focus is in a retained row, keep the same
  control, edited value, and selection where applicable. Respect a deliberate
  focus change during a pending request. If a result removes the focused
  record, use a deterministic surviving control, normally the initiating sort
  button, only when the retiring row still owns focus.
- Put `@data-cem-render-key="{$row.key}"` on an authored CEM-ML row. The
  renderer combines the nonempty key with the parent and emitting source site
  and consumes the directive before publishing HTML. Keys are strings of up
  to 256 UTF-16 units, unique among siblings. Projected DOM content cannot
  opt into keyed rendering. Unkeyed siblings retain the existing positional
  behavior. Same-parent native and fallback moves preserve the retained
  row and descendants, including when patching a same-length reorder.
  During canonical SSR hydration, the client independently evaluates the
  retained template to bind those identities to the server's rows.
  [Projection lifecycle](../../../docs/cem-element-lifecycle-principle.md)
  · [Existing table patch test](../../cem-elements/src/lib/data-table-patches.spec.ts)

## Migration and acceptance

1. Migrate the passive Asset Browser table and its matching workflow fixture
   to native caption, header, and row markup. Keep its row actions and labels.
   Add a native table gallery example alongside the current ARIA-table fixture.
   Use existing CEM table tokens and check overflow, dense row geometry, RTL,
   inherited themes and forced colors.
2. Use the shared native sort binding and the renderer's stable record
   mapping. The native table inspector and sort-header gallery are
   declarative consumers. Keep compatibility stories for existing wrapper templates,
   nested peer clearing and legacy `cem-sort` payloads. Move dynamic callers
   after the acceptance checks pass. SSR must publish a coherent caption,
   headers, rows and initial sort with hydration preserving their nodes
   and waiting for the view owner before admitting a sort request.
3. Verify Chromium and Firefox with a simple column/row-header table and a
   grouped-header table with explicit `headers`. Check browser parsing and
   the accessibility tree, then verify pointer, Enter, Space, disabled and
   clear. Test one `aria-sort` per table and nested table independence. Use
   equal sort values on distinct records and edited row controls to verify
   identity, focus and selection through a move in the native and fallback
   paths. Exercise stale and failed requests, focus departure, and a locale
   switch while a result is pending.
4. Verify status mutations occur after the matching row/header commit and
   exactly once for each completed change, including a clear. On supported
   screen-reader hosts, verify spoken column and row context, sort direction
   and completed results, including return to the default order. DOM and
   accessibility-tree checks are the browser gate. Spoken results have a
   separate acceptance gate.

## Design checks

Chromium 148 and Firefox 150 both parsed the example as a named native table
with column and row header roles. Each delivered one trusted click for
pointer, Enter and Space. A browser probe moved the same row nodes while the
header button kept focus, then updated `aria-sort` and the status text.
This probe exercised the native markup and DOM operations. The CEM
binding, keyed rendering and spoken announcements have separate acceptance
checks.

The remaining migration evidence and spoken acceptance are tracked in the [checklist](../../../docs/todo.md#component-web-audit-and-runtime-coupling).

### Windows NVDA verification

On 2026-12-03, NVDA 2026.3.1 with OneCore on Windows 11 26H2 spoke the same
results in Edge 158.0.4370.45 and Firefox 150.0.2. A temporary probe captured
NVDA's speech sequences and invoked browse-mode gestures through its input
dispatcher. The run measured speech sent to the synthesizer.

In the [sort-header gallery](../playgrounds/cem-sort-header-gallery.html),
focus **Size (KB)** in **Native sortable records** and press Enter three
times, waiting for the result after each press. Both browsers retained
focus on the same button while the table changed order. Each press produced
one completed result and a separate NVDA sort-state announcement.

| Committed state | Completed result | NVDA header state |
| --- | --- | --- |
| Ascending | “Sorted by Size (KB), ascending.” | “sorted ascending” |
| Descending | “Sorted by Size (KB), descending.” | “sorted descending” |
| Source order | “Source order restored.” | “not sorted” |

The same authored CEM template also ran by itself so the browse-mode table
shortcut had a single target. From the heading above the table, NVDA's
`T` gesture announced “Sortable asset records” with four rows and two
columns. Down Arrow announced the column headers, including “column 2”
and “Size (KB)”. Ctrl+Alt+Down Arrow in the Size column announced
“Policy.pdf, row 2, 22” and then “Inventory.csv, row 3, 5” in restored
source order. Both browsers produced the same context.
[Browse-mode gestures in the NVDA User Guide](https://api.nvaccess.org/documentation/userGuide.html#BrowseMode)

JAWS and VoiceOver checks remain open.
