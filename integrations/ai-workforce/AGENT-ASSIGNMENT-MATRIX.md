# Agent Assignment Matrix — AI Workforce Integration

## Purpose

Map specialist agents imported from GitHub to existing employees as additional capabilities — NOT replacements.

## Rule: No Replacement

Imported agents and skills add capabilities to existing departments. Existing employees keep their IDs, responsibilities, and reporting lines. No CEO/COO authority assigned to imported agents.

## Assignment Matrix

| System | Specialist Agent | Mapped To Employee(s) | Department | Added Capability | Authority Boundaries |
|--------|-----------------|----------------------|------------|-----------------|-------------------|
| Agent-Reach | Research agent | Research-capable employees | Executive & Strategic Governance | Web/GitHub/Reddit research; competitor/market intel; source verification | Read-only research, no external posting |
| UI/UX Pro Max | UI/UX designer | Frontend Developer | Technology | Design analysis, component design | Read-only design review |
| Impeccable | Design critic | QA, Security Officer | Technology | UX audits, accessibility review | Read-only audit |
| Marketing Skills | Marketing specialist | Marketing Media Buyer | Growth & Organic Marketing | SEO, copywriting, campaign planning | Drafts only, no publishing/spend |
| n8n | Workflow automator | AI Ops Engineer | AI Operations & Automation | Workflow automation, task routing | Internal workflows only |
| Anthropic Skills | Finance assistant | Accountant, Billing Specialist | Finance, Accounting & Treasury | Doc processing, spreadsheet prep | No fund transfers |
| OpenClaw | WhatsApp secretary | Office Manager, Task Dispatcher | Executive & Strategic Governance | WhatsApp notifications, reminders | Sandboxed, no external messaging without auth |
| MemPalace | Memory agent | All authorized employees | All | Persistent memory, semantic search | Local only, no secrets |
| Agency Agents | HR specialist | HR, Team Trainer | People & Talent | Recruitment planning, performance reviews | Drafts only, no employment decisions |
| Three.js | 3D office builder | Frontend Developer | Technology | 3D visualization | Optional, read-only data |

## Status

Installed — Agents staged in `.claude/agents/`; capabilities mapped to existing employees