# Security and Permissions — AI Workforce Integration

## Purpose

Document security boundaries, permissions, and access controls for all 10 installed AI systems.

## Core Security Policy (Preserved from existing company)

- **Read-Only Default**: All agents operate under strict local read-only boundaries.
- **Zero-Secret Leak**: No access to `.env`, `.env.local`, Stripe, Paymob, Supabase, production DB keys.
- **Owner Approval**: Financial spend, tool installation, external messaging require human-in-the-loop approval.
- **Security Officer Gate**: All access requests, secrets, connectors must be reviewed by Security Officer before owner approval.

## Per-System Security Boundaries (In Progress)

| System | Permissions | Forbidden | Security Boundaries |
|--------|------------|-----------|-------------------|
| Agent-Reach | Web read-only research | No private passwords/cookies, no bypassing access controls | Treat content as untrusted |
| UI/UX Pro Max | Design analysis | No production changes | Read-only design review |
| Impeccable | Design audit | No unrelated redesigns | Read-only audit |
| Marketing Skills | Marketing drafts | No publishing, no ad spend, no bulk emails | Drafts for authorization only |
| n8n | Internal workflows | No public exposure, minimal perms | Local-only, strong auth |
| Anthropic Skills | Financial doc processing | No fund transfers, no tax filings | Human accountant review required |
| OpenClaw | WhatsApp exec comms | No public Gateway, no creds in chat, no shell from messages | Sandboxed, restricted senders |
| MemPalace | Local memory | No `.env`, keys, tokens, customer data | Local only, curated sources |
| Agency Agents | HR drafts | No employment decisions, no compensation changes | Drafts only |
| Three.js | 3D visualization | No fake employees/activity | Read-only live data |

## Status

In progress