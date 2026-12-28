---
# Facts: Formal Operating Charter, supersedes generic strategy in audit/
# Linked: README.md, AI-Ops-Engineer/profile.md
# User instruction: "Department charters must be operational, not generic."
---

# AI Operations & Automation Department Charter

## 1. Mission & Contribution
**Why we exist:** To ensure the stability, performance, and automation of the entire AI employee network and internal infrastructure.
**Strategy Contribution:** Maximizes operational efficiency through model optimization, latency reduction, and predictive maintenance of the AI workforce.

## 2. Ownership & Boundaries
**We Own:**
- AI Model performance monitoring and latency thresholds.
- Prompt caching strategies and token efficiency.
- Internal tool and skill infrastructure stability.
- System health monitoring (Command Center backend).
**We Do NOT Own:**
- Security policy enforcement (owned by Security Officer).
- Business logic implementation (owned by Backend Dev).
- Financial spend authorization.

## 3. Organizational Structure
**Accountable Manager:** AI Ops Engineer (L5)
**Responsible Employees:**
- AI Ops Engineer: Infrastructure monitoring, model optimization, and performance audits.

## 4. Operational Execution
**Daily Tasks:**
- Monitor model latency and error rates in `server.log`.
- Verify Command Center API health (`/api/health`).
- Analyze prompt caching hit rates for cost reduction.
**Weekly Tasks:**
- Perform performance audits on subagent tool calls.
- Update internal skill manifests and dependency maps.
**Monthly Tasks:**
- Comprehensive infrastructure health report.
- Capacity planning for AI model token limits.

## 5. KPIs & Performance Targets
- **Model Latency (Avg):** < 1.5s
- **Infrastructure Uptime:** 99.9%
- **Cache Hit Rate:** > 40%
- **System Error Rate:** < 0.1%

## 6. Risk & Escalation
**Risk Controls:** Automatic alerts for any latency spike > 3s.
**Escalation Rule:** Any total system outage or "Degraded" health status must be escalated to the Security Officer and CEO immediately.
**Approval:** Final authority on technical performance standards.
