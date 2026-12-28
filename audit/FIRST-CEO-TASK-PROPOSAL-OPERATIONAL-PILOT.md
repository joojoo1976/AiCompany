---
# Facts: Formal Task Proposal, supersedes generic pilot summary in FIRST-30-DAYS-OPERATIONAL-PLAN.md
# Linked: audit/CEO-DECISION-REGISTER.md (Decision C8), employees/task-dispatcher/tasks.md (SOP)
# User instruction: "Prepare the First CEO Task proposal (Operational Pilot)?"
---

# First CEO Task Proposal — Operational Pilot

**Status:** PROPOSED (Read-Only)
**Approval Required:** CEO Authorization
**Target Decision ID:** C8 (CEO-DECISION-REGISTER.md)
**Execution Mode:** Simulation / Draft-Only (No external publishing, no production access)

---

## 1. Task Objective

Execute one bounded, end-to-end pilot task routed through the Task Dispatcher to verify the complete company operating model:
1. CEO Task Submission.
2. Department Selection.
3. Manager Accountability.
4. Employee Assignment.
5. Subtask Decomposition.
6. Cross-Department Coordination.
7. Review and Compliance Gates.
8. Final Deliverable Submission.
9. CEO Acceptance.

---

## 2. Task Definition

**Task ID:** `PILOT-001`
**Task Title:** Arabic Educational Content Pilot — Single-Flow Verification
**Task Description:**
Draft one short Arabic educational post for MrXSteroid sports health literacy, simulating a full operational cycle from CEO request to final approved deliverable.
**Priority:** MEDIUM
**Requires Approval:** Yes (Owner)
**Submitted By:** CEO

---

## 3. Execution Path & Department Routing

### Step 1: CEO Task Submission (Department: Executive)
**Actor:** CEO / Office Manager
**Action:** Submit task `PILOT-001` into `inbox/` via the Command Center UI or direct file creation.
**Entry Requirement:** Task file created in `employees/task-dispatcher/inbox/` with `status: DRAFT` and `requires_approval: true`.

### Step 2: Department Selection & Manager Accountability (Department: Executive)
**Actor:** Task Dispatcher (Executive Dept, L2)
**Action:** Scan all 27 `profile.md` files. Select the Executive department as the primary owner for intake/triage.
**Accountable Manager:** Office Manager (L1) for intake coordination; Chief of Staff (L1) for triage execution.

### Step 3: Subtask Decomposition & Employee Assignment
**Actor:** Task Dispatcher
**Action:** Break `PILOT-001` into discrete subtasks and assign based on "What CAN Do" and subagent metadata.

| Subtask | Order | Employee | Department | Reasoning |
|:---|:---|:---|:---|:---|
| Draft Arabic post | 1 | Direct Response Copywriter | Ad Agency | Evidence-led copywriting, AR/EN/FR hooks |
| Fact-check health literacy | 2 | Scientific Editor | Science | Medical accuracy, scientific citation |
| Compliance Safety Gate | 3 | Compliance Policy Officer | Compliance | Mandatory VETO/PASS gate |
| Final Polish | 4 | QA | Technology | Formatting and QA verification |

### Step 4: Cross-Department Coordination (Gate Sequence)

**Gate A: Compliance Officer VETO Gate (Department: Compliance)**
**Trigger:** All copy/ads tasks per `security-policy.md` Section 4.
**Requirement:** Compliance Officer must issue `PASS` or `VETO` before progression to QA.
**Failure Condition:** `VETO` sends task back to Step 3 (Drafting) for revision.

**Gate B: Security Officer Review (Department: Technology)**
**Trigger:** Tool usage or access requests only.
**Status for PILOT-001:** Not required (task uses only read/write local files). Security Officer remains on standby for zero-secret policy verification.

### Step 5: Final Deliverable & CEO Acceptance
**Actor:** QA → CEO
**Action:** QA passes final formatted draft to CEO. CEO reviews and marks `APPROVED` or `REJECTED`.
**Output Location:** `employees/task-dispatcher/outbox/PILOT-001-Final-Approved.md`

---

## 4. Authority & Approval Matrix

| Component | Authority | Limit |
|:---|:---|:---|
| Task Submission | CEO | No limit |
| Routing/Dispatch | Task Dispatcher | Read-only profiling, no production changes |
| Content Draft | Direct Response Copywriter | Cannot publish externally |
| Fact-Check | Scientific Editor | Cannot bypass Compliance |
| Compliance Gate | Compliance Policy Officer | VETO is binding |
| Quality Final | QA | Cannot push to production |
| Final Acceptance | CEO | Explicit owner approval required |

---

## 5. Definition of Done (DoD)

`PILOT-001` is complete when:
1. ✅ Task file exists in `inbox/` with status `DRAFT`.
2. ✅ Routing Ticket exists in `outbox/` with assigned employees.
3. ✅ Compliance Officer recorded `PASS` or `VETO` in audit log.
4. ✅ QA completed final polish and recorded result.
5. ✅ Final deliverable stored in `outbox/PILOT-001-Final-Approved.md`.
6. ✅ CEO marked status `APPROVED` or `REJECTED` via PATCH endpoint.

---

## 6. Read-Only & Zero-Secret Compliance

This pilot operates entirely in **Draft-Only Mode**:
- **No external publishing** (per CEO Amendment #10).
- **No production secrets accessed** (`.env`, Stripe, Paymob, Supabase).
- **No external communications sent** (emails, social posts).
- **No tool installations** (per security-policy.md Section 4).
- **No budget spent** (Zero-Spend Enforcement per SOP-002).

---

## 7. Success Metrics & Verification

| Metric | Target | Verification Method |
|:---|:---|:---|
| Routing Accuracy | 100% | All 4 correct departments assigned |
| Compliance Gate Triggered | Yes | Compliance Officer logged in `events.jsonl` |
| VETO/PASS recorded | Yes | Status field in routing ticket updated |
| End-to-End Latency | < 1 hour | `created_at` vs `updated_at` in task metadata |
| Audit Trail Complete | Yes | `events.jsonl` contains `task_created` and `task_status_updated` |

---

## 8. Risks & Mitigation

| Risk | Impact | Mitigation |
|:---|:---|:---|
| Task not routed to Compliance | High | Gate Check in SOP (Step 4) enforced manually |
| Secret leak during drafting | Low | Zero-Secret policy verified by Security Officer before activation |
| Dashboard sync failure | Medium | `public/index.html` manually cross-checked against `employees/` |

---

## 9. CEO Decision Required

**Decision:** Approve or Reject `PILOT-001`.

- [ ] **APPROVE** — Activate `PILOT-001` and route through Task Dispatcher.
- [ ] **REJECT** — Task not activated; document reason in `audit/CEO-DECISION-REGISTER.md`.

**Owner Approval Line:**
```
Decision: [ ]
Date: 2026-12-27
Signature: ___________________
```

---
**توقف条件:** This is a proposal document only. No file modifications or task activations occur without explicit CEO approval recorded above.
