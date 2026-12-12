# Firefox same-document storage publication

The initial investigation completed 2026-12-11 against `277d5690` without
production changes. The subsequently approved repair is recorded below. The direct-write failure is independent of the recent header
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

## Initial decision and implementation gate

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

## Adopted guarded interception (2026-12-11)

The user approved guarded prototype interception. `browser-storage.ts` now shares
one interceptor registry between runtime copies in a realm. Only subscribed
page-local storage receivers publish CEM notifications. The interceptor retains
native receiver/argument validation, converts DOMString arguments once, and
publishes only after a successful call. Private application keys and session
storage do not produce page-local notifications; native cross-document events
are filtered by their actual storage area.

Subscriptions are reference-counted. The last unsubscribe restores each method
only if CEM still owns it; later host replacements are preserved. Installation
preflights all three descriptors and rolls back partial installation. Frozen or
unavailable hosts retain native refusal behavior, while writable runtime-owned
operations retain their explicit notification fallback. Existing user storage
keys named `setItem`, `removeItem` or `clear` are never removed.

The revision counter is shared across module copies, avoiding duplicate runtime
notifications. Checkpoint method guards compare backing implementations through
known CEM wrappers, so installing/parking/resuming observation does not itself
invalidate authority. Host-created replacements remain distinct and invalidate
the guard. This covers both page-local and private session method pins.

Focused verification:

- `cem-elements:test:browser-storage` runs 14 scenarios in each engine: 28 passed
  in Chromium 148.0.7778.96 and Firefox 150.0.2. Coverage includes set/remove/clear,
  deduplication across modules, unsubscribe/resubscribe, host replacement and
  delegation, native errors/coercion/quota, existing keys, unavailable/frozen and
  partly immutable hosts, retained receivers, private/session isolation, native
  cross-tab and iframe session events, and backing-method pins.
- Original implementation controls remain in `storage-regression-before-01`
  (six failures). The initially detected CEM method-pin lifecycle failures are
  retained in `storage-regression-pins-before-01` (two failures). The adopted
  passing suite is `storage-regression-pins-after-01`.
- Integrated direct-write, cross-tab and native menu checks pass with current
  and prior page compositions in both engines. Fresh reports live under
  `storage-publication-adopted-*`. `--expect-publication` adds explicit same-page
  page/switch and no-pollution assertions to the diagnostic runner.
- The old diagnostic field `native` meant equality with `Storage.prototype`,
  which cannot distinguish a native method from an intercepted prototype. New
  reports call this `matchesPrototype`; historical reports remain unchanged.
- The final package build (including TypeScript compilation), changed-file lint
  and 22 gallery/theme-switch/tooltip stories pass.
- The gallery fallback story now retrieves an unwrapped native method from a
  separate realm. It no longer uses instance assignment, which cannot bypass
  the interceptor reliably in Firefox.

Reproduction (use a new report directory for each run):

```sh
yarn nx run cem-elements:test:browser-storage --args=dist/reports/storage-regression-new
node tools/cem-components/storage-publication-probes.mjs dist/reports/storage-publication-new --expect-publication
```

The first attempt using `nx exec` refused the workspace project-graph cycle.
The dedicated test target runs successfully through Nx; no graph configuration
was changed to bypass the cycle. Package-wide lint reports 27 errors in unchanged
files; lint for the changed storage source, fixture and gallery story passes.

At storage-repair adoption, the four `Theme Text Storage` checkpoint stories stopped at initial rendering with
`theme choice inventory changed: 0`. Replacing only the built storage module with
the `b703f67b` implementation reproduces all four failures; the adopted module was
restored afterward. These raw logs are retained separately in
`dist/reports/storage-adoption-validation/`. The fixture expects eagerly rendered
theme choices despite the accepted inert popup payload. That blocked complete
checkpoint acceptance without erasing the focused method-pin evidence. The fixture
repair and subsequent recovery results are recorded below.

No CEM UI declarations, theme tokens, native selection behavior, supplemental
tooltips or super-compact sizing changed. The existing header evidence audit
still verifies 183 retained files, including its raw startup failures. Full
physical-device/AT acceptance remains open.


## Checkpoint theme-choice fixture repair (2026-12-11)

The storage fixture now registers the full production declaration set, including
`cem-dropdown` and `cem-menu`, in every scenario. The previous storage-only set
loaded the theme switch, icon and icon-button, leaving its new template payload
inert and its expected six choices unrendered. No production declaration or
runtime change was needed.

Once those controllers are present, choice activation must follow menu opening.
The fixture opens the menu with its existing trigger before selecting Light,
and reopens it before selecting Presentation. This preserves the actual popup
interaction path instead of clicking hidden choices. The intermediate run that
still clicked the closed menu is retained: three refusal stories passed, while
the worker repeated-resume story reached two successful handoffs and then failed
its theme-persistence assertion.

All ten theme checkpoint stories now pass (28 worker/fallback scenarios), including
the six popup stories sharing this helper. Their coverage includes repeated popup
and reference-geometry recovery plus endpoint, policy, geometry and controller
refusals. The four storage stories account for 12 of those scenarios and retain
assertions for both independent storage subscriptions, six choices plus trigger
per switch, control-node identity, no replayed input, edited Unicode draft,
focused control and backward selection across recovery/refusal. Positive cases
still verify fresh live storage, Light/Presentation selection and a new storage
key after two generation handoffs. Assertions and timeouts were not weakened.

These are programmatic fixture interactions and retained native-state assertions;
they do not add physical-input or spoken-AT coverage. Canonical UI declarations,
CEM theme sizes, super-compact metrics and supplemental tooltips are untouched.

Raw logs and lint comparisons live in
`dist/reports/checkpoint-theme-fixture-01/`. The initial `storage-stories.log`
retains the closed-menu failure; `storage-stories-open-menu.log` records the four
passing storage stories; `all-theme-stories.log` records the ten-story pass.
`retained-sha256.json` pins both earlier zero-choice failure
logs from `storage-adoption-validation`. Focused lint has zero errors and the
same 471 existing warnings as the unchanged fixture.
