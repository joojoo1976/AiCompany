# n8n Security and Persistence Report

**Audit:** Independent forensic audit, `E:\MyCompany\AI-Company`  
**Audit date:** 2026-12-29 (local UTC+02:00)  
**Audit mode:** Read-only observation; no n8n restart, stop/kill, configuration change, workflow execution, MCP enablement, database write, credential change, encryption-key exposure, or firewall change was performed.  
**Overall n8n status:** **RUNNING NOW; ANTIGRAVITY-DEPENDENT; WILDCARD-BOUND; UNCONFIGURED/UNCLAIMED; MCP DISABLED; NO WORKFLOWS OR CREDENTIALS; NOT PERSISTENT.**

Evidence files below are under `audit/evidence/independent-forensic-audit/` unless otherwise noted.

---

## 1. Bottom line

| Question | Independent result | Evidence level | Final status |
|---|---|---|---|
| Is n8n genuinely running now? | Yes: one main process PID `243548`, `/healthz` HTTP 200 `{"status":"ok"}`, `/` HTTP 200 HTML, `/rest/settings` HTTP 200 | E3 | **YES (process reachable)** |
| Version | `2.50.20` via `node node_modules\n8n\bin\n8n --version`; package metadata version `2.50.20`; license field `SEE LICENSE IN LICENSE.md` | E3 | **VERIFIED** |
| Is it independent/persistent? | No: descendant chain `explorer(4544) -> Antigravity(217508) -> language_server(1266972) -> powershell(36984) -> node(243548) -> task-runner(33340)`; no service, scheduled task, Run key, or Startup entry found | E2/E3 | **NO - ANTIGRAVITY-DEPENDENT** |
| Exact listening address on 5678 | `LocalAddress=::`, `LocalPort=5678`, `OwningProcess=243548`, `CreationTime=2026-12-29 13:37:15` (IPv6 wildcard / dual-stack; no `127.0.0.1` or `0.0.0.0` specific socket). Same PID also owns `127.0.0.1:5679`. | E3 | **WILDCARD `::` ON 5678** |
| Local reachability tests | TCP to port 5678 succeeded on `127.0.0.1`, `::1`, `192.168.1.4`, `172.23.224.1`, and `172.18.32.1` | E3 | **REACHABLE LOCALLY ON THOSE ADDRESSES** |
| Reachability from another LAN device | No controlled second-device test performed | — | **`LAN_REACHABILITY: NOT_VERIFIED`** |
| Do firewall rules protect it? | No: two enabled Public-profile Inbound Allow rules apply to `C:\program files\nodejs\node.exe` with Protocol TCP and UDP, `LocalPort=Any`, `RemotePort=Any`, `LocalAddress=Any`, `RemoteAddress=Any`; both network interfaces currently Public | E2/E3 | **NO - OVERBROAD NODE.EXE ALLOW RULES** |
| Original workflows/credentials present? | `workflow_entity=0`, `credentials_entity=0`, `execution_entity=0`, `workflow_history=0`, `shared_workflow=0`; integrity `ok`; 379 migrations | E1/E2/E3 (read-only DB) | **NO CURRENT WORKFLOWS/CREDENTIALS; whether originals ever existed is UNKNOWN** |
| Owner setup / authentication | `userManagement.isInstanceOwnerSetUp=false`; `/rest/settings` shows `showSetupOnFirstLoad=true`; one user row with null email/name; `/rest/workflows`, `/rest/credentials`, `/rest/executions` return 401 unauthenticated | E2/E3 | **UNCLAIMED / OWNER SETUP INCOMPLETE** |
| MCP connectivity/execution | `/mcp-server/http` POST returns `{"message":"MCP access is disabled"}`; other `/mcp...` probes return SPA HTML/404; DB MCP registry connections `0`; no safe workflow executed | E3 | **NO - MCP DISABLED / NOT CONNECTED** |
| Encryption key file exists | `C:\Users\foryo\.n8n\config` exists, 56 bytes, contains `encryptionKey` key; value was not read/printed/reproduced | E1/E2 | **KEY FILE PRESENT; ORIGINAL KEYS/CREDENTIALS UNVERIFIED** |
| Prior startup failures/exit code 1 claims | No failure logs/stdout/stderr recovered; four `instance-joined` events found in event logs; historical failure causes unknown | E0/E1 | **UNKNOWN - NOT INDEPENDENTLY ESTABLISHED** |

**Preserved genuine positive:** the n8n process is alive now, installed version is genuinely `2.50.20`, the editor HTML shell and `/healthz` respond, database integrity check returns `ok`, and unauthenticated workflow/credential/execution REST calls return 401. These facts do not establish persistence, configured workflows, credentials, MCP, or secure binding.

