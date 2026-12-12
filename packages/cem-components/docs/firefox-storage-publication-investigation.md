# Firefox same-document storage publication

Investigation completed 2026-12-11 against `277d5690`; no production behavior
changed. The direct-write failure is independent of the recent header
composition. It occurs before notification/publication, not in theme rendering.

## Evidence

Run the bounded diagnostic with a fresh output directory:

```sh
node tools/cem-components/storage-publication-probes.mjs dist/reports/storage-publication-isolation-01
node tools/cem-components/storage-publication-probes.mjs dist/reports/storage-publication-primitive-02 --primitive-only
```

The first run covers Chromium 148.0.7778.96 and Firefox 150.0.2, each with the
current header and the page/nav declarations from `14769dfc^`, served as response
substitutions. All other source/runtime assets remain current: this isolates
composition, not historical whole-repository behavior. The probe uses a fresh
browser context per case, a 1280×900 viewport, and the default super-compact
header density. It does not repeat the geometry/theme matrices.

| Operation | Chromium, both compositions | Firefox, both compositions |
| --- | --- | --- |
| Direct same-page `localStorage.setItem` to dark | Storage, page and switch dark; CEM notification received | Storage dark; page and switch light; no CEM notification |
| Other same-origin page writes contrast-dark | Native storage event; page and switch updated | Native storage event; page and switch updated |
| Native menu selects light | Storage, page and switch light; CEM notification | Storage, page and switch light; CEM notification |

All four cases completed without page errors. Same-page state is observed after
render settlement and a bounded 1.5-second window. This is a diagnostic capture,
not a replacement for the original 30-second timeout or an acceptance pass.

The original failure remains unchanged at
`dist/reports/index-review-fragments-composed-storage-capture-firefox/failure.json`,
SHA-256 `2b91ac12bc0f8209a7310e21bccd20cd856a5da89885edc9cf143967a87ced75`.
New reports are in `dist/reports/storage-publication-isolation-01/observations.json`
and `dist/reports/storage-publication-primitive-{01,02}/observations.json`.
These local artifacts are retained separately from native-menu/keyboard evidence.
The probe refuses existing output directories and checks the original failure hash.

## Cause

`trackPageStorage` in
`packages/cem-elements/src/lib/internal/runtime-support/browser-storage.ts`
assigns wrappers to the storage instance, then records the window as tracked
without checking whether those wrappers were installed.

Chromium installs own callable methods. Firefox instead stores the functions'
string representations in localStorage entries named `setItem`, `removeItem`
and `clear`; method lookup still returns the native prototype methods. The
assignments do not throw, so the catch does not identify the failed installation.
A direct write therefore never calls `publishPageChange`.

This is consistent with the platform distinction: native storage notifications
target other documents sharing the storage area, not the writing document.
See the [HTML storage broadcast algorithm](https://html.spec.whatwg.org/multipage/webstorage.html#concept-storage-broadcast).
CEM supplies its own same-document notifications. Runtime-owned writes still
work because `bindStorage.write` publishes when no intercepted revision occurred.

The runtime-free probe reproduces failed instance assignment in Firefox. An
`Object.defineProperty` attempt also leaves the native method in place and
stores the function text. Thus changing only assignment syntax is insufficient.
A temporary prototype-level `setItem` wrapper successfully observes one local
write in each engine, excludes sessionStorage from its notification counter,
forwards sessionStorage writes, and preserves rejection of an invalid receiver.
It is restored in `finally`. This feasibility check does not test a complete
replacement implementation or authorize shipping one.

## Decision and next implementation gate

Recommended: preserve documented direct host-write support with guarded,
realm-owned prototype interception, subject to approval because it changes the
shared `Storage.prototype`. The alternative is an explicit host publication API,
which would change the existing direct-write contract and require demo/API
migration. No prototype patch, polling, manual fixture notification or assertion
weakening was shipped by this investigation.

After the decision, add cause-specific browser regressions for `setItem`,
`removeItem` and `clear`, verifying actual installation, no method-name storage
pollution, same-page and cross-tab updates, runtime-owned fallback, no duplicate
notifications, private application/session isolation, and native receiver/error
behavior. Include unavailable/immutable storage and multiple-runtime ownership
before adopting a shared interception lifecycle. Do not automatically delete
existing user keys named after methods when addressing the pollution.

Native selection, supplemental tooltips, canonical sizing and super-compact
metrics are unchanged. Physical input/AT acceptance, earlier raw failures and
pre-render timeout investigations remain separate.
