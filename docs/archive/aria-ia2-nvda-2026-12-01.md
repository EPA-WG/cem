# ARIA profile verification with Windows IAccessible2 and NVDA

Verified 2026-12-01 from revision `11f15cf2` on Windows 11 Pro 26H2
(`10.0.26300.9974`, AMD64). Used Microsoft Edge 158.0.4370.45 and
Firefox 150.0.2, with the signed portable NVDA 2026.3.1 release and its
OneCore speech driver.

Ran the headed fixture in both browser worker and main-thread fallback
modes. Each browser served twelve cases covering the pinned Recommendation
and Draft, both repeated-target orders of the Draft, and valid and invalid
states. Each case compared the native CEM export and the equivalent literal
control. The run verified DOM focus, the exact profile, render mode and
authored ID references before reading the focused accessibility object.
[Fixture instructions](../cem-element-aria-reference-profile.md#repeatable-chromium-accessibility-tree-probe)

A temporary NVDA probe read the focused IAccessible2 object and its resolved
relation targets. It also recorded the text NVDA sent to OneCore on focus
and invoked NVDA's `NVDA+d` annotation-summary gesture four times per field
through NVDA's input dispatcher. This exercised NVDA's details cycle without
a claim about physical keyboard use, DOM focus movement, or acoustic timing.
[NVDA annotations guide](https://api.nvaccess.org/documentation/userGuide.html#Annotations)

## Relation exposure and details cycle

Native exports and literal controls matched across all 24 cases and 48 field
observations. Both exposed **Profile field** as an editable text control.
The CEM export and literal DOM retained all authored references in both
browsers and both invalid states. In the table, **F** means “First detail”
and **S** means “Second detail”.

| Profile and authored sequence | Edge IAccessible2 | Firefox IAccessible2 | Edge `NVDA+d` × 4 | Firefox `NVDA+d` × 4 |
| --- | --- | --- | --- | --- |
| Recommendation · F | F | F | F, F, F, F | F, F, F, F |
| Draft · F, S, F | F, S | F, S, F | F, S, F, S | F, S, F, F |
| Draft · S, F, S | S, F | S, F, S | S, F, S, F | S, F, S, S |

The extracted sequences apply to details in both invalid states and to
error messages whenever the API exposed them. Edge removed repeated targets
and exposed the error relation only on invalid fields. Firefox kept order
and repeats and exposed the error relation in both states. NVDA's summary
cycle followed the browser's details relation and wrapped at its end.

## Error announcements

On focus, NVDA announced the field name and details indication. For invalid
fields it also sent “invalid entry” and the first error target's text. The
Recommendation spoke “First detail”. The Draft spoke “First detail” for
F, S, F and “Second detail” for S, F, S. Valid fields sent neither an
invalid-entry indication nor error text, including Firefox fields whose
error relation remained exposed. This result matched between native and
literal controls in both rendering modes.

JAWS and macOS/iOS VoiceOver remain separate acceptance rows. JAWS was
absent on the host. The configured Windows Sandbox launch returned
`Cancelled` and the default launch timed out on its local gRPC call.
The guest never reached the installer. No macOS or iOS test host was available.