---

## 2. Process identity, parentage, and current listeners

### 2.1 Current processes

Captured from `Get-CimInstance Win32_Process` and process-tree evidence at baseline (`2026-12-29T13:48:15.1808505+02:00`), owner re-check captured in `35-persistence-owners-package.txt`, tree in `03-service-process-trees.txt`, sockets in `02-key-listen-sockets.txt` and `06-firewall.txt`.

| PID | PPID | Name | Created | Executable | Command line (secrets none observed) | Owner | Role |
|---|---|---|---|---|---|---|---|
| 4544 | 5640 (not found) | `explorer.exe` | 2026-12-25 13:45:45 | `C:\WINDOWS\Explorer.EXE` | `C:\WINDOWS\Explorer.EXE` | `DESKTOP-87P7313\foryo` | User shell ancestor |
| 217508 | 4544 | `Antigravity.exe` | 2026-12-29 13:28:30 | `C:\Users\foryo\AppData\Local\Programs\Antigravity\Antigravity.exe` | `"C:\Users\foryo\AppData\Local\Programs\Antigravity\Antigravity.exe"` | `DESKTOP-87P7313\foryo` | IDE UI launcher root |
| 1266972 | 217508 | `language_server.exe` | 2026-12-29 13:28:31 | `C:\Users\foryo\AppData\Local\Programs\Antigravity\resources\bin\language_server.exe` | `language_server.exe --standalone --override_ide_name antigravity --subclient_type hub ...` | `DESKTOP-87P7313\foryo` | IDE language server |
| 36984 | 1266972 | `powershell.exe` | 2026-12-29 13:36:56 | `C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe` | `... cd E:\MyCompany\AI-Company ; node node_modules\n8n\bin\n8n start --host 127.0.0.1 2>&1 \| Select-Object -Last 15` | `DESKTOP-87P7313\foryo` | Antigravity child launcher; no log file path retained in its command |
| 243548 | 36984 | `node.exe` | 2026-12-29 13:36:57 | `C:\Program Files\nodejs\node.exe` | `"C:\Program Files\nodejs\node.exe" node_modules\n8n\bin\n8n start --host 127.0.0.1` | `DESKTOP-87P7313\foryo` | n8n main process |
| 33340 | 243548 | `node.exe` | 2026-12-29 13:37:15 | `C:\Program Files\nodejs\node.exe` | `node --disallow-code-generation-from-strings --disable-proto=delete --no-experimental-webstorage E:\MyCompany\AI-Company\node_modules\@n8n\task-runner\dist\start.js` | `DESKTOP-87P7313\foryo` | n8n task-runner child |

**Additional observations:**
- Working directory is inferred from the launcher's `cd E:\MyCompany\AI-Company`; the n8n executable path is under the repository `node_modules`.
- One n8n main process and one task-runner child were found; no second n8n listener or duplicate main instance was observed in the current snapshot.
- Historical PIDs from previous reports, `164048` (n8n) and `179508` (Command Center), returned `PID NOT_FOUND` in the baseline check (`35-persistence-owners-package.txt`). They are not current processes.
- The launcher pipeline sends stdout/stderr through `Select-Object -Last 15` to the parent PowerShell; no redirect file or retained output for this invocation was recovered.

### 2.2 Current listening sockets

`Get-NetTCPConnection -State Listen` filtered for relevant ports (`02-key-listen-sockets.txt`, `06-firewall.txt`, `43-n8n-cli-config-help.txt`):

| LocalAddress | LocalPort | OwningProcess | CreationTime | Notes |
|---|---:|---:|---|---|
| `::` | 5678 | 243548 | 2026-12-29 13:37:15 | Wildcard listener; accepts IPv6 and (dual-stack) IPv4 connections; not loopback-only |
| `127.0.0.1` | 5679 | 243548 | 2026-12-29 13:37:15 | Loopback-only secondary listener owned by n8n main process |
| `127.0.0.1` | 55005 | 206964 | 2026-12-29 13:29:41 | Command Center (contrast: loopback-only) |

There is no separate `127.0.0.1:5678` or `0.0.0.0:5678` socket row: the sole 5678 listener is the `::` wildcard socket. The browser URL `http://127.0.0.1:5678` does not change the bind address.

### 2.3 Persistence

