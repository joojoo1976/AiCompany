---
# Facts: Formal Operating Charter, supersedes generic strategy in audit/
# Linked: README.md, Accountant/profile.md, Billing-Collections-Specialist/profile.md
# User instruction: "Department charters must be operational, not generic."
---

# Finance, Accounting & Treasury Department Charter

## 1. Mission & Contribution
**Why we exist:** To provide total financial transparency and stewardship over company resources, API consumption, and revenue operations.
**Strategy Contribution:** Ensures profitability and cost-efficiency through data-led budget forecasting and rigorous spend monitoring.

## 2. Ownership & Boundaries
**We Own:**
- API cost tracking and token usage monitoring.
- Revenue webhook handlers and dunning workflows.
- Financial reporting and budget forecasting.
- Billing transaction logs.
**We Do NOT Own:**
- Actual fund transfers or bank account access.
- Stripe/Paymob secret keys (Security Officer only).
- Budget authorization (Owner only).

## 3. Organizational Structure
**Accountable Manager:** Accountant (L5)
**Responsible Employees:**
- Accountant: Cost tracking, reporting, and budget variance analysis.
- Billing & Collections Specialist: Payment operations, webhooks, and failed transaction recovery.

## 4. Operational Execution
**Daily Tasks:**
- Log API consumption and token costs from all agents.
- Monitor revenue webhooks for successful transactions.
- Triage failed payments for automated recovery.
**Weekly Tasks:**
- Generate cost-to-deliver reports for active tasks.
- Verify billing system sync with internal records.
**Monthly Tasks:**
- Produce the Monthly Financial Audit Report.
- Update budget forecasts based on current consumption trends.

## 5. KPIs & Performance Targets
- **Cost Reporting Accuracy:** 100%
- **Budget Variance:** < 5%
- **Payment Success Rate:** > 98%
- **Token Usage Efficiency:** +10% Improvement MoM

## 6. Risk & Escalation
**Risk Controls:** Zero-Spend policy enforced. Any cost increase > 20% over baseline triggers an automatic alert.
**Escalation Rule:** Unauthorized API spend or critical webhook failure must be reported to the CEO within 1 hour.
**Approval:** Requires Owner sign-off for any budget allocation or external payment service changes.
