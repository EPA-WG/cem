# `cem-demo-element`

`<cem-demo-element>` presents source beside a live HTML or CEM-ML example. It is
the offline-first replacement for `html-demo-element`: its element code, source
presentation, CSS, and demos have no CDN dependency.

CEM-ML examples are rendered by the same Rust light-DOM renderer used by the
CEM-ML platform. The WASM response includes diagnostics and output-to-source
spans so the public renderer can also serve CEM Studio rather than becoming a
demo-only implementation.

Connection callbacks that arrive after ancestor payload capture are ignored
while the element is disconnected. Reinserting it into the live document
initializes its source, styles and demo normally; inert template documents are
never used as presentation hosts.

## Use

Map the CEM-ML WASM package to a local installation and load the element:

```html
<script type="importmap">
{
    "imports": {
        "@epa-wg/cem-ml/wasm": "./node_modules/@epa-wg/cem-ml/dist/wasm/browser/cem_ml.js"
    }
}
</script>
<script type="module" src="./node_modules/@epa-wg/cem-demo-element/dist/index.js"></script>

<cem-demo-element legend="HTML example">
    <template><button type="button">Hello</button></template>
</cem-demo-element>

<cem-demo-element legend="CEM-ML example" type="cem-ml">
    <template>{button @type=button | Hello}</template>
</cem-demo-element>
```

Bundlers can resolve `@epa-wg/cem-ml/wasm` from the package dependency without
an import map. The WASM runtime is loaded lazily when HTML or CEM-ML source
needs semantic formatting or live rendering. See [`demo/index.html`](./demo/index.html) and
[`demo/advanced.html`](./demo/advanced.html) for local workspace examples.

## Source contract

- With no template, the element presents its authored body and keeps that body
  as the live HTML demo.
- With a `<template>`, the template body is the displayed source and is cloned
  into the live demo.
- A `<template slot="source">` explicitly selects the source.
- `source` accepts a string or DOM node and can also be set as an attribute.
- DOM-derived source uses HTML serialization with CEM render tracking attributes
  omitted, including inside nested templates. This affects only the displayed
  snapshot; the input nodes and live demo retain their metadata. The omitted
  attributes are `data-cem-render-node-id`, `data-cem-template-artifact-id`,
  `data-cem-data-revision`, `data-cem-source-fidelity`, `data-cem-source-frame`
  and `data-cem-render-scope`. Other attributes and text are preserved. Explicit
  source strings, the `source` attribute and fetched source stay verbatim, so
  examples can demonstrate tracking attributes themselves. DOM capture does not
  recover original bytes, quoting or values already transformed upstream.
- `src` fetches source; fetched HTML is also rendered as the live demo, with
  URL-valued attributes rebased to the fetched document. `type="auto"` detects
  HTML, CSS, JavaScript/JSON, CEM-ML, or plain text from the response media type
  and URL extension.
- `type="cem-ml"` renders the source to live HTML through WASM. Invalid input
  is not injected and its structured diagnostics appear in the `status` region.
- `demo="false"` shows highlighted source only. It skips live HTML insertion,
  template cloning and CEM-ML rendering. Use it with `type="json"`, `type="xml"`
  or `type="cem-ml"` to preview data and template files. Removing the attribute
  restores the live demo.
- A relative `src` resolves from the nearest CEM declaration host's resource
  base, or the document base when standalone. The shared host contract is the
  readonly `Symbol.for('@epa-wg/cem-elements/resource-base-url')` property;
  previews need no wrapper or URL slice when a demo page is source-loaded.

> **Language support:** The set of languages available for source formatting
> comes from the CEM-ML formatters; `cem-demo-element` does not define a
> separate language set.

HTML, CEM-ML, and CSS use lossless semantic roles produced by CEM-ML. The default
source theme derives those roles from CEM action and emotional tokens: bold tag
names use `--cem-action-primary-active-background`; bold attribute/variable
identifiers use `--cem-action-destructive-pending-background`; keywords use
`--cem-action-primary-pending-background`; strings use
`--cem-action-contextual-pending-background`; and errors use
`--cem-action-destructive-hover-background`. Comments use `calm-x`, punctuation
uses a subdued `conservative-x`, and numbers retain `creativity-x`.
CSS declaration properties, ordinary values, and functions use separate
IDE-inspired red/light-blue, blue/peach, and gold pairs. CSS custom-property
definitions and `var()` references retain the bold variable role. The CSS
parser records selector, property, custom-property, value, and function context
on its lossless AST events; the source view does not infer those roles from
token spelling alone.

