# Be Hulk AI Company — Operational Status Report (Draft for CEO Approval)

- **Task ID:** TASK-1798720168290
- **Title:** Prepare the Company's Operational Status Report
- **Assigned employee:** COO (Chief Operating Officer) — Executive department, L2
  (profile: `employees/COO/profile.md` — "Draft operational summaries and reports for CEO review")
- **Prepared by:** COO role, executed through the existing Workflow Engine (Unit 3)
- **Date:** 2026-12-31
- **Branch / commit:** `company/operational-readiness` @ `1ae16dc` (+ pilot changes, see §7)
- **Status at delivery:** `PENDING_APPROVAL` — submitted for CEO approval. Approval was **not** bypassed;
  no status was edited by hand. Every transition below went through the Command Center API.

> Execution honesty note: the Workflow Engine records, validates and audits work, but it does not yet
> invoke an autonomous subagent runtime to execute a task. This report was produced by an agent session
> acting in the COO role through the supported APIs (the same way PILOT-001 artifacts were produced).
> That gap is recorded as Capability Gap #1 — it is a real limitation, not hidden by this pilot.

---

## 1. Actual departments and employees (verified via `/api/employees`, `/api/departments`)

**Department files (12):** AI-Operations, Content-Editorial, Executive, Finance, Global-Partnerships,
Legal-Compliance, Marketing, People-Talent, Production, Publishing, Sales-Customer-Success, Technology.

**Employee roster (31 profiles), by the department recorded in each profile:**

| Employee department | Headcount |
|---|---:|
| Ad Agency | 8 |
| Executive | 6 |
| Technology | 6 |
| Finance | 2 |
| Operations, Compliance, Customer Success, Publishing, Marketing, Partnerships, Production, Science, People/HR | 1 each (9) |
| **Total** | **31** |

**Finding (fixed during this pilot):** before this run, `/api/employees` returned 31 records but only
29 parsed with a department. Two profiles (`Data-Analytics-Engineer`, `DevOps-Release-Engineer`) had a
malformed first frontmatter block (comment lines, real fields in a second block), so the API surfaced
them as pseudo-employees named “Facts: …”. Their frontmatter was restructured (content preserved).
After the fix: **31/31 records parse with name + department** (Technology 4 → 6). Verified live via the API.

**Finding (open):** the two taxonomies do not match. Employee profiles use departments such as
“Ad Agency”, “Science”, “People/HR” that are not among the 12 department files, while 9 of the 12
department files have zero employees and zero active workload in `/api/metrics/summary`.
Task creation validates against the 12 files; employees live in a different taxonomy. One taxonomy
must win (see Action Plan P1-1).

## 2. Existing tasks and workflow status (verified via `/api/tasks`, `/api/metrics/summary`, `/api/dispatch/status`)

- Task files listed: **17** (10 inbox, 7 outbox).
- By status: ANALYZING 5, DRAFT 3, ASSIGNED 1 (PILOT-001), COMPLETED 2, **no status 6**.
  The 6 status-less files are historical outbox artifacts
  (`PILOT-001-Compliance-Pass/-Draft/-Final-Approved/-Routing`, `TASK-001-Final-Approved/-Routing`)
  that the metrics reconciliation already flags as orphans.
- Metrics: 13 task-created events, 2 completed, 0 vetoes, 77 audit events (legacy + chain).
- Dispatcher: running; durable state 11 records = 3 dispatched, 5 legacy_skipped, 0 rejected, 3 skipped.
- This pilot task is visible in Command Center Task Center at every stage (created → ANALYZING →
  PENDING_APPROVAL).

## 3. Operational capabilities actually available (each verified this run unless marked)