- **OBSERVED FACT:** The n8n process is a descendant of the running Antigravity IDE. No Windows service, scheduled task, `Run`/`RunOnce` registry entry, or Startup-folder entry referencing n8n or this repository was found (`15-persistence.txt`, `35-persistence-owners-package.txt`).
- **INFERENCE (not tested):** Closing or terminating Antigravity/PID 217508 would very likely terminate `language_server.exe` and its PowerShell children, which would terminate n8n. This was **not** tested because the directive prohibits killing processes/restarting services during the forensic baseline.
- **UNKNOWN:** Reboot survival. No persistence mechanism was found, and no reboot test was performed. Any claim that n8n is "resumed persistent" or survives independently of Antigravity is unsupported.
- **Comparison to prior PID claim:** The previous report associated n8n with PID `164048`; that PID is absent. Current PID is `243548`, created `13:36:57`, more than an hour after the earlier 13:29 Command Center launch. The current process's parent chain remains entirely under Antigravity.

---

## 3. Installed version, start CLI, and why the bind is wildcard

### 3.1 Version and package metadata

| Check | Exact command | Timestamp | Exit/status | Actual output | Evidence |
|---|---|---|---|---|---|
| n8n CLI version | `node node_modules\n8n\bin\n8n --version` | 2026-12-29T14:08:13.4310486+02:00 | exit 0 | `2.50.20` | `36-n8n-metadata.txt` |
| Installed package version/license | Read `node_modules\n8n\package.json` metadata | 14:08:13.4310486+02:00 | exit 0 | `version=2.50.20`, `license=SEE LICENSE IN LICENSE.md` | `36-n8n-metadata.txt` |
| Repository `package.json` | Read `package.json` | 14:08:13.4310486+02:00 | exit 0 | dependencies `n8n ^2.50.20`, `three ^0.188.0` | `36-n8n-metadata.txt` |
| Installed nodes directory | Inspect `C:\Users\foryo\.n8n\nodes\package.json` | 14:08:13.4310486+02:00 | exit 0 | `{"name":"installed-nodes","private":true,"dependencies":{}}` | `36-n8n-metadata.txt` |

**Result:** installed n8n version `2.50.20` is verified. The license metadata is quoted only as package metadata; no separate legal interpretation is made here.

### 3.2 CLI `--host` is not a documented `n8n start` option

| Check | Exact command | Timestamp | Exit | Actual output | Evidence |
|---|---|---|---|---|---|
| Full start help | `node node_modules\n8n\bin\n8n start --help` | 2026-12-29T14:13:23.7710567+02:00 | 0 | `USAGE $ n8n start`; `FLAGS -h, --help Show CLI help; -o, --open opens the UI automatically in browser`; no `--host`, `--listen`, or address flag | `44-n8n-start-help-full.txt` |
| Filtered help check | Read help lines matching host/listen/port | 14:12:48.1997827+02:00 | 0 | Only `-h, --help` and `-o, --open` | `43-n8n-cli-config-help.txt` |

Current parent command nevertheless launched `n8n start --host 127.0.0.1`. The observed socket remains `:: : 5678`; therefore that CLI argument did **not** restrict the listener to loopback. The process did not exit despite the undocumented option, but the exact argument-parsing path/output of that invocation was not retained.

### 3.3 Supported installed configuration for listen address

Static inspection of installed `node_modules` (`39-n8n-listen-address-source.txt`, `48-n8n-listen-address-code.txt`):

- `node_modules\@n8n\config\dist\index.js` lines 271-274 decorate `GlobalConfig.listen_address` with `Env('N8N_LISTEN_ADDRESS')`, and separately define `N8N_HOST` (for hostname) and `N8N_PORT`.
- `node_modules\n8n\dist\abstract-server.js` line 167 reads `const { port, listen_address: address } = ... GlobalConfig`; line 186 calls `this.server.listen(port, address, ...)`; line 176 error text explicitly points operators to `N8N_LISTEN_ADDRESS` and/or `N8N_WORKER_SERVER_ADDRESS`.
- `N8N_HOST` is the hostname used by n8n for URLs/display; it is distinct from `N8N_LISTEN_ADDRESS`, the address on which the HTTP server binds. Setting `N8N_HOST` or passing an unsupported `--host` flag is not an equivalent substitute.

**CORRECTION:** The previous approach of using a CLI `--host` flag did not constrain the socket and is not the installed version's documented listen-address mechanism. The supported control for this release is the `N8N_LISTEN_ADDRESS` environment variable (for example `127.0.0.1`) before starting n8n, with actual socket verification afterward. No restart was performed to test this correction.

**Note on unrelated environment:** The PowerShell launcher for the Command Center at 13:29:39 (PID 221256, parent of PID 206964) contains `$env:N8N_HOST="0.0.0.0"` and `$env:N8N_PORT="5678"` before launching `node tools/server.js`. That is a separate shell/process from n8n's later launcher PID 36984 (13:36:56). Those variables should not be attributed to current n8n PID 243548, and no evidence was recovered showing a valid `N8N_LISTEN_ADDRESS` set for the current n8n process. The wildcard socket is direct evidence that the intended loopback bind was not applied.

