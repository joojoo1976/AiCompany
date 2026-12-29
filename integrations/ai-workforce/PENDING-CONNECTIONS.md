# Pending Connections — AI Workforce Integration

## Purpose

Record account connections that require owner action (OAuth, QR scan, login, secret provisioning). These are isolated pending items that do not block other systems.

## Pending Connections

| # | System | Connection Required | Status | Blocker | Owner Action |
|---|--------|-------------------|--------|---------|-------------|
| 1 | OpenClaw | WhatsApp Gateway QR pairing | PENDING | QR scan via mobile WhatsApp | Owner completes QR pairing after PowerShell installer |
| 2 | Agent-Reach | Optional channel logins (Reddit, Twitter, FB, IG, LinkedIn, etc.) | OPTIONAL | Platform credentials | Owner provides credentials if needed |
| 3 | Anthropic Skills | `/plugin marketplace add anthropics/skills` | PENDING | Claude Code `/plugin` chat command | Owner runs `/plugin` commands in Claude Code session |
| 4 | MemPalace | Palace initialization | IN PROGRESS | Embedding model download | Wait for `mempalace init` to complete |

## Notes

- Default Agent-Reach channels (github, youtube, v2ex, web) work without login
- All systems marked PENDING are isolated and do not block independent work
- No passwords or cookies requested/exposed