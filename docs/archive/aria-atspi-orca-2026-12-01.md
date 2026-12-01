# ARIA profile verification with Linux AT-SPI and Orca

Verified 2026-12-01 from revision `e513d63d`. The host was Ubuntu 26.04 LTS
under WSL2 with kernel `6.18.58.1-microsoft-standard-WSL2` and an X11 desktop
under Xvfb. Browser builds were Chrome for Testing 148.0.7778.96 and Firefox
150.0.2. Speech used Orca 50.3, AT-SPI2 2.60.4, Speech Dispatcher 0.12.1 and
eSpeak NG 1.52.0.

Ran `nx run cem-elements:verify:aria-relations`. The six Chromium CDP cases
passed, with twelve comparisons across the valid and invalid states. The draft
DOM and Chromium internal AX tree preserved both authored orders and their repeats.

For the headed AT run, the fixture server provided 12 pages per browser.
Each page covers one worker/fallback mode, profile, target sequence and initial
invalid state. Used X11 Tab events to focus each of the 48 native-export and
literal fields, verified DOM focus and profile, and queried the focused
AT-SPI object's name, role and relations. [Fixture instructions](../cem-element-aria-reference-profile.md#repeatable-chromium-accessibility-tree-probe)

Captured Orca's output to Speech Dispatcher and audio from the synthesizer's
PulseAudio monitor. The exact utterances below come from Orca's speech trace.
Pressed keypad Enter twice on each field to exercise both the basic and
detailed Where Am I commands. [Orca command reference](https://help.gnome.org/orca/commands_where_am_i.html)

## Relations exposed to the screen reader

The native export and literal control exposed the same AT-SPI name, role and
ordered relation lists in all 24 browser pages. Both exposed **Profile field**
as an entry. Details relations were available in both invalid states.
Chromium exposed error-message relations only with `aria-invalid=true`.
Firefox exposed those relations in both invalid states. These results held in
worker and fallback. In the table, **F** means “First detail” and **S** means
“Second detail”.

| Profile and authored target sequence | Chromium AT-SPI when the relation was exposed | Firefox AT-SPI |
| --- | --- | --- |
| Recommendation · F | F | F |
| Draft · F, S, F | F, S | F, S, F |
| Draft · S, F, S | S, F | S, F, S |

Chromium removed repeated targets at the Linux accessibility bridge. Firefox
preserved the ordered sequences with repeats. The DOM retained all authored
references in both browsers, including on valid fields.

## Orca output

Orca sent the field name and “has details in paragraph” on focus. With
`aria-invalid=true` it sent “invalid entry” followed by the related text.
In the valid state it sent no invalid-entry utterance in either browser.
Detailed Where Am I could repeat the error text. The procedure did not
establish separate details-target navigation or spoken preservation of the
authored repeat sequence.

This table records the related text in the focus-time invalid-entry utterance.
Orca announced each distinct message once per utterance. The order varied
between some native and literal controls even though their AT-SPI lists matched.

| Browser | Mode | Authored sequence | Native export spoken order | Literal control spoken order |
| --- | --- | --- | --- | --- |
| Chromium | worker | F | F | F |
| Chromium | worker | F, S, F | S, F | F, S |
| Chromium | worker | S, F, S | S, F | S, F |
| Chromium | fallback | F | F | F |
| Chromium | fallback | F, S, F | F, S | S, F |
| Chromium | fallback | S, F, S | S, F | S, F |
| Firefox | worker | F | F | F |
| Firefox | worker | F, S, F | S, F | F, S |
| Firefox | worker | S, F, S | F, S | S, F |
| Firefox | fallback | F | F | F |
| Firefox | fallback | F, S, F | S, F | S, F |
| Firefox | fallback | S, F, S | F, S | S, F |

Windows NVDA and JAWS, and macOS/iOS VoiceOver, remain pending. This run
records the named Linux software versions and synthetic keyboard navigation
in an X11 session. Physical-device behavior and interoperability of the
draft across browsers and screen readers remain unverified.
