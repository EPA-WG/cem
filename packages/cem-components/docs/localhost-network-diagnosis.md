# Localhost network interruption diagnosis

## Finding — 2026-12-08

A component-free Chromium probe reproduced `net::ERR_NETWORK_CHANGED` on a
localhost module request during Linux `eth0` address/route replacement. Chromium
NetLog records IP-address and network-change notifications at the same time.
This establishes an environmental reproduction without the CEM runtime; it does
not attribute every historical readiness timeout to this mechanism.

The host reports WSL **mirrored** networking. Linux default-route metrics moved
30 → 35 → 30 while the same addresses were deleted and re-added. A subsequent
read-only Windows snapshot reports Wi-Fi automatic metrics enabled, currently
30 for IPv4 and IPv6. That snapshot does not establish the Windows-side trigger.

The pattern matches [WSL issue #42232](https://github.com/microsoft/WSL/issues/42232),
which reports mirrored-interface replacement after Windows automatic metric
changes. This is a plausible explanation, not a synchronized local proof of
automatic-metric causation. Microsoft's [networking documentation](https://learn.microsoft.com/en-us/windows/wsl/networking)
describes mirrored mode. No network settings were changed during this work.

## Reproduction and evidence

Run from the repository with Node 24, installed Playwright Chromium and Linux
`iproute2`:

```sh
node tools/cem-components/localhost-network-diagnostic.mjs dist/reports/localhost-network-initial --seconds=180 --workers=2
```

The diagnostic starts an isolated loopback HTTP server, loads local CSS and a
module with eight fetches, and records independent browser attempts alongside
direct Node HTTP checks and `ip -ts monitor link address route`. It uses the
documented [Chromium NetLog flag](https://www.chromium.org/developers/design-documents/network-stack/netlog/).
It does not retry failed attempts or change acceptance deadlines. Duration is
bounded to 5–600 seconds and concurrency to 1–4 workers. Diagnostic completion
exits successfully even if failures were observed: inspect `summary.json`.

The 180-second capture used Chromium 148.0.7778.96 and two workers:

| Observation | Result |
| --- | ---: |
| Browser attempts | 663 |
| Failed browser attempts | 1 |
| Requests cancelled with `ERR_NETWORK_CHANGED` | 1 |
| Direct HTTP checks | 359 |
| Failed direct checks | 0 |
| Linux monitor output chunks (not individual events) | 52 |
| Filtered Chromium network-change events | 23 |

Timeline on 2026-12-09, explicitly UTC (December 8 locally):

| Time | Observation |
| --- | --- |
| 00:58:47.596 | Capture starts. |
| 00:59:30.011–.049 | Addresses/routes replaced; default metric 30 → 35. |
| 00:59:39.993 | Affected browser navigation begins. |
| 00:59:40.036–.079 | Addresses/routes replaced again; metric 35 → 30. |
| 00:59:40.054–.065 | Chromium logs IP-address/network changes. |
| 00:59:40.064 | Local `/module.js` fails with `ERR_NETWORK_CHANGED`. |

The affected attempt then reaches its unchanged three-second readiness timeout.
Direct checks provide a sampled server control, not proof of continuous network
availability between samples. Linux monitor timestamps and browser callbacks
are observations with scheduling delay. No loopback-address replacement was
recorded.

Raw `netlog.json`, `observations.json` and `summary.json` remain under
`dist/reports/localhost-network-initial/`. Reports contain interface addresses
and remain local ignored artifacts. The original gallery failure remains at
`dist/reports/layout-gap-pointer-chromium-1280-diagnostic-interruption/startup-failure.json`.
Successful isolated component matrices remain valid separate evidence; they do
not establish that concurrency caused the interruptions.

Verification: Node syntax and `git diff --check` pass. A separate five-second,
one-worker smoke completed 10/10 browser attempts and 10/10 direct checks.
The long reproduction is diagnostic evidence, not a passing component matrix.

## Next and limits

Next capture Windows Wi-Fi metrics and Linux events concurrently to establish
the local trigger. Any host network configuration change requires a decision;
do not apply the upstream workaround automatically. Preserve raw failures and
unchanged readiness assertions rather than masking interruptions with retries.

Component acceptance remains at 86/122 page compositions. The next family is
text, icon and avatar. Supplemental tooltips and super-compact dimensions are
unchanged. Retain the raw Firefox native-select failure and its separate passing
keyboard evidence, plus earlier Chromium editing and canonical paginator issues.

After commit/push, context may be cleared. Resume from this report,
`docs/todo.md`, `CLAUDE.md` and the current working tree.

## IPv6 loopback comparison

The diagnostic now accepts `--host=::1 --port=8080` (IPv4 and an allocated port
remain the defaults). External-request filtering uses the exact selected origin.
A simultaneous 180-second comparison produced:

| Address | Browser attempts passing | Direct checks passing | Linux event chunks |
| --- | ---: | ---: | ---: |
| `http://[::1]:8080` | 671/671 | 360/360 | 0 |
| `http://127.0.0.1:45001` | 666/666 | 359/359 | 0 |

An independent curl request to IPv6 also returned HTTP 200. Both captures contain
one initial NetLog network event and no failed requests. Reports are retained in
`dist/reports/localhost-network-ipv6/` and
`dist/reports/localhost-network-ipv4-control/`. Syntax and diff checks pass.

IPv6 loopback works on this host. No interface reset occurred in this window,
so these results do not establish that IPv6 avoids the earlier cancellation.
Repeat both transports during naturally occurring resets before adopting IPv6
as a mitigation. The temporary diagnostic servers stop when their captures end.
