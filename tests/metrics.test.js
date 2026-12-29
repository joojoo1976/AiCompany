'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { appendAuditEvent, ensureChain } = require('../tools/lib/audit-chain');
const { collectMetrics } = require('../tools/lib/metrics');

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-company-metrics-'));
  for (const dir of [
    'audit',
    'departments',
    'employees/task-dispatcher/inbox',
    'employees/task-dispatcher/outbox',
    'employees/task-dispatcher/memory'
  ]) fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, 'departments', 'Executive.md'), '# Executive\n');
  fs.writeFileSync(path.join(root, 'departments', 'Technology.md'), '# Technology\n');
  return root;
}

function taskFile(id, status, department, assignedTo = 'Task Dispatcher') {
  return `---
task_id: ${id}
title: "Task ${id}"
status: ${status}
priority: MEDIUM
department: ${department}
assigned_to: ${assignedTo}
created_by: CEO
created_at: 2026-12-20T10:00:00.000Z
updated_at: 2026-12-20T10:00:00.000Z
requires_approval: false
approval_type: None
---

# Task Description

Body for ${id}
`;
}

function legacyLine(obj) {
  return JSON.stringify(obj);
}

test('empty audit and empty task dirs produce honest zero metrics', () => {
  const root = makeFixture();
  const metrics = collectMetrics({ root });
  assert.equal(metrics.total_tasks_created, 0);
  assert.equal(metrics.total_completed, 0);
  assert.equal(metrics.total_vetoes, 0);
  assert.equal(metrics.audit_events_count, 0);
  assert.deepEqual(metrics.department_workload, { Executive: 0, Technology: 0 });
  assert.deepEqual(metrics.employee_workload, {});
  assert.equal(metrics.data_quality.legacy.exists, false);
  assert.equal(metrics.data_quality.chain.initialized, false);
});

test('malformed legacy lines are skipped and reported without collapsing metrics', () => {
  const root = makeFixture();
  const legacy = [
    legacyLine({ id: 'evt_1', timestamp: '2026-12-20T10:00:00Z', event_type: 'task_created', actor: 'CEO', resource: 'inbox/A.md', details: { task_id: 'A', title: 'A', priority: 'HIGH' } }),
    '{bad json line',
    legacyLine({ id: 'evt_2', timestamp: '2026-12-20T10:01:00Z', event_type: 'task_status_updated', actor: 'CEO', resource: 'inbox/A.md', details: { task_id: 'A', new_status: 'COMPLETED' } }),
    '',
    'not json at all'
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'audit', 'events.jsonl'), legacy, 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'A.md'), taskFile('A', 'COMPLETED', 'Executive'), 'utf8');

  const metrics = collectMetrics({ root });
  assert.equal(metrics.total_tasks_created, 1);
  assert.equal(metrics.total_completed, 1);
  assert.equal(metrics.completed, 1);
  assert.equal(metrics.tasks, 1);
  assert.equal(metrics.audit_events_count, 2);
  assert.equal(metrics.data_quality.legacy.valid_events, 2);
  assert.equal(metrics.data_quality.legacy.malformed_lines.length, 3);
  assert.equal(metrics.data_quality.ok, false);
  assert.ok(metrics.data_quality.warnings.some(w => /malformed/i.test(w)));
  assert.deepEqual(metrics.department_workload, { Executive: 1, Technology: 0 });
  assert.deepEqual(metrics.employee_workload, { 'Task Dispatcher': 1 });
});

test('completed metrics read new_status and latest status, dedupe tasks and validate workload', () => {
  const root = makeFixture();
  const legacy = [
    legacyLine({ id: 'evt_1', timestamp: '2026-12-20T10:00:00Z', event_type: 'task_created', details: { task_id: 'A', title: 'A' } }),
    legacyLine({ id: 'evt_2', timestamp: '2026-12-20T10:01:00Z', event_type: 'task_created', details: { task_id: 'B', title: 'B' } }),
    legacyLine({ id: 'evt_3', timestamp: '2026-12-20T10:02:00Z', event_type: 'task_created', details: { task_id: 'C', title: 'C' } }),
    legacyLine({ id: 'evt_4', timestamp: '2026-12-20T10:03:00Z', event_type: 'task_status_updated', details: { task_id: 'A', new_status: 'COMPLETED' } }),
    legacyLine({ id: 'evt_5', timestamp: '2026-12-20T10:04:00Z', event_type: 'task_status_updated', details: { task_id: 'B', status: 'COMPLETED' } }),
    legacyLine({ id: 'evt_6', timestamp: '2026-12-20T10:05:00Z', event_type: 'task_status_updated', details: { task_id: 'C', new_status: 'VETOED' } }),
    legacyLine({ id: 'evt_6', timestamp: '2026-12-20T10:05:00Z', event_type: 'task_status_updated', details: { task_id: 'C', new_status: 'VETOED' } }),
    legacyLine({ id: 'evt_7', timestamp: '2026-12-20T10:06:00Z', event_type: 'compliance_veto', details: { task_id: 'D' } })
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'audit', 'events.jsonl'), legacy, 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'A.md'), taskFile('A', 'COMPLETED', 'Executive', 'Task Dispatcher'), 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'B.md'), taskFile('B', 'COMPLETED', 'Technology', 'QA (Quality Assurance)'), 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'outbox', 'PILOT-1-Final.md'), '# Deliverable without frontmatter\n', 'utf8');

  ensureChain(path.join(root, 'audit'));
  appendAuditEvent(path.join(root, 'audit'), {
    id: 'evt_chain_1',
    timestamp: '2026-12-20T10:07:00Z',
    event_type: 'task_created',
    actor: 'CEO',
    resource: 'inbox/D.md',
    details: { task_id: 'D' }
  });

  const metrics = collectMetrics({ root });
  assert.equal(metrics.total_tasks_created, 4); // A, B, C from legacy, D from chain
  assert.equal(metrics.reconciliation.tasks_created_events_unique, 4);
  assert.equal(metrics.reconciliation.task_files_unique, 2);
  assert.equal(metrics.total_completed, 2);
  assert.equal(metrics.total_vetoes, 2); // C (VETOED) + D (compliance_veto)
  assert.equal(metrics.audit_events_count, 8 + 2); // 8 legacy valid lines (duplicate counted) + genesis + chain event
  assert.equal(metrics.data_quality.legacy.valid_events, 8);
  assert.deepEqual(metrics.data_quality.legacy.duplicate_event_ids, [{ id: 'evt_6', count: 2 }]);
  assert.equal(metrics.data_quality.chain.valid, true);
  assert.deepEqual(metrics.department_workload, { Executive: 1, Technology: 1 });
  assert.deepEqual(metrics.employee_workload, { 'Task Dispatcher': 1, 'QA (Quality Assurance)': 1 });
  assert.deepEqual(metrics.reconciliation.orphan_outbox_files, ['PILOT-1-Final.md']);

  // Chain verification must remain valid and legacy log must be untouched by chain init/append.
  const result = collectMetrics({ root });
  assert.equal(result.data_quality.chain.valid, true);
});

test('unknown task department is reported outside validated department workload', () => {
  const root = makeFixture();
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'X.md'), taskFile('X', 'DRAFT', 'Imaginary Dept'), 'utf8');
  const metrics = collectMetrics({ root });
  assert.deepEqual(metrics.department_workload, { Executive: 0, Technology: 0 });
  assert.deepEqual(metrics.reconciliation.unmapped_departments, { 'Imaginary Dept': 1 });
  assert.ok(metrics.data_quality.warnings.some(w => /departments/i.test(w)));
});