---

## 4. External access and Windows Firewall

### 4.1 Interface and network profile state

Observed in `25-network-firewall.txt` and `06-firewall.txt` (captured ~13:48-13:58+02:00):

- Firewall profiles: Domain, Private, and Public all `Enabled=True`, `DefaultInboundAction=NotConfigured`, `DefaultOutboundAction=NotConfigured`. (Local policy reported `Firewall Policy BlockInbound,AllowOutbound` in `06-firewall-detail.txt`; explicit allow rules still permit matching traffic.)
- Active network profiles:
  - `Orange-yCY4` Wi-Fi: category `Public`, IPv4Connectivity `Internet`, IPv6Connectivity `NoTraffic`, IPv4 address `192.168.1.4/24`.
  - `Unidentified network` Ethernet: category `Public`, `NoTraffic`, link-local `169.254.158.119/16`.
- Other interface addresses: `vEthernet (WSL (Hyper-V firewall)) 172.18.32.1/20`; `vEthernet (Default Switch) 172.23.224.1/20`; `Local Area Connection* 15 169.254.9.24/16`; `Local Area Connection* 2 169.254.27.205/16`; `Local Area Connection* 1 169.254.79.187/16`; loopback `127.0.0.1/8`.

### 4.2 Local TCP reachability probes

From `06-connectivity.txt` (captured around 13:50+02:00; baseline timestamps around 13:48-13:50):

| Target address and port | TCP connect result | RemoteAddress observed |
|---|---|---|
| `127.0.0.1:5678` | True | `127.0.0.1` |
| `::1:5678` | True | `::1` |
| `192.168.1.4:5678` | True | `192.168.1.4` |
| `172.23.224.1:5678` | True | `172.23.224.1` |
| `172.18.32.1:5678` | True | `172.18.32.1` |
| `127.0.0.1:55005` | True | — |
| `192.168.1.4:55005` | False | — (Command Center loopback-only) |

These are connections initiated on the same Windows host to its own interface addresses. They prove the n8n wildcard listener accepts connections on those local interfaces; they do **not** prove a separate LAN device can connect.

**Required caveat:** **`LAN_REACHABILITY: NOT_VERIFIED`**. No controlled test from a second authorized LAN device was available/performed during this audit. Link-local `169.254.x` addresses were not tested. External reachability must not be claimed as proven reachable or blocked.

### 4.3 Firewall rules relevant to n8n

Observed in `06-firewall-detail.txt` and `25-network-firewall.txt`:

| Rule | Enabled | Direction | Action | Profile | Program | Protocol / Port | LocalAddress / RemoteAddress |
|---|---|---|---|---|---|---|---|
| Node.js JavaScript Runtime (TCP user rule) | True | Inbound | Allow | Public | `C:\program files\nodejs\node.exe` | TCP, LocalPort=Any, RemotePort=Any | LocalAddress=Any, RemoteAddress=Any |
| Node.js JavaScript Runtime (UDP user rule) | True | Inbound | Allow | Public | `C:\program files\nodejs\node.exe` | UDP, LocalPort=Any, RemotePort=Any | LocalAddress=Any, RemoteAddress=Any |

- These rules allow **any** remote address to send traffic to **any** port/protocol listed for any Node.js process on the machine, on the Public profile used by the active Wi-Fi network. They are not restricted to port 5678, loopback, or a private subnet.
- Because they match `node.exe` generally, they also cover other Node listeners (for example, if Command Center or another Node service were bound outside loopback; Command Center currently is loopback-only).
- No dedicated inbound rule limited to loopback was found; these overbroad rules mean the Windows Firewall is **not protecting n8n** from potential LAN access.
- Rule GUIDs/names and creation origin/history were not established; do not infer who created them beyond observed rule state. Firewall rules were not modified during this audit.

**SECURITY RISK (High, corroborated by bind + rules; external device reachability still unverified):** n8n listens on wildcard `:: :5678`, both active network profiles are Public, and enabled Public inbound Allow-Any rules exist for `node.exe`. Combined with `showSetupOnFirstLoad=true` and owner setup not completed, an unclaimed n8n setup interface may be reachable to other devices on the same network. Whether a specific bypass/owner-takeover sequence is exploitable was not tested and is not claimed as a verified exploit; the exposure conditions themselves are observed facts.

---

## 5. n8n HTTP surface, authentication, and actual functionality

