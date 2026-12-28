# Task Dispatcher Workflow

## Standard Operating Procedure (SOP)

1. **Scan**: Upon receiving a task in `inbox/`, scan `E:\MyCompany\AI-Company\employees\**\profile.md`.
2. **Decompose**: Break the task into discrete steps (e.g., Draft -> Compliance -> QA).
3. **Assign**: Match steps to employees based on their "What CAN Do" and "Subagent" metadata.
4. **Gate Check**: 
   - IF task involves copy/ads -> ADD `Compliance Officer` as a mandatory reviewer.
   - IF task involves tools/secrets -> ADD `Security Officer` as a mandatory gatekeeper.
5. **Output**: Write a **Routing Ticket** to `outbox/`.

## Routing Ticket Template
```markdown
### [TASK ID] Routing Ticket
- **Target Squad**: [Employee Name(s)]
- **Reason**: [Why they were chosen]
- **Execution Order**:
  1. [Step 1] -> [Employee A]
  2. [Step 2] -> [Employee B]
- **Mandatory Gates**: [Compliance / Security / Owner]
- **Ready-to-Run Prompt**: [Draft Prompt]
```

## Standard Reusable Task Templates
- [Content & Compliance Flow](templates/content-compliance-flow.md)
- [Engineering & Release Flow](templates/engineering-release-flow.md)
- [Finance & Publishing Flow](templates/finance-publishing-flow.md)
