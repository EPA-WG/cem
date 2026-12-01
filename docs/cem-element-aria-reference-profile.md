# ARIA relationship profile review

Reviewed 2026-10-07. Keep native export on the pinned
`wai-aria-1.2-rec-20230606` profile by default. Do not infer a profile from browser
support, authored values or the current contents of an unversioned standards URL.

| Export profile | `aria-details` | `aria-errormessage` | Status |
| --- | --- | --- | --- |
| `wai-aria-1.2-rec-20230606` | Exactly one element | Exactly one element | Implemented default |
| `wai-aria-1.3-wd-20260604` | Nonempty ordered sequence | Nonempty ordered sequence | Explicit experimental opt-in |

The [WAI-ARIA 1.2 Recommendation, 6 June 2023](https://www.w3.org/TR/2023/REC-wai-aria-1.2-20230606/#aria-details)
defines a single details target;
[its error-message property](https://www.w3.org/TR/2023/REC-wai-aria-1.2-20230606/#aria-errormessage)
also has the ID-reference value type. The
[WAI-ARIA 1.3 Working Draft, 4 June 2026](https://www.w3.org/TR/2026/WD-wai-aria-1.3-20260604/#aria-details)
supports multiple details targets, and
[its error-message property](https://www.w3.org/TR/2026/WD-wai-aria-1.3-20260604/#aria-errormessage)
uses an ID-reference list. These changes justify a separate export profile;
the draft's publication does not by itself establish browser or assistive
technology interoperability.

For the experimental profile, preserve authored target order and
repetitions through the shared reference traversal. Never truncate a sequence
to make it pass the default profile, clone declarations, or rewrite source AST
references. The profile changes export cardinality only: node identity,
placement grants, unresolved-link policies and traversal bounds stay the same.
Literal browser attributes remain literal under both profiles. Role support,
error visibility and `aria-invalid` obligations remain separate accessibility
validation responsibilities.

Expose profile selection through explicit native export options and the
embedding runtime's configuration. Carry its exact identity through worker
requests, export/result cache identity, SSR output and hydration compatibility
checks. A mismatch requires a new render under the requested profile. Unknown
profiles fail preparation rather than silently choosing the newest profile.

Native consumers select `ElementReferenceExportOptions.aria_profile`; existing
projection entry points retain the Recommendation default. Browser embeddings
select `CemElementRuntimeOptions.ariaReferenceProfile`, and retained template
processing carries the same field in its execution identity. Coordinated SSR
uses `new CemSsrPlacementCoordinator({ ariaReferenceProfile })` and requires all
staged plans to match that profile. Both supported exact identifiers are
exported from the package as `DEFAULT_ARIA_REFERENCE_PROFILE` and
`EXPERIMENTAL_ARIA_REFERENCE_PROFILE`.

New snapshots and native DOM export responses retain the exact profile. Missing
legacy metadata means the pinned Recommendation. Draft identity separates
revision, patch, runtime policy and export cache keys; selecting it never changes
the source template or original references. Hydration with a different profile
retains the understood data island and producer identity, clears foreign placement
routes, and rerenders. Other policy mismatches remain subject to their existing
compatibility checks. Serialized profile and placement hints confer no authority.

### Browser and assistive-technology evidence

The following matrix distinguishes DOM exports, browser accessibility trees,
OS relations and screen-reader output for **both** `aria-details` and
`aria-errormessage`. Each result applies to its named browser and host.

| Environment | Recommendation profile | Draft profile | Evidence boundary |
| --- | --- | --- | --- |
| Chromium 148, Linux; worker and fallback | Single target exported | Ordered/repeated targets exported | Automated DOM attributes and target IDs |
| Chromium 148, Linux; SSR hydration | Profile retained; mismatch rerenders | Profile retained; mismatch rerenders | Automated resume and fresh native export |
| Chromium 148.0.7778.96, Ubuntu 26.04/WSL2; CDP, worker and fallback (2026-11-05) | Single target exposed | Ordered/repeated and reversed targets exposed | Internal AX tree; error-message relation exposed only while invalid; OS/AT untested |
| Firefox 150.0.2 + NVDA 2026.3.1, Windows 11 | Single target exposed. Error text announced only while invalid | IAccessible2 and `NVDA+d` kept order and repeats. Focus speech read the first error while invalid | Worker and fallback. Firefox exposed the error relation in both states |
| Edge 158.0.4370.45 + NVDA 2026.3.1, Windows 11 | Single target exposed. Error relation and announcement only while invalid | IAccessible2 dropped repeats. `NVDA+d` cycled the distinct targets in order. Focus speech read the first error while invalid | Worker and fallback |
| Chromium/Edge + JAWS, Windows | Not tested | Not tested | Relation exposure, details navigation and error announcements remain to verify |
| Safari + VoiceOver, macOS/iOS | Not tested | Not tested | Details navigation and error-message exposure remain to verify |
| Chromium 148.0.7778.96 + Orca 50.3, Ubuntu 26.04/WSL2 | Single target exposed. Error relation and announcement only while invalid | AT-SPI kept distinct targets in authored order and dropped repeats. Orca spoke the distinct error messages in variable order | Worker and fallback. Details indication announced. Separate details-target navigation unverified |
| Firefox 150.0.2 + Orca 50.3, Ubuntu 26.04/WSL2 | Single target exposed. Error relation in both states, with announcement only while invalid | AT-SPI kept order and repeats. Orca spoke the distinct error messages in variable order | Worker and fallback. Details indication announced. Separate details-target navigation unverified |

The [2026-12-01 Linux evidence](archive/aria-atspi-orca-2026-12-01.md)
records both invalid states, the literal-control comparison and exact
Orca error-message orders. All 24 pages exposed equivalent AT-SPI relations
for the CEM and literal controls.

The [2026-12-01 Windows evidence](archive/aria-ia2-nvda-2026-12-01.md)
records IAccessible2 targets, NVDA's four-step details cycle, and its
focus-time error announcements for both invalid states and both rendering
modes. Native and literal controls matched in all 24 pages.

The pinned [draft details contract](https://www.w3.org/TR/2026/WD-wai-aria-1.3-20260604/#aria-details)
allows accessibility APIs that cannot represent multiple relations to expose
only the first target. That is a possible interoperability limit, not a reason
for this exporter to truncate the authored sequence. The draft remains an
explicit experimental choice without a browser/AT interoperability claim.

Native one/many/empty/repeated cases, separate WASM workers, fallback, SSR export,
unknown-profile rejection and hydration mismatch fixtures are maintained with
the [archived consumer actions](archive/todo-snapshot-2026-10-10.md#next-consumer-actions). Manual interoperability
work remains a separate [delivery action](todo.md#native-surface-delivery-follow-ups).

### Repeatable Chromium accessibility-tree probe

Run `yarn nx run cem-elements:verify:aria-relations` to build the current runtime
and compare its native exports with equivalent literal HTML controls. The target
is uncached so its receipt describes an actual run in the current browser. It
writes `dist/reports/cem-elements/aria-relations.json`, including Chromium/OS
versions, consumed asset hashes, processing-mode counters and each observation.

The probe covers the Recommendation's single target and the draft's sequences
`first second first` and `second first second` in fresh worker and fallback
contexts. Each case checks both invalid states. It retains the original exported
DOM sequence, focuses the exact input and reads its
[CDP accessibility node](https://chromedevtools.github.io/devtools-protocol/tot/Accessibility/#method-getPartialAXTree).
Related backend DOM nodes are resolved individually, retaining order and repeats;
an ID-reference string alone is not the target observation. The literal control
uses separate IDs and the same visible text. Changing `aria-invalid` tests
browser relation exposure without changing native target sequences.

This measures Chromium's internal accessibility tree. It does not measure the
Linux AT-SPI bridge, Windows accessibility APIs, macOS accessibility APIs,
screen-reader speech or navigation. Keep those matrix entries pending even when
the probe passes. A browser's single-target mapping must never cause the CEM
exporter to truncate the authored draft sequence.

The [2026-11-05 browser receipt](archive/aria-browser-relations-2026-11-05.json)
records six export cases and twelve invalid-state comparisons. In that exact
Chromium build, details retain every target in order, including repetitions;
error-message relations do the same while invalid and are absent when valid.
Both DOM attributes remain intact in both states. Native exports match literal
controls, with the field name preserved. The 2026-11-05 receipt records Chromium CDP evidence.
One subsequent run timed out in the draft worker case with a recorded
`ERR_NETWORK_CHANGED` request failure. Its
[failed receipt](archive/aria-browser-relations-network-failure-2026-11-05.json)
is retained separately; that capture lacked the request path, so its precise
loading boundary remains unattributed. The probe now records failed paths and
initialization phase/counters. Passing runs do not explain that failure.

For an actual browser/AT run, use
`yarn nx run cem-elements:serve:aria-relations` on the tester's machine. Keep the
terminal running and open one of its twelve loopback URLs in the intended
browser. Each URL names the exact profile, worker/fallback mode, target sequence
and initial invalid state. The page contains separate **CEM native export** and
**Literal HTML control** fieldsets. Serving fixtures alone does not write an
acceptance result or overwrite the automated report. Stop with Ctrl+C.

Record one result per browser/OS/AT/profile/mode combination. Tab to each
**Profile field**, check its name, use the AT's details-navigation command and
record the target order and any repeated-target behavior. NVDA cycles its
annotation summaries with `NVDA+d`. JAWS 2027 uses `Insert+Shift+D` for
elements with details. With invalid state
true, record the actual error announcement and navigation; repeat with the
corresponding false-state URL. Compare with the literal control and retain
failures or inconclusive results. Include exact versions, date, source revision,
URL parameters, commands/keys, speech or relation observations and evidence.
An absent announcement does not justify removing the native DOM relationship.

[NVDA annotations guide](https://api.nvaccess.org/documentation/userGuide.html#Annotations)
[JAWS 2027 details shortcut](https://support.freedomscientific.com/downloads/jaws/JAWSWhatsNew)