All HTTP probes executed at `2026-12-29T14:04:41.9052935+02:00` against `http://127.0.0.1:5678` (`33-n8n-http-probes.txt`; settings raw in `n8n-rest-settings.json`; MCP POST probes in `mcp-post.resp`, `n8n_mcp*.resp` captured 13:54):

| Method and endpoint | HTTP | Content-Type | Bytes | Actual output summary | Status / classification |
|---|---:|---|---:|---|---|
| `GET /healthz` | 200 | `application/json; charset=utf-8` | 15 | `{"status":"ok"}` | **PASS (liveness only)** |
| `GET /` | 200 | `text/html; charset=utf-8` | 2734 | n8n SPA editor HTML shell | **PASS (UI shell only; no browser interaction test)** |
| `GET /rest/settings` | 200 | `application/json; charset=utf-8` | 963 | Public settings JSON; `userManagement.authenticationMethod="email"`, `showSetupOnFirstLoad=true`, `smtpSetup=false`; active modules include MCP-related entries (`mcp`, `mcp-discovery`, `mcp-registry`) | **OBSERVED: setup pending; module advertised does not mean endpoint enabled** |
| `GET /rest/workflows` | 401 | `application/json; charset=utf-8` | 43 | `{"status":"error","message":"Unauthorized"}` | **Auth gate responds; unauthenticated data not disclosed** |
| `GET /rest/credentials` | 401 | `application/json; charset=utf-8` | 43 | `{"status":"error","message":"Unauthorized"}` | **Auth gate responds** |
| `GET /rest/executions` | 401 | `application/json; charset=utf-8` | 43 | `{"status":"error","message":"Unauthorized"}` | **Auth gate responds** |
| `GET /rest/owner/setup` | 404 | `text/html; charset=utf-8` | 155 | `Cannot GET /rest/owner/setup` | Route not available via GET; does not prove setup completed (DB shows otherwise) |
| `POST /mcp` | 404 | `text/html; charset=utf-8` | 143 | `Cannot POST /mcp` | **FAIL - no MCP endpoint at `/mcp`** |
| `GET /mcp` | 200 | `text/html; charset=utf-8` | 2734 | SPA editor HTML fallback | **NOT MCP** (HTML shell, not MCP transport) |
| `GET /mcp-server/sse` | 200 | `text/html; charset=utf-8` | 2734 | SPA editor HTML fallback | **NOT MCP transport; must not be counted as working MCP** |
| `GET /mcp-server/message` | 200 | `text/html; charset=utf-8` | 2734 | SPA editor HTML fallback | **NOT MCP transport** |
| `POST /mcp-server/http` | 404 | `application/json; charset=utf-8` | 36 | `{"message":"MCP access is disabled"}` | **FAIL - instance MCP disabled** |
| `GET /rest/mcp/settings` | 404 | `text/html; charset=utf-8` | 156 | `Cannot GET /rest/mcp/settings` | **FAIL/unavailable** |
| `GET /rest/mcp/servers` | 404 | `text/html; charset=utf-8` | 155 | `Cannot GET /rest/mcp/servers` | **FAIL/unavailable** |

**Summary:**
- **Runtime health:** The n8n process is alive and HTTP-responsive. `/healthz` returning ok only demonstrates liveness, not configured workflows, credentials, MCP, or secure posture.
- **Authentication state:** Owner setup has not been completed; database setting `userManagement.isInstanceOwnerSetUp=false`; user table contains one row with null email/name. Unauthenticated REST calls to workflows/credentials/executions are rejected 401, which is a positive access-control response for those endpoints. However, `/rest/settings` is public by design, and an unclaimed instance with setup pending on a wildcard-exposed listener is a security risk until owner setup is completed or access restricted.
- **MCP:** MCP-related modules appear in advertised settings, but actual instance MCP is disabled (`/mcp-server/http` returns "MCP access is disabled"), registry connections are zero, and SPA HTML fallbacks at `/mcp`/`/mcp-server/sse`/`/mcp-server/message` are not MCP protocols. Unrelated running MCP helper processes under Antigravity (for example Google Cloud Run MCP PID 221404) do **not** constitute n8n MCP connectivity.
- **Safe disposable workflow execution:** **NOT_EXECUTED / NOT_EXECUTABLE under current read-only state.** The instance has no owner session, no API key/credential in evidence, zero workflows, and MCP disabled. Creating an owner, enabling MCP, importing a workflow, or executing one would mutate configuration and is outside read-only audit mode. No execution ID or successful workflow outcome exists to report. Prior acceptance-report claims of n8n functional workflow execution were not backed by retained execution rows (`execution_entity=0`).

---

## 6. Database, persistence, credentials, and logs

### 6.1 Database files and integrity

