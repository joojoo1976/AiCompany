# AI Company Operating Handbook (English)

The company operates a local, zero-spend AI workforce coordinated by the AI Company Command Center.
The Command Center runs on 127.0.0.1:55005 and exposes tasks, employees, departments, approvals,
Knowledge Bank records, metrics, audit verification and dispatcher status.
The Task Dispatcher watches the inbox and moves validated new DRAFT tasks to ANALYZING.
The audit chain is a versioned SHA-256 hash chain anchored to an immutable legacy log.
n8n automation runs locally on 127.0.0.1:5678 and executes company workflows.

## Decision D-001: memory persistence
MemPalace stores durable company memory in a local SQLite-exact palace so that decisions survive
fresh sessions. All data stays local.

## Departments
Executive, Technology, Finance, Legal-Compliance, AI-Operations, Content-Editorial,
Global-Partnerships, Marketing, People-Talent, Production, Publishing, Sales-Customer-Success.
