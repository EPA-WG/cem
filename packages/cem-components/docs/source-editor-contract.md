# Source editor

`cem-source-editor` is a declarative document editor backed by the shared
`plaintext-editor` capability in `cem-elements`. It follows the existing
`cem-demo-element` playground's `contenteditable="plaintext-only"` convention.
Its editable `pre` is a named multiline textbox in the light DOM. Source enters
as text; HTML/CEM source is never executed or treated as editor markup.

Set `content-type="text/html|text/cem-ml|text/css"`, or the explicit selector MIME
`application/vnd.cem.query-expression+css-selector`, to use the playground's native
semantic coloring over exact authored source, including incomplete source and
nested language regions. The default is `text/plain`. `highlight="auto"` is the
default; `highlight="off"` keeps plain text. Optional `source-id` identifies a
resource so switching files invalidates pending paint even for identical text.
Coloring never formats source. Formatting remains an explicit caller command;
language services, JSON/Markdown/XML/CEM-QL coloring are future work.

Selector coloring consumes the native selector token owner, independently of
stylesheet syntax and query evaluation. Incomplete source, an unbound prefix or
missing host capabilities can still be painted; native validation retains its
diagnostics and no matching authority is granted by coloring.

The shared runtime paints CSS Custom Highlight ranges over the existing text;
it inserts no coloring markup and leaves native undo, selection and scroll alone.
Paint is transient and owned per editor, removed on edits, composition, file or
language changes, disconnection, native pressure/retirement and scope disposal.
Jobs debounce for 80 ms, cancel superseded work and time out after five seconds.
Cancellation prevents queued work or publication; an admitted synchronous native
parse can finish before cancellation is observed.
They stay bound to the original processing/native generation; failed jobs do not
retry through another heap. Native paint is bounded to 256 KiB UTF-8 source,
16,384 ranges and a 2 MiB request. Unsupported browsers/languages, oversized
source or unavailable native processing leave a fully editable plain source view.
Authoritative text and UTF-16 selection remain the checkpoint contract; ranges,
DOM nodes and native handles are never serialized. Widget resume is separate.

Colors use inherited canonical palette foregrounds for semantic syntax roles
and CanvasText in forced colors; disabled controls retain GrayText. There are
no component-local palette defaults or public syntax-token overrides.

Use `value` for initial/controlled source and `.value` for silent programmatic
replacement. Native `input` bubbles; declarative `$target.value` and host-command
bindings receive the admitted plain string, including native Enter/paste line
breaks. The editor preserves its DOM, caret, scroll position, native undo and
composition during unrelated renders. An accepted replacement changes the
source; a replacement received during composition waits until composition ends.
A retained value slice survives reconnection and serialized resumption.

One native multiline insertion can produce repeated browser `input` fragments
after its complete text is already installed. The shared capability publishes
the first notification synchronously and suppresses identical fragments within
that edit. Separate edits, composition commits and explicitly dispatched
synthetic input remain observable, including repeated same-value edits. This
does not replace the browser editing surface or its native undo history.

Trailing source newlines remain exact. The browser's final caret placeholder
(a terminal BR, or a sentinel LF after a BR during paste) is excluded from the
admitted value. Unrelated renders compare that normalized value and leave the
native editing subtree intact, preserving caret and undo history.
External source ending in a newline receives a disposable caret placeholder so
native Select All and paste can replace the authored final newline too. Literal
LF/CRLF stays in the source; the placeholder does not become document data.

`label` supplies visible fallback text and the default accessible name. The
`label` slot replaces visible fallback markup; `aria-label` names the textbox
separately. `describedby` links external help. `readonly` and `disabled` use
presence, including `="false"`; readonly retains keyboard text selection,
while disabled removes the tab stop. Neither permits native edits. This is a
document editor, not a form-associated field; use `cem-textarea` for form
submission, constraint validation and reset.

`fit="content|fill"` controls sizing. Fill needs a definite parent height; the
control can shrink below the content-mode minimum and scrolls within that
height; content mode retains its canonical minimum. Native `class`, `dir` and `hidden` apply to
the host. Typography, surface, inset, boundary and focus use inherited canonical
CEM tokens. Forced colors use Canvas/CanvasText, GrayText and Highlight.

After native focus settles, the shared capability reveals an offscreen editing
surface with immediate nearest scrolling when its whole box fits the visual
viewport. Already-visible and oversized surfaces retain native scrolling. The
queued reveal is discarded if focus moves, the editor disconnects, or it becomes
disabled. It does not refocus the control or change source, selection or inner
scroll position. This policy also applies to programmatic focus, including
`focus({ preventScroll: true })`; that option suppresses native scrolling, not
the subsequent capability reveal.

Source navigation uses `selection-request`, a new nonempty identity for each
request, plus nonnegative safe-integer `selection-start` / `selection-end`
UTF-16 offsets and optional `selection-direction="none|forward|backward"`.
Offsets clamp to the source length. Presence-only `selection-focus` explicitly
requests focus. Without it, an unfocused editor remembers the requested range
without stealing document focus. Requests received while disabled or composing
are consumed without applying. The host and owned control expose `.value`,
`.selectionStart`, `.selectionEnd`, `.selectionDirection` and
`.setSelectionRange(start, end, direction)` for generic adapters.

```cem
{cem-element @tag=cem-source-editor
 @src="@epa-wg/cem-components/components/cem-source-editor/cem-source-editor.xhtml#cem-source-editor"}
{cem-source-editor @label="templates/view.cemt" @content-type="text/cem-ml"
 @source-id="view-template" @value={datadom.slices.source}
 @slice=source @slice-event=input @slice-value="$target.value"}
```

The fragment inherits its source-owned `plaintext-editor` capability. Copy that
metadata when copying the template into a new declaration.

See the [property playground](../playgrounds/cem-source-editor.html),
[full examples and variation matrix](../playgrounds/cem-source-editor-gallery.html)
and [browser stories](../src/components/cem-source-editor/cem-source-editor.stories.ts).

## Consumers

Studio binds `content-type` from the selected resource and `source-id` from its
stable project/resource identity, including readonly sample resources. Path and
preview selection do not identify the editing document. Draft persistence and
explicit native commands remain in the ordinary Studio model; painting never
saves, formats, parses for inspection or runs a configuration.

The demo playground uses this same declaration for source editing. Input format
selects the content type (Auto supplies a syntax hint); Render publishes output
without rewriting source. HTML, CEM-ML (including structured `+cem` media types)
and CSS paint losslessly; unsupported languages remain plain. Copy Link reads
the public value, preserving source whitespace and invalid text. Paint ranges
are disposable and must never enter source storage or checkpoint text.

The shared runtime's explicit fresh-generation checkpoint adapter now supports
this editor. The sealed text, UTF-16 selection, focus, authored value and consumed
selection request must still match the retained live owner. Native validation
runs on the fresh heap before activation; changed edits/selection, composition
and unsupported owners refuse the complete recovery transaction. Unreported DOM
text cannot be checkpointed as an older `.value`.

After complete admission, `CemResumedElementOwner.resume()` renews processing and
publication while keeping the same contenteditable subtree, text and native
undo/redo history. It does not replay selection requests or manufacture input.
Highlight ranges are regenerated on the admitted fresh worker/owned fallback;
retired requests and old paint remain disposable. Studio consumes this existing
declarative editor; automatic Studio recovery and other widget adapters remain
separate work. See [explicit owner resume](../../../docs/committed-checkpoints.md#explicit-owner-resume-transactions).