Read-only SQLite queries at `2026-12-29T13:54:18-13:55:21+02:00` (`14-n8n-db-check.py`, `14-n8n-db-check.txt`, `14b-n8n-db-more.py`, `14b-n8n-db-more.txt`, `27-n8n-files.txt`). File located at `C:\Users\foryo\.n8n\database.sqlite`. Connection used read-only inspection (`mode=ro`-style query per evidence script; no writes).

| File | Size (bytes) | Last write (filesystem, local) | Notes |
|---|---:|---|---|
| `C:\Users\foryo\.n8n\config` | 56 | 2026-12-28 21:47:13 | `config_has_encryptionKey_key=True`; value not read/printed/reproduced |
| `database.sqlite` | 2,469,888 | 2026-12-28 21:50:17 | Main SQLite DB |
| `database.sqlite-wal` | 4,202,432 | 2026-12-29 13:37:18 | Write-ahead log present during read; size reflects active WAL |
| `database.sqlite-shm` | 32,768 | 2026-12-29 13:37:15 | Shared-memory sidecar |
| `crash.journal` | 0 | 2026-12-29 13:37:14 | Empty |
| `crash.journal.workflows` | 43 | 2026-12-29 13:35:40 | Contains `{"streak":null,"inFlight":{}}` with a numeric prefix line; no failed workflow details |
| `n8nEventLog.log` | 531 | 2026-12-29 13:37:20 | Current/latest event log |
| `n8nEventLog-1.log` | 531 | 2026-12-29 13:35:40 | Previous join event |
| `n8nEventLog-2.log` | 531 | 2026-12-29 13:34:10 | Earlier join event |
| `n8nEventLog-3.log` | 531 | 2026-12-28 21:50:32 | Initial-day join event |
| `nodes` directory | — | 2026-12-28 21:50:20 | `nodes\package.json` has empty dependencies |
| `storage` directory | — | 2026-12-28 21:50:21 | Present |

**SQLite checks (`14-n8n-db-check.txt`, `14b-n8n-db-more.txt`):**

| Check | Result |
|---|---|
| `PRAGMA integrity_check` | `ok` |
| `PRAGMA journal_mode` | `wal` |
| Tables count | 194 |
| Migrations count | 379 |
| `workflow_entity` count | 0 |
| `credentials_entity` count | 0 |
| `execution_entity` count | 0 |
| `workflow_history` count | 0 |
| `shared_workflow` count | 0 |
| `installed_packages` count | 0 |
| `user` count | 1 |
| `project` count | 1 |
| `project_relation` count | 1 |
| `mcp_registry_server` count | 85 (bundled registry catalog rows; not user workflow connections) |
| `instance_ai_mcp_registry_connections` count | 0 |
| Setting `userManagement.isInstanceOwnerSetUp` | `false` |
| Setting `userManagement.authenticationMethod` | `email` |
| Other settings | `chat.access.enabled=false`; `features.ldap` JSON showed login disabled; `ui.banners.dismissed=["V1"]` |

**User row safe columns:** `users count: 1`; safe columns read `(id, email, firstName, lastName, createdAt, updatedAt, disabled, mfaEnabled, roleSlug)` yielded one row with id `daf9ba63-eb66-44e0-bbee-00a7525e9f28`, null email/first/last name, createdAt `2026-12-28 19:47:33.034`, updatedAt `2026-12-28 19:47:33.034`. Password/hash fields were deliberately not selected or printed. Email/name are null, consistent with incomplete owner setup.

**Timeline anchors from DB/filesystem/logs:**

| Observed timestamp (as recorded) | Event | Evidence | Interpretation |
|---|---|---|---|
| 2026-12-28 19:47:33.034 (raw DB `user.createdAt`) | User row created | `14b-n8n-db-more.txt` | Raw SQLite timestamp; timezone not independently established for this stored string |
| 2026-12-28 21:47:13 (local fs) | `config` last write | `27-n8n-files.txt` | Encryption key config written |
| 2026-12-28 21:50:17 (local fs) | `database.sqlite` last write | `27-n8n-files.txt` | DB initial setup window |
| 2026-12-28T21:50:32.290+02:00 | `n8n.audit.cluster.instance-joined` | `n8nEventLog-3.log` | n8n instance event bus initialized on Dec 28 |
| 2026-12-29T13:34:10.381+02:00 | `n8n.audit.cluster.instance-joined` | `n8nEventLog-2.log` | n8n instance started/joined event |
| 2026-12-29T13:35:40.265+02:00 | `n8n.audit.cluster.instance-joined` | `n8nEventLog-1.log` | n8n instance started/joined event |
| 2026-12-29 13:36:56 / 13:36:57 | Parent PowerShell PID 36984 / n8n node PID 243548 created | `35-persistence-owners-package.txt` | Current n8n main process launch |
| 2026-12-29 13:37:15 | Task runner PID 33340 created; 5678/5679 socket CreationTime | `03-service-process-trees.txt`; `02-key-listen-sockets.txt` | Current worker/socket established |
| 2026-12-29T13:37:20.509+02:00 | `n8n.audit.cluster.instance-joined` | `n8nEventLog.log` | Current instance joined event (payload version `2.50.20`, instanceRole `leader`) |