Retained CSS import slots also distinguish keyframe names and references from
animation keywords. In `animation: 1s linear linear`, easing uses the keyword
color and the animation name uses the name color. Frame keywords `from`/`to`
use the keyword role; quoted names, numeric offsets, times and comments keep
their lexical colors. Unsupported or recovered grammar keeps the existing
fallback coloring. The CLI formatter consumes the same source roles.
Highlighted source keeps classes on the enclosing `code.cem-source-code` only.
Its compact native vocabulary is `b` for tag/name, `var` for
attribute/variable, `dfn` for CSS property, `data` for CSS value, `kbd` for CSS
function, `strong` for keyword, `i` for string, `u` for number, `small` for
comment, `samp` for source text, and `mark` for error; punctuation and raw
source remain unwrapped. The semantic elements retain useful visual
distinctions when CEM theme variables are unavailable.
Override `--cem-color-syntax-punctuation`, `--cem-color-syntax-name`,
`--cem-color-syntax-attribute`, `--cem-color-syntax-property`,
`--cem-color-syntax-value`, `--cem-color-syntax-function`,
`--cem-color-syntax-string`, or `--cem-color-syntax-comment` on an individual
`cem-demo-element` to theme it.
The complete role and parser-event matrix, including native/light/dark and both
contrast modes, is available in
[`demo/syntax-coloring.html`](./demo/syntax-coloring.html).

The named light-DOM regions are `legend`, `description`, `text`, `demo`,
`source`, and `status`. Existing regions are reused, which permits custom order
and wrapper markup while retaining straightforward document styling. In
particular, `slot="source"` selects the input even when another template is
present, `demo` and `text` are replaced with the live and presented results,
and authored `legend` and `description` regions control where those headings
appear. The complete arrangement is demonstrated in
[`demo/index.html`](./demo/index.html).

`updateComplete` resolves after the current fetch or CEM-ML render. The element
emits `cem-demo-render` on success and `cem-demo-error` on failure. Its
`data-state` is `loading`, `ready`, or `error`.

The rendered live output and markup-valued `legend`/`description` are trusted
author content. Do not pass untrusted fetched source to a live HTML or CEM-ML
demo without sanitizing it first.

## Editable playground

Open [`demo/playground.html`](./demo/playground.html) through the local demo
server. Edit the shared [`cem-source-editor`](../cem-components/playgrounds/cem-source-editor-gallery.html)
pane, select input and output formats,
then choose **Render**. Input defaults to **Auto**; output defaults to **HTML**.
Auto provides a syntax hint for pasted text; select a format explicitly for
ambiguous input. See the [editor property playground](../cem-components/playgrounds/cem-source-editor.html)
and [components gallery](../cem-components/playgrounds/index.html) for the reusable control.

The declarative source editor uses `cem-elements` native HTML/CEM-ML/CSS
coloring over the existing plaintext DOM. Input format controls its content type;
Auto updates the hint as text changes. Other formats remain editable as plain
text. Coloring never formats or executes source and preserves native undo,
selection and composition. Its `source-id` identifies the playground document.

**Render** sends authored source through the native CEM WASM command service
and publishes a separate output: inline HTML or formatted, colored code. Render
and Copy Link retain the exact editor text, including tabs and trailing lines;
repeated conversion never consumes display padding or token HTML. The CEM
elements runtime owns both the editor declaration and live preview declarations.
The existing playground controller connects the shared public value API,
format selection, clipboard and URL services; it does not implement editing or
rewrite the editing subtree.

The selectors include HTML, CEM-ML, XML, XHTML, SVG, MathML, XSLT, JSON, YAML,
CSV, Markdown and CSS. Supported conversions depend on the input and output
pair. Native diagnostics explain invalid input and unavailable conversions.
For example, try HTML → CEM-ML, CEM-ML → HTML, or JSON → YAML.

