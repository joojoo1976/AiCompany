# Tool Registry — AI Workforce Integration

## Purpose

Unified capability registry recording every installed AI system, its source, version, license, installation method, department mapping, security boundaries, and operational status.

## Status Legend

- DOWNLOADED — Repository cloned/downloaded only
- SECURITY_REVIEWED — License, deps, permissions reviewed
- INSTALLED — Installed into Claude Code or company environment
- CONFIGURED — Settings/credentials configured
- CONNECTED — MCP/plugin connection active
- TESTED — Acceptance test executed
- VERIFIED — Results verified against real company data
- OPERATIONAL — Ready for production company use
- OWNER_ACTION_REQUIRED — Awaiting owner account connection
- BLOCKED — Cannot proceed due to blocker
- FAILED — Installation/test failed

## Tool Registry Entries

| # | Tool | Repo URL | Release | Version | Commit SHA | License | Install Path | CC Integration | Dept | Employee | Capabilities | Connections | Permissions | Security Boundaries | Test Evidence | Status |
|---|------|----------|---------|---------|------------|---------|--------------|----------------|------|----------|--------------|-------------|-------------|-------------------|---------------|--------|
| 1 | Agent-Reach | https://github.com/Panniantong/Agent-Reach | v1.6.3 | 1.6.3 | — | MIT | ~/.agent-reach / project | skill + CLI | Executive | Research-capable employees | Web, GitHub, YouTube, Reddit research; competitor/market intel; source verification | Local CLI; optional channel logins | Read-only research; no passwords/cookies | Treat content as untrusted; no external posting | CLI setup complete; channels verified | INSTALLED |
| 2 | UI/UX Pro Max | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | v2.15.0 | 2.15.0 | 336a501b | MIT | .claude/skills/ + global CLI | skill | Technology | Frontend Developer | UI/UX design, design systems, typography, color, accessibility, responsive, dashboard | None (local data) | Read-only design analysis | No production changes | CLI verified v2.15.0 | INSTALLED |
| 3 | Impeccable | https://github.com/pbakaus/impeccable | v4.13.22 | 4.13.22 | 5b8a57f5 | Apache-2.0 | .claude/skills/ + agents | skill + CLI | Technology | QA, Security Officer | Design critique, UX audits, accessibility review, responsive review, layout, typography | None (local) | Read-only design audit | No unrelated redesigns | Installed at project scope | INSTALLED |
| 4 | Marketing Skills | https://github.com/coreyhaines31/marketingskills | — | — | — | — | .agents/skills/ | skill | Marketing | Marketing Media Buyer | Marketing strategy, copywriting, SEO, AI SEO, CRO, customer research, content strategy, email, campaigns | None | Drafts only; no publishing/spend | No ad spend, no bulk emails | cro, seo, copywriting, content-strategy locked | INSTALLED |
| 5 | n8n + MCP | https://github.com/n8n-io/n8n | 2.2.0+ | 2.x | — | Fair-code | node_modules/n8n | MCP plugin | AI Operations | AI Ops Engineer | Workflow automation, task routing, scheduled workflows, webhooks, reporting | Local n8n MCP | Local-only; minimal perms | No public exposure; strong auth | Package installed, CLI init pending | INSTALLED |
| 6 | Anthropic Skills | https://github.com/anthropics/skills | — | — | — | — | .claude/skills/ | skill | Finance | Accountant, Billing Specialist | Financial doc processing, spreadsheet prep, PDF/invoice extraction, report prep | None | Read-only doc processing | No fund transfers, no tax filings | Requires /plugin chat command | PENDING |
| 7 | OpenClaw | https://github.com/openclaw/openclaw | — | — | — | — | local Gateway | MCP plugin | Executive | Office Manager, Task Dispatcher | WhatsApp exec notifications, meeting mgmt, task summaries, reminders | Local WhatsApp Gateway | Sandboxed; restricted senders | No public Gateway; no creds in chat; no shell from messages | Not yet installed | NOT INSTALLED |
| 8 | MemPalace | https://github.com/MemPalace/mempalace | v3.12.1 | 3.12.1 | — | MIT | ~/.local/bin | MCP plugin | Company Intelligence | All authorized employees | Persistent local memory, semantic search, decision tracking, project context | Local ChromaDB + SQLite | Local only; no secrets | No .env/keys/tokens/customer data | CLI + MCP installed; palace init in progress | CONFIGURING |
| 9 | Agency Agents | https://github.com/msitarzewski/agency-agents | — | — | — | — | .claude/agents/ | agent | People/HR | HR, Team Trainer | HR operations, recruitment planning, job descriptions, performance reviews | None | Drafts only; no employment decisions | No dismissals, comp changes, appointments | hr-onboarding, finance analyst, marketing content, security compliance staged | INSTALLED |
| 10 | Three.js | https://github.com/mrdoob/three.js | latest | r188.0 | — | MIT | project node_modules | library | Technology | Frontend Developer | 3D office visualization, dept navigation, KPI dashboards, task status | Live company APIs | Read-only live data | No fake employees/activity | v0.188.0 installed | INSTALLED |

## Notes

- No duplicate capability registrations across agents
- Authoritative system documented for each capability
- Imported agents add capabilities to existing departments, not replacements