The four `instance-joined` records are 531-byte event log files containing an `$$EventMessageAudit` and matching `$$EventMessageConfirm` for each join. They show startup/join events but **do not record exit codes, failure reasons, or who terminated earlier instances**. No `instance-left` or failure logs were retained in these files.

### 6.2 Workflows, credentials, and "original" data

- **OBSERVED FACT:** Current database has zero workflows, zero credentials, zero executions, zero workflow history, zero shared workflows, zero installed packages, and zero instance MCP registry connections.
- **Encryption key:** `C:\Users\foryo\.n8n\config` exists (56 bytes) and its parsed metadata contains the `encryptionKey` key. The key value is not included in this report or evidence. Existence of a key file is not proof that any credentials existed or that prior data could be decrypted.
- **Historical interpretation:** Because no backup, prior DB dump, or historical row counts were recovered, it is **UNKNOWN** whether original workflows/credentials ever existed and were removed, or whether this environment never had any beyond migrations/defaults. What is certain is that current n8n has none. Therefore the answer to "Does n8n have its original workflows and credentials?" is **NO for current data**; any claim of preserved original workflows/credentials is unsupported.
- **Migrations:** 379 migration rows exist; DB integrity is `ok`. This does not mean workflows/credentials were migrated from elsewhere; those tables are empty.

### 6.3 Failure reconstruction (previous report claims vs evidence)

The previous report described a sequence of n8n restart failures (exit code 1), missing port, foreground exits, delayed startup, wildcard binding, kills, and later apparent success. Independent reconstruction:

| Previous claim / event | Independent evidence recovered | Classification |
|---|---|---|
| Restart failed with exit code 1; port 5678 not listening | No retained command transcript, exit-code log, or error output found. Event logs show joins at 13:34:10, 13:35:40, 13:37:20; current listener exists. | **SOURCE CLAIM / historical cause UNKNOWN** |
| Foreground start exited with code 1 | No stdout/stderr log recovered; launcher pipelines output to `Select-Object -Last 15`, not to a retained file. | **UNKNOWN** |
| Delayed startup / later appeared running | Four instance-joined events exist across Dec 28 21:50 and Dec 29 13:34, 13:35, 13:37; current process start 13:36:57 -> join 13:37:20. Delays in seconds cannot be established for earlier attempts. | **PARTIAL: multiple joins observed; exact attempt mapping UNKNOWN** |
| Bound to all interfaces / first instance killed / both instances killed | Current socket is wildcard `:: :5678`. No kill/process-history log recovered; cannot verify old PIDs or kill sequence. | **CURRENT WILDCARD VERIFIED; KILL HISTORY UNKNOWN** |
| Localhost restart failed; then CLI `--host 127.0.0.1` attempted | Current launcher command literally includes `--host 127.0.0.1`. Help has no such flag; socket is still wildcard. No failure log from earlier localhost attempt. | **INVALID CLI APPROACH VERIFIED; FAILURE HISTORY UNKNOWN** |
| Final report claimed success / persistent local n8n | Current process responds and has one join log; however parent is Antigravity and socket is wildcard. No persistence mechanism. | **PARTIAL current running; CORRECTION on persistence/local-only** |

**Likely failure categories:** cannot be assigned for historical exit-1 attempts without logs. Current confirmed facts eliminate "localhost-only by CLI `--host`" as a valid successful configuration. Possible earlier causes (port conflict during restarts, invalid CLI flag, environment, shutdown kills) remain **INFERENCE/UNKNOWN**, not observed root causes. No startup logs were hidden or omitted: none were found to exist beyond the four event logs and crash journals described above.

### 6.4 Database backup/security posture

- Database uses WAL mode and was actively being read/written by the running n8n process; no checkpoint/repair/vacuum was performed. No database or encryption key was copied, modified, deleted, or exposed.
- Unauthenticated REST calls to workflows/credentials/executions returned 401. However, network exposure and unclaimed setup remain risks.
- No credentials or encryption key values appear in any capture from this audit. The n8n config file was only inspected for key presence and byte length.

---

