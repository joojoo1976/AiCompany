---
# Facts: New file, no existing docs superseded.
# Linked: AI Company README, Security Officer Profile, Office Dashboard.
# User instruction: "The Security Officer must review and approve any request for access, secrets, or connectors BEFORE it is granted. Default is read-only access. Never read, copy, or use my .env / .env.local files or any payment/database keys (Stripe, Paymob, Supabase, etc.). No employee gets production access."
---

# Security & Access Governance Policy

## Core Directives

### 1. Default Read-Only Access
- All AI employees and subagents operate under **strict read-only permissions** by default.
- No write, delete, deployment, or execution permissions are granted without formal review.

### 2. Forbidden Secret & Credential Access
- **STRICT PROHIBITION**: AI employees are explicitly forbidden from reading, copying, logging, or utilizing:
  - `.env` and `.env.local` files
  - Stripe, Paymob, PayPal, or payment provider keys
  - Supabase, PostgreSQL, MongoDB, or production database credentials
  - Production server SSH keys or cloud access tokens
- **Zero Production Access**: No AI employee is permitted production access under any circumstances.

### 3. Access & Connector Approval Workflow
Whenever an employee requires access to a new resource, API connector, tool, or folder:
1. **Employee submits request** to the Security Officer.
2. **Security Officer audits request**:
   - Evaluates least-privilege necessity.
   - Scans for potential credential leaks or policy violations.
3. **If approved by Security Officer**, request is queued on the **Office Dashboard** for human owner approval.
4. **Human owner grants final explicit consent**.

### 4. Human Approval Triggers
The human business owner must explicitly approve:
- Installing any new npm package, skill, or binary tool.
- Spending money or placing ads.
- Sending external communications (emails, messages, social posts).
- Modifying repository file permissions or infrastructure configs.

## Audit Log & Verification
- Security audits are logged in `AI-Company/config/security-audit.json`.
- Security Officer runs periodic scans using `ecc:security-reviewer` and `ecc:opensource-sanitizer`.