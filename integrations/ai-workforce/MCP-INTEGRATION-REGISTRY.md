# MCP Integration Registry — AI Workforce Integration

## Purpose

Record all MCP server connections. No duplicate MCP toolsets for the same instance. Prefer project-specific scope; user-level only when required.

## MCP Connections (In Progress)

| # | MCP Server | Source | Instance | Status | Scope | Auth Method | Security Boundaries |
|---|-----------|--------|----------|--------|-------|-------------|-------------------|
| 1 | n8n MCP | https://github.com/n8n-io/skills | Local n8n port 5678 | CONFIGURED | project | Local instance auth | Local-only, no public exposure, minimal perms |
| 2 | OpenClaw WhatsApp MCP | https://github.com/openclaw/openclaw | Local Gateway | NOT INSTALLED | user | QR pairing required | Sandboxed, restricted senders, no public Gateway |
| 3 | MemPalace MCP | https://github.com/MemPalace/mempalace | Local ChromaDB | CONFIGURING | user | Local file access | Local memory only, no secrets/credentials |
| 4 | Anthropic Skills MCP | https://github.com/anthropics/skills | Local | PENDING | project | None | Read-only doc processing |

## Notes

- No duplicate registrations for same instance
- Local services only, no public exposure