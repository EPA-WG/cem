# Localhost network interruption diagnosis

Latest result: the [post-reboot repeat](#post-reboot-repeat) passes all 2,145
browser loads with no interface resets. The earlier paired capture still proves
that IPv6 alone does not resolve the interruption when resets occur. Resume
component acceptance; retain host mitigation as a decision if the issue recurs.

## Initial finding — 2026-12-08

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

The follow-up below captures Windows Wi-Fi metrics and Linux events together. Any host network configuration change requires a decision;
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

## Paired capture during interface resets

The subsequent five-minute capture observed five route/address replacement
bursts while Windows Wi-Fi IPv4 and IPv6 metrics alternated 30 → 35 → 30 → 35 →
30 → 35. Automatic metrics remained enabled. Both Chromium probes reproduced
`ERR_NETWORK_CHANGED`; IPv6 loopback is not a sufficient mitigation on this host.

| Transport | Browser attempts | Failed loads | Cancelled requests | Direct HTTP checks |
| --- | ---: | ---: | ---: | ---: |
| IPv6 `[::1]:8080` | 1,096 | 3 | 6 | 599/599 pass |
| IPv4 `127.0.0.1:45809` | 1,091 | 3 | 6 | 598/598 pass |

Each failed load lost two `/data` fetches. These are independent attempts, with
no automatic retries. The retained three-second readiness assertion then failed.
No runtime or component code was loaded. Browser NetLogs contain 58 IPv6 and 59
IPv4 filtered network events; Linux monitor chunk counts differ because stream
chunking is not an event count.

Five bursts on 2026-12-09, UTC (December 8 locally):

| Linux IPv4 default-route deletion → restoration | Restored metric | Cancelled browser requests |
| --- | ---: | --- |
| 01:19:37.798 → .834 | 35 | None |
| 01:19:42.953 → .981 | 30 | IPv6 at .961 |
| 01:20:14.284 → .320 | 35 | IPv6 at .291–.292; IPv4 at .293–.295 |
| 01:20:39.950 → .982 | 30 | Both at .958 |
| 01:23:15.038 → .063 | 35 | IPv4 at .044–.045 |

The read-only Windows sampler captured 144 observations beginning at
01:19:29.058 UTC, about 18 seconds after the IPv6 probe began. Four first-changed
metric sample intervals overlap the corresponding Linux bursts; the final
35-valued sample begins roughly half a second after the final burst. Sampling
intervals include PowerShell startup and query time, so they bound observations,
not the exact Windows change instant. This is direct local correlation of the
host metrics and mirrored resets. It does not establish what made Windows
recalculate metrics (for example, radio link-speed changes were not sampled).

Reproduce with these three commands in separate terminals, using fresh output
paths to preserve prior reports:

```sh
node tools/cem-components/windows-network-metrics.mjs dist/reports/localhost-network-paired/windows-metrics.jsonl 300
node tools/cem-components/localhost-network-diagnostic.mjs dist/reports/localhost-network-paired/ipv6 --host=::1 --port=8080 --seconds=300
node tools/cem-components/localhost-network-diagnostic.mjs dist/reports/localhost-network-paired/ipv4 --seconds=300
```

For this capture the Windows sampler ran for 270 seconds, overlapping all five
bursts. It uses read-only `Get-NetIPInterface` queries for connected interfaces
and appends timestamped JSON Lines immediately. The initial `.ps1` attempt was
blocked by host script policy; the final Node tool invokes the read-only command
without changing execution policy. No `.ps1` file is shipped. All raw output is
retained under `dist/reports/localhost-network-paired/`; interface names remain
local. Node syntax and diff checks pass, and the sampler completed successfully.

Next decide whether to change host routing/network configuration before applying
any mitigation. A fixed Wi-Fi metric or a WSL networking alternative needs its
routing implications reviewed and an explicit decision; neither was applied.
Keep the failed requests visible and retain existing readiness limits. The next
independent component acceptance family remains text, icon and avatar.

## Post-reboot repeat

After the user reported rebooting the PC, the same simultaneous five-minute
probe ran with Chromium 148.0.7778.96 and two workers per transport. WSL still
reports mirrored networking. No network settings or probe deadlines changed.

| Transport | Browser loads passing | Direct HTTP checks passing | Cancelled requests |
| --- | ---: | ---: | ---: |
| IPv6 `[::1]:8080` | 1,076/1,076 | 599/599 | 0 |
| IPv4 `127.0.0.1:45953` | 1,069/1,069 | 597/597 | 0 |

Both Linux monitors recorded zero interface/route events. Each Chromium NetLog
contains only an initial `DNS_CONFIG_CHANGED` event in the filtered network
inventory, with no IP-address/network-change notifications. All 96 Windows
samples show Wi-Fi metrics of 30 for IPv4 and IPv6, with automatic metrics enabled.
The probes began at 2026-12-09 03:17:35 and 03:17:36 UTC (December 8 locally).
Raw artifacts remain in `dist/reports/localhost-network-post-reboot/`.

This is a clean observation after reboot, not proof of permanent resolution or
that reboot alone caused it. The earlier failures and IPv6 counterexample remain
valid. Resume text/icon/avatar component checks with existing startup-failure
capture. If network interruptions recur, revisit host mitigation before changing
settings. All temporary probe processes and servers completed normally.