Give the example a **Title** and **Description**. The example list starts with
**Hello, CEM**, **Hello, CEM-ML**, **Login form CEM-ML**, **Markdown cem-ml**,
**YML to JSON**, and **CSV to CEM-ML**.
YML to JSON renders colored JSON; CSV to CEM-ML renders the typed data tree
with row arrays and string-valued cells. Select XML output on the same CSV
example to see the namespaced XML representation.
The Markdown example includes a `cem-ml svg` fence rendered as inline SVG.

**Copy Link** stores the title, description, code and selected formats in the
`title`, `description`, `source`, `input` and `output` query parameters. It
copies the URL and appends a named link to the current page's list, with its
description underneath. Opening a link restores all fields;
choose Render to execute its preview. If clipboard access is unavailable,
the page selects the link for manual copying. Links include the complete
source, so they are intended for small, shareable examples.

**Copy CLI** captures the current editor source and selected formats, copies a
Bash command, and displays it as a code block immediately after the toolbar.
Auto resolves to the same input hint used by Render. The command pipes literal
source through `printf '%s'` into `cem-ml convert /dev/stdin` and writes the converted
result to stdout without saving the input or output. Install `cem-ml` on PATH
before running it in Bash on a system with `/dev/stdin` (such as Linux or macOS).
Terminal escapes are disabled so the command emits reusable
document text. Title and description belong to the shareable link and do not
affect conversion. Clipboard failure leaves the code available for manual copy;
click again after editing to capture a new source/format snapshot.

Playground and Studio reuse the CLI package's generated command grammar and
literal Bash serializer. Playground adds the shared
`serializeCemMlCommandWithStdinText` wrapper rather than depending on Studio's
project-specific resolver service. The embedding page passes its existing
`mountCemView` capability as the third `initializePlayground` argument; the
Copy CLI button, status and code projection are authored in
`demo/playground-cli.xhtml` using the production `cem-action` control.

Build with `yarn nx run @epa-wg/cem-demo-element:build`. Nx builds the CLI
adapter dependency first; the demo compiles against its generated declarations
without recursively rebuilding its temporary command-schema source.

Source-only viewers (`demo="false"`) hide their empty live-demo region. An
explicit consumer-supplied preview remains visible. Code presentation consumes
the shared `--cem-typography-script-*` and `--cem-inset-container` tokens, with
standalone defaults when those tokens are absent.

## Server-rendered external demos

The SSR profile accepts a granted UTF-8 HTML or CEM-ML fragment up to
32 KiB. A direct source template can accompany authored named regions.
Use the `@epa-wg/cem-demo-element/ssr` entrypoint to install a trusted
reader before calling `defineCemDemoElement`. With a configured
`CemElementRuntime`, pass `runtime.readCemDemoSsrSource.bind(runtime)`
to `setCemDemoSsrSourceReader(document, reader)`. The reader checks the
source receipt, cross-origin grant, and consuming application's network
lease. See the [SSR participant contract](../../docs/cem-ml-cli-ssr-design.md#73-component-ssr-participants).

## Server-rendered demos with local declarations

Before upgrading an SSR demo with local declarations, register
`runtime.verifyCemDemoSsrRegistry.bind(runtime)` with
`setCemDemoSsrRegistryVerifier(document, verify)` from the same SSR
entrypoint. When demo-local declarations use resource-free scoped CSS,
configure the runtime with `retainedStylesheets`. The verifier checks
the registry owner, adopted instances and installed declaration styles.

## Tests

Storybook Chromium interaction stories are this package's unit tests.
The playground stories load the canonical editor declaration through the shared
Storybook runtime setup. Nx builds the runtime for browser targets; its test-only
dependency is excluded from production TypeScript project references to avoid
a cycle with the runtime's demo fixtures. They
cover inline and template HTML, explicit regions, programmatic and fetched
source, type detection, the Rust/WASM CEM-ML boundary, diagnostics, and the
absence of external CDN resources:

```sh
yarn nx run @epa-wg/cem-demo-element:test
```
