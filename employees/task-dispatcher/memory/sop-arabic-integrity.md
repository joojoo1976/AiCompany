---
name: task-dispatcher-sop-memory
description: Permanent operating rule for Task Dispatcher regarding Arabic text encoding, RTL rendering safety, and profile title consistency.
metadata:
  type: project
---

# Task Dispatcher Operating Rule & Memory Update

## Rule: Clean UTF-8 & RTL Arabic Text Integrity
1. **No Bidi Reversal / BOM Issues**: Always save Arabic outputs in clean UTF-8 encoding without BOM reversal or bidirectional character mirroring.
2. **Visual Verification**: Verify that RTL Arabic text reads correctly (right-to-left) before writing any markdown or copy files to `outbox/`.
3. **Character Hygiene**: Strip stray non-Arabic, corrupted, or garbled characters from Arabic copy during the QA handoff stage.
4. **Profile Title Consistency**: Remember to ensure all employee profile markdown headers and YAML frontmatter entries maintain clean, non-reversed Arabic strings (e.g., `مدير توزيع المهام` rather than mirrored variations).
