'use strict';

const fs = require('fs');
const path = require('path');

const TRANSITIONS = {
  'DRAFT': ['ANALYZING', 'PENDING_APPROVAL'],
  'ANALYZING': ['DRAFT', 'PENDING_APPROVAL', 'BLOCKED'],
  'PENDING_APPROVAL': ['APPROVED', 'VETOED', 'BLOCKED'],
  'APPROVED': ['ASSIGNED', 'BLOCKED'],
  'ASSIGNED': ['IN_PROGRESS', 'BLOCKED'],
  'IN_PROGRESS': ['REVIEW', 'BLOCKED', 'FAILED'],
  'REVIEW': ['COMPLETED', 'IN_PROGRESS', 'FAILED'],
  'COMPLETED': [],
  'VETOED': ['DRAFT'],
  'BLOCKED': ['DRAFT', 'ANALYZING', 'IN_PROGRESS'],
  'FAILED': ['DRAFT', 'ANALYZING']
};

const VALID_STATUSES = Object.keys(TRANSITIONS);
const TERMINAL_STATUSES = ['COMPLETED', 'VETOED', 'FAILED'];
const STRICT_TASK_ID = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

function isSafePath(filePath, baseDir) {
  const resolvedPath = path.resolve(filePath);
  const resolvedBase = path.resolve(baseDir);
  if (resolvedPath === resolvedBase) return true;
  const rel = path.relative(resolvedBase, resolvedPath);
  return rel !== '' && !rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel);
}

function parseFrontmatter(raw) {
  const text = String(raw == null ? '' : raw);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) return { meta: {}, body: text, hasFrontmatter: false };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1).replace(/\\"/g, '"');
    }
    meta[key] = value;
  }
  return { meta, body: match[2], hasFrontmatter: true };
}

function readTaskFile(fullPath) {
  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = parseFrontmatter(raw);
  return { raw, meta: parsed.meta, body: parsed.body, hasFrontmatter: parsed.hasFrontmatter };
}

/**
 * Updates frontmatter keys in place (preserving order and line endings) and
 * appends any keys that do not yet exist before the closing delimiter.
 */
function updateTaskFrontmatter(raw, updates) {
  const text = String(raw);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new Error('Task file has no YAML frontmatter');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = match[1].split(/\r?\n/);
  const remaining = new Map(Object.entries(updates).map(([k, v]) => [k, String(v)]));
  for (let i = 0; i < lines.length; i++) {
    const idx = lines[i].indexOf(':');
    if (idx <= 0) continue;
    const key = lines[i].slice(0, idx).trim();
    if (remaining.has(key)) {
      lines[i] = key + ': ' + remaining.get(key);
      remaining.delete(key);
    }
  }
  for (const [key, value] of remaining.entries()) {
    lines.push(key + ': ' + value);
  }
  const sep = text.includes('\r\n') ? '\r\n' : '\n';
  const trailing = text.endsWith('\n') ? '' : '';
  return '---' + sep + lines.join(sep) + sep + '---' + sep + match[2] + trailing;
}

function canTransition(current, next) {
  if (current === next) return true;
  return Boolean(TRANSITIONS[current] && TRANSITIONS[current].includes(next));
}

function normalizeTaskId(rawId) {
  let value = String(rawId || '').trim();
  if (value.toLowerCase().endsWith('.md')) value = value.slice(0, -3);
  return value;
}

function safeTaskPath(dir, id) {
  const normalized = normalizeTaskId(id);
  // Strict sanitization: alphanumeric and dashes only. Reject values that do
  // not begin with an alphanumeric character after normalisation.
  const cleanId = normalized.replace(/[^a-zA-Z0-9-]/g, '').replace(/^-+/, '');
  if (!cleanId) throw new Error('Invalid task id');
  const fileName = cleanId + '.md';
  const full = path.join(dir, fileName);
  if (!isSafePath(full, dir)) throw new Error('Path traversal detected');
  return { full, cleanId, fileName };
}

function isValidStrictTaskId(id) {
  return typeof id === 'string' && STRICT_TASK_ID.test(id);
}

function buildTaskMarkdown(task) {
  const now = new Date().toISOString();
  const id = task.task_id || ('TASK-' + Date.now());
  const status = task.status || 'DRAFT';
  const priority = task.priority || 'MEDIUM';
  const dept = task.department || 'Executive';
  const assignee = task.assigned_to || 'Task Dispatcher';
  const approval = task.requires_approval === true || task.requires_approval === 'true';
  const approvalType = task.approval_type || (approval ? 'Compliance Officer + Owner' : 'None');
  const title = String(task.title || 'Untitled Task').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
  const description = String(task.description || '').replace(/\r?\n/g, '\n');
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  return `---
task_id: ${id}
title: "${title}"
status: ${status}
priority: ${priority}
department: ${dept}
assigned_to: ${assignee}
created_by: CEO
created_at: ${task.created_at || now}
updated_at: ${now}
requires_approval: ${approval}
approval_type: ${approvalType}
---

# Task Description

${description}

## Subtasks

${subtasks.map((s, i) => `${i + 1}. ${s}`).join('\n') || '1. To be decomposed by Task Dispatcher.'}

## Execution Log

- [ ] Draft completed
- [ ] Review passed
- [ ] Approved (if required)
- [ ] Completed

## Output

(Results will be stored in outbox/${id}-Final-Approved.md)
`;
}

module.exports = {
  TRANSITIONS,
  VALID_STATUSES,
  TERMINAL_STATUSES,
  isSafePath,
  parseFrontmatter,
  readTaskFile,
  updateTaskFrontmatter,
  canTransition,
  normalizeTaskId,
  safeTaskPath,
  isValidStrictTaskId,
  buildTaskMarkdown
};