1. **Command Center service** on `127.0.0.1:55005` — `/api/health` ok, audit chain valid, dispatcher running.
2. **Task lifecycle API** — `POST /api/tasks` (201, strict ID/department/assignee validation, DRAFT-only start),
   `GET /api/tasks[/:id]`, `PATCH /api/tasks/:id` enforcing the transition table
   (DRAFT → ANALYZING → PENDING_APPROVAL → APPROVED → ASSIGNED → IN_PROGRESS → REVIEW → COMPLETED).
   Invalid transitions are rejected (400). A failed audit write rolls the file back.
3. **Automated dispatcher** — validates path/ID/department/assignee/authority, then performs guarded
   DRAFT → ANALYZING for tasks assigned to Task Dispatcher, with durable idempotent state
   (restart + duplicate-event suppression proven in prior runs and re-verified by fixture this run).
   Tasks assigned to a named employee are validated and **skipped for that employee** (by design);
   pickup is the employee’s PATCH to ANALYZING — exactly what happened in this pilot.
4. **Approval gate** — `POST /api/approvals/:id` for `requires_approval` tasks; approval moves the task
   inbox → outbox. This pilot stops at PENDING_APPROVAL for CEO decision (no self-approval).
5. **Hash-chained audit log** — v2 chain + anchored legacy log; `npm run audit:verify` → `AUDIT_CHAIN_VALID=TRUE`;
   verifier CLI exits non-zero on tamper (covered by tests). Every pilot transition is chained (seq 11–14).
6. **Dashboard** — renders employee/department/stats and the Task Center; pilot task visible there.
   (Root-cause fixes for the empty-dashboard defects landed in `1ae16dc`.)
7. **Knowledge API** — `/api/knowledge` serves INDEX.md, roles-registry.md, summary.md
   (summary.md is valid UTF-8 Arabic; earlier console garbling was a terminal encoding artifact, not a file defect).
8. **n8n (local 2.50.20)** — healthy on `127.0.0.1:5678` (`/healthz` 200), existing data preserved:
   13 workflows, 1 owner user record, JS Task Runner registered. `start-company.bat` starts both services.
9. **Test suite** — `npm test`: **15/15 pass** (audit chain, tamper detection, Phase 5/6/7 end-to-end fixture).

## 4. Missing or incomplete capabilities

1. **No autonomous execution runtime (biggest gap).** The dispatcher transitions status; nothing in the
   software invokes the assigned employee’s subagent to do the work. Execution still depends on an
   external agent session acting in-role. Until this is wired, “ASSIGNED/IN_PROGRESS” is a record, not automation.
2. **n8n Python Task Runner is down.** `logs/n8n/stdout.log`: “Failed to start Python task runner in
   internal mode because its virtual environment is missing”; internal mode is deprecated. External-mode
   runner (separate process + `N8N_RUNNERS_AUTH_TOKEN`) is not configured. JS runner works.
3. **n8n owner login unverified.** One owner user exists in the preserved DB, but no human login was
   confirmed this run. Only the CEO can verify credentials — no reset was attempted (data-preservation rule).
4. **Department taxonomy mismatch** (see §1): 12 department files vs. profile departments; metrics
   workload by department file is zero for 9/12 departments, so dashboard workload reporting is misleading.
5. **Dispatcher transient rejection anomaly.** This pilot’s first dispatcher pass recorded
   `task_dispatch_rejected / invalid_assignee:COO (Chief Operating Officer)` (chain seq 12); a subsequent
   pass correctly validated the same assignee (`skipped / assigned_to_specific_employee`), and an isolated
   fixture with the real profiles reproduces the correct path. No data was lost and the task proceeded via API,
   but a valid named assignee should never be rejected — needs a watcher-race investigation/hardening.
6. **Audit attribution is coarse.** PATCH/approval audit events hardcode actor `CEO`; the chain cannot
   distinguish which employee performed a transition.
7. **Orphan outbox artifacts** (6 files, §2) pollute task lists/metrics with status-less records.
8. **OpenClaw not re-verified this run.** The `openclaw` CLI is not on PATH in the server shell, so
   WhatsApp channel status could not be freshly probed here. (Last verified connected/healthy in the prior
   session via `openclaw channels status --probe`; no QR rescan was performed or needed then.)

