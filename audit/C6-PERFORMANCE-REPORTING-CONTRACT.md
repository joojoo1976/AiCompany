---
# Facts: C6 Performance Reporting contract spec, supersedes ad-hoc KPI tracking
# Linked: audit/CEO-DECISION-REGISTER.md, employees/task-dispatcher/tasks.md
# User instruction: "yes i like" (Phase C Execution Directive - C6 Performance Reporting contract)
---

# C6 Performance Reporting Contract & KPI Schema

**Status:** PENDING OWNER APPROVAL (C6)  
**Applies To:** All 12 Independent Departments  
**Mode:** Read-Only / Zero-Spend / Local Audit  

---

## 1. Objective
Establish a standardized, automated performance tracking contract across all departments in MrXSteroid AI Company to measure throughput, compliance adherence, and delivery velocity without exposing production secrets or external API dependencies.

## 2. KPI Metrics Schema

### A. Task Velocity & Throughput (Task Dispatcher)
- **Metric:** `tasks_processed_total` (Count of tasks per status: DRAFT, ANALYZING, PENDING_APPROVAL, APPROVED, ASSIGNED, IN_PROGRESS, REVIEW, COMPLETED).
- **Metric:** `cycle_time_avg_hours` (Average time from task creation to final outbox approval).

### B. Compliance & Safety Adherence (Legal & Compliance)
- **Metric:** `compliance_veto_rate` (Ratio of PASS vs REJECT/VETO decisions by Compliance Policy Officer).
- **Metric:** `mandatory_disclaimer_compliance_pct` (100% adherence required for content pieces).

### C. Technical & System Health (Technology & AI Operations)
- **Metric:** `api_endpoint_uptime_pct` (Uptime of local server.js on port 55005).
- **Metric:** `audit_log_completeness` (Verification that every state transition generates an event entry in `audit/events.jsonl`).

## 3. Reporting Cadence & Storage
- **Frequency:** Weekly automated local aggregation (triggered via scheduled audit scripts).
- **Storage Location:** `audit/performance-reports/WEEKLY-[YYYY-MM-DD].md`
- **Governance:** Zero external telemetry. All metrics remain local within `E:\MyCompany\AI-Company\audit\`.
