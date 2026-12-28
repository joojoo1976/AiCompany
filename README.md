# MrXSteroid AI Company

## Overview
An internal AI company with specialized departments and 25 AI employees to support business operations. Phase-3 Upgrade Complete.

## Company Structure

### Departments & Employees
- **Executive**
  - Office Manager (voltagent-meta:workflow-orchestrator)
  - HR (voltagent-meta:agent-installer)
  - Accountant (ecc:cost-report)
  - Team Trainer (ecc:tdd-guide)
- **Technology**
  - Frontend Developer (voltagent-core-dev:frontend-developer)
  - Backend Developer (voltagent-core-dev:backend-developer)
  - QA (voltagent-qa-sec:qa-expert)
  - Security Officer (voltagent-qa-sec:security-auditor)
- **Marketing & Ad Agency**
  - Marketing Media Buyer (ecc:marketing-agent / ecc:seo-specialist)
  - Agency Creative Director (ecc:marketing-agent / voltagent-core-dev:ui-designer)
  - Consumer Insights Researcher (ecc:customer-research / ecc:market-research)
  - Performance Strategist (ecc:cost-report / ecc:marketing-agent)
  - Direct Response Copywriter (ecc:copywriting / ecc:i18n-sync)
  - Visual Motion Director (ecc:motion-patterns / voltagent-core-dev:ui-designer)
  - CRO Experiment Scientist (ecc:cro / ecc:e2e-runner)
  - PR & Creator Relations Lead (ecc:public-relations / ecc:marketing-agent)
  - Ad Ops & QA Specialist (voltagent-qa-sec:qa-expert / ecc:security-reviewer)
- **Compliance**
  - Compliance Policy Officer (voltagent-qa-sec:compliance-auditor)
- **Finance**
  - Billing & Collections Specialist (voltagent-core-dev:webhook-engineer)
- **Science**
  - Scientific Editor (voltagent-qa-sec:ai-writing-auditor)
- **Publishing**
  - Localization & ISBN Coordinator (ecc:i18n-sync)
- **Operations**
  - AI Ops Engineer (voltagent-meta:performance-monitor)
- **Customer Success**
  - Customer Success Specialist (ecc:chief-of-staff)
- **Partnerships**
  - Partnerships Coordinator (ecc:marketing-agent)

## Marketing Science & Ad Agency (Phase-3)
The Marketing department has been upgraded to a **Marketing Science** lead, and a dedicated **Ad Agency** department has been created with 8 specialized AI employees.

### Marketing Science Workflows
- **Behavioral Economics**: Loss aversion, social proof, cognitive load reduction, transparent framing.
- **Demand Science**: Intent clustering, SERP/GEO/AI-answer visibility, entity SEO, owned-audience compounding.
- **Experimentation**: Bayesian/lift testing, incrementality, cohort retention, LTV/CAC modeling (simulation mode).
- **Lifecycle Science**: Message-market fit, friction audits, checkout clarity, bilingual AR/EN nurture.

### Ad Agency Capabilities
- **Creative**: Narrative systems, visual semiotics, compliant harm-reduction framing.
- **Insights**: Jobs-to-be-Done, search/community demand mining, objection mapping.
- **Strategy**: MMM/incrementality planning, platform-policy risk scoring, zero-spend simulation.
- **Copy**: Evidence-led copy, landing-page architecture, disclaimer-safe CTAs, AR/EN/FR localization.
- **Production**: Storyboard/motion specs, static/video ad variants, asset-licensing & synthetic-media disclosure.
- **CRO**: Hypothesis matrices, multivariate test plans, telemetry specs.
- **PR**: Compliant educator/lab/podcast briefs, creator vetting.
- **QA**: Pre-flight checklist for ad-library rules, claims, UTMs, landing-page parity.

### Mandatory Approval Gates
1. **Compliance Officer Veto**: 2nd-line Compliance Officer must review and approve ALL ad copy, landing pages, and campaign drafts BEFORE they go live.
2. **Owner Approval**: External messages, tool installations, and any real budget spend require explicit human owner approval.
3. **Zero Autonomous Ad Spend**: All ad spend is strictly simulated/planned. No actual budget can be spent without human authorization.

## Access Policy
- **Security Officer** reviews and approves ALL access requests, secrets, and connectors.
- **Read-Only Default**: All agents operate in a read-only environment unless explicitly granted permission.
- **Zero-Secret Leak**: Agents have no access to `.env`, `.env.local`, Stripe, Paymob, or production DB keys.
- **Owner Approval**: Financial spend, tool installation, and external messaging require human-in-the-loop approval.

## Office Dashboard
The interactive dashboard provides a live view of the workforce, pending approvals, and security policies.

### How to Open
```powershell
# Open the dashboard
start .\AI-Company\public\index.html
```

### ⚠️ Important Note on `file://` Protocol
Opening `index.html` directly via the `file://` protocol may block `fetch()` requests in some browsers. For full functionality, serve the directory using a local server:
```bash
# Option A: Node.js
npx serve .
# Option B: Python
python -m http.server 8000
```

## Audit Log
All security reviews and significant events are logged in `audit/events.jsonl`.