## 5. Workflow execution history of this pilot (from the audit chain)

| Seq | Event | Transition / detail |
|---|---|---|
| 11 | `task_created` | TASK-1798720168290 created via API (Executive, HIGH, COO, approval required) |
| 12 | `task_dispatch_rejected` | Transient `invalid_assignee` anomaly (see Gap #5) — superseded by correct validation |
| 13 | `task_status_updated` | DRAFT → ANALYZING (COO pickup via API) |
| 14 | `task_status_updated` | ANALYZING → PENDING_APPROVAL (this draft submitted for CEO approval) |

Dispatcher durable record for the task: `skipped` (named-employee pickup path), then lifecycle continued
through the supported PATCH API. No file was hand-edited to change status; the only hand edits were the
two malformed profile frontmatter fixes (§1) and this deliverable file itself.

## 6. Prioritized action plan

**P0 — CEO decisions / unblockers**
- **P0-1 (CEO):** Approve or REVISE this report in Command Center Approvals. On approval the task moves to
  outbox as APPROVED, then ASSIGNED → IN_PROGRESS → REVIEW → COMPLETED closes the pilot formally.
- **P0-2 (CEO):** Log in to n8n at `http://127.0.0.1:5678/` with the existing owner account to verify access
  (no reset; DB/encryption key preserved).

**P1 — correctness of operations**
- **P1-1:** Unify department taxonomy: either rename department files to match profile departments or
  migrate profiles to the 12 files; re-verify `/api/metrics/summary` workload is non-zero where staff exist.
- **P1-2:** Investigate and harden the dispatcher assignee-validation race (Gap #5); add a regression test
  that creates a named-assignee task through the real API and asserts no rejection event.
- **P1-3:** Configure n8n Python Task Runner in **external** mode (dedicated venv + auth token), or formally
  accept JS-only and remove the internal-mode expectation from startup scripts/logs.
- **P1-4:** Wire one real subagent execution path: dispatcher (or a runner service) invokes the assigned
  employee’s subagent for an IN_PROGRESS task and writes the deliverable — converting Gap #1 from manual to automated.

**P2 — hygiene**
- **P2-1:** Archive or frontmatter-tag the 6 orphan outbox artifacts so task lists/metrics show only real tasks.
- **P2-2:** Add per-employee actor attribution to PATCH/approval audit events (assignee or caller identity).
- **P2-3:** Make `openclaw` resolvable from the server shell (PATH) so channel health can be probed in-run;
  re-verify WhatsApp without QR rescan unless genuinely disconnected.

## 7. Changes made during this pilot (branch `company/operational-readiness`)

- `employees/Data-Analytics-Engineer/profile.md`, `employees/DevOps-Release-Engineer/profile.md` —
  frontmatter restructured (fields moved into the first/only block; facts preserved in body). Verified: 31/31 parse.
- `employees/task-dispatcher/inbox/TASK-1798720168290.md` — created via API; status via API only.
- `employees/task-dispatcher/outbox/TASK-1798720168290-Operational-Status-Report-Draft.md` — this deliverable.
- `employees/task-dispatcher/memory/dispatch-state.json`, `audit/events.chain.jsonl` (+ head) — appended by the system during execution.
- Tests after changes: `npm test` **15/15 pass**; `npm run audit:verify` **valid**.

## 8. Next recommended operational assignment

**TASK (after CEO approves this report): “Close the department-taxonomy gap (P1-1)”** — assign to
**AI Ops Engineer (Operations)** with QA verification: pick the single department taxonomy, migrate the
losing side, and prove `/api/metrics/summary` + dashboard workload agree with the roster.
Rationale: every downstream report (including this one) is undermined while workload-by-department reads zero
for 9 of 12 departments. Second in queue: P1-2 dispatcher race regression test (QA, Technology).

---
*End of draft. Awaiting CEO approval at Unit 3 gate. Unit 4 not started.*
