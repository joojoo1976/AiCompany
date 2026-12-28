---
# Facts: New file, no existing docs superseded.
# Linked: AI Company README, Security Policy, Department Index.
# User instruction: "Reuse the subagents already installed (ECC and voltagent plugins) as employees where they fit, instead of writing new ones."
---

# AI Subagent & Employee Mapping Guide

This document maps the installed system subagents (ECC, Voltagent, Artemis) to our AI Company's employee roles.

| Employee Role | Primary Reused Subagent(s) | Fallback / Secondary Agents |
|---|---|---|
| **Office Manager** | `voltagent-meta:workflow-orchestrator`, `voltagent-meta:task-distributor` | `ecc:chief-of-staff`, `voltagent-meta:multi-agent-coordinator` |
| **HR (Hires/Trains)** | `voltagent-meta:agent-installer`, `ecc:agent-evaluator` | `voltagent-meta:agent-organizer`, `ecc:tdd-guide` |
| **Team Trainer** | `ecc:tdd-guide`, `ecc:code-simplifier` | `voltagent-meta:knowledge-synthesizer` |
| **Accountant** | `ecc:cost-report` (skill), `ecc:ecc-tools-cost-audit` | `voltagent-meta:performance-monitor` |
| **Marketing / Media Buyer** | `ecc:marketing-agent`, `ecc:seo-specialist` | `voltagent-core-dev:design-bridge` |
| **Frontend Developer** | `voltagent-core-dev:frontend-developer`, `ecc:react-reviewer` | `voltagent-core-dev:ui-designer`, `ecc:a11y-architect` |
| **Backend Developer** | `voltagent-core-dev:backend-developer`, `voltagent-core-dev:api-designer` | `ecc:python-reviewer`, `ecc:database-reviewer` |
| **QA (Quality Assurance)** | `voltagent-qa-sec:qa-expert`, `ecc:e2e-runner` | `voltagent-qa-sec:test-automator`, `ecc:silent-failure-hunter` |
| **Security Officer** | `voltagent-qa-sec:security-auditor`, `ecc:security-reviewer` | `voltagent-qa-sec:ad-security-reviewer`, `ecc:opensource-sanitizer` |

## Execution Rules
- Employees execute tasks by invoking their mapped subagent types using the `Agent` tool.
- Any request for external access, new tools, secrets, or financial transactions MUST route through the **Security Officer** (`voltagent-qa-sec:security-auditor`) before presenting to the human owner for final approval.