## 7. Risks and proposed remediation (NOT EXECUTED)

No changes were applied. The following are proposed actions requiring explicit owner authorization; they are not part of the read-only baseline.

1. **Immediate containment before broader repair (high priority, not executed):**
   - Restrict n8n to loopback using supported configuration: launch with `N8N_LISTEN_ADDRESS=127.0.0.1` (and `N8N_PORT=5678` as needed), remove unsupported `--host 127.0.0.1` from the launcher, restart through an owner-approved change window, then verify `Get-NetTCPConnection -State Listen -LocalPort 5678` shows only `127.0.0.1`, not `::`/`0.0.0.0`.
   - Replace/disable the two overbroad Public inbound Allow rules for `node.exe` with rules limited to required program/port/private-or-loopback scope, or remove them if no inbound Node traffic is needed. Preserve before/after exports. Do not rely on firewall alone while socket is wildcard.
   - Complete n8n owner setup immediately after containment (or keep the port inaccessible until then) to eliminate unclaimed-instance risk. Do not expose setup over LAN.
2. **Persistence decision:** If n8n must survive Antigravity closure and reboot, install it as a proper Windows service (or scheduled task at startup with explicit recovery policy) under an approved service account, with loopback bind, data directory, log redirection, and health checks. Verify by controlled restart lifecycle test only after owner approval. Do not claim persistence until verified.
3. **Retained logs:** Configure durable stdout/stderr logging for n8n startup and service manager events; current launcher pipes to `Select-Object -Last 15` and leaves no failure transcript.
4. **Workflow/MCP enablement:** Because zero workflows/credentials exist and MCP is disabled, treat n8n as unconfigured. Before enabling MCP or importing workflows, decide whether original business workflows ever existed and whether any backup is recoverable; do not invent/claim originals. Enable MCP only with authentication/access controls and run a disposable test workflow under an approved non-production scope, capturing execution ID and outcome.
5. **Secret handling:** Do not rotate the encryption key casually while the DB is empty unless owner explicitly decides; if any credentials are later added, store them only through n8n and never reproduce the key in reports. Preserve existing `C:\Users\foryo\.n8n\config` before any backup/restore.
6. **External verification:** After containment, perform a controlled second-device LAN reachability test if authorized; until then retain `LAN_REACHABILITY: NOT_VERIFIED`.

---

## 8. Evidence index

| Evidence file (under `audit/evidence/independent-forensic-audit/`) | Content |
|---|---|
| `02-key-listen-sockets.txt`, `02-listen-sockets.txt`, `06-firewall.txt`, `06-firewall-detail.txt`, `25-network-firewall.txt` | Sockets `:: :5678` / `127.0.0.1:5679`; network profiles/interfaces; firewall profiles and Node.exe Public Allow-Any rules |
| `03-service-process-trees.txt`, `35-persistence-owners-package.txt`, `15-persistence.txt`, `08-parent-36984-cmdline.txt` | Process chain/PIDs/creation times/owners; historical PID absence; persistence scan; launcher command |
| `06-connectivity.txt` | Local TCP reachability results for 5678/55005 |
| `14-n8n-db-check.py`, `14-n8n-db-check.txt`, `14b-n8n-db-more.py`, `14b-n8n-db-more.txt` | Read-only DB integrity/counts/settings/user metadata/MCP table counts |
| `27-n8n-files.txt` | n8n data files, sizes, timestamps, crash journals |
| `33-n8n-http-probes.txt`, `n8n-rest-settings.json`, `mcp-post.resp`, `mcp-post.headers`, `n8n_mcp*.resp*`, `mcp-init-body.json` | HTTP/REST/MCP probe outputs and settings |
| `36-n8n-metadata.txt` | Version/license/package metadata; redacted config key presence; event log entries; crash journal contents; installed nodes metadata |
| `39-n8n-listen-address-source.txt`, `48-n8n-listen-address-code.txt` | Installed `@n8n/config` and `abstract-server.js` listen-address source evidence |
| `43-n8n-cli-config-help.txt`, `44-n8n-start-help-full.txt` | `n8n start --help` output (no `--host`), global config env decorators, exact 5678 socket |
| `09-api-results.txt` (Command Center) | Contrasting Command Center bind `127.0.0.1:55005` (not n8n) |

**Final status:** **n8n running now as PID 243548 (task runner 33340), version 2.50.20; wildcard listener `:: :5678`, locally reachable on tested LAN/interface IPs; LAN reachability from another device `NOT_VERIFIED`; firewall not protecting (overbroad Node.exe Public Allow rules); zero workflows/credentials/executions; owner setup incomplete; MCP disabled; Antigravity-dependent with no persistence mechanism.**
