'use strict';

const fs = require('fs');
const path = require('path');
const { verifyChain, readChainEvents } = require('./audit-chain');
const { parseFrontmatter, isSafePath } = require('./task-store');

function parseJsonLines(filePath, label) {
  const result = {
    path: filePath,
    label,
    exists: fs.existsSync(filePath),
    linesTotal: 0,
    validEvents: [],
    parseErrors: [],
    duplicateEventIds: []
  };
  if (!result.exists) return result;

  // Reading errors (EACCES, EISDIR, ...) intentionally propagate to the caller.
  const text = fs.readFileSync(filePath, 'utf8');
  const rawLines = text.length ? text.split('\n') : [];
  if (rawLines.length && rawLines[rawLines.length - 1] === '') rawLines.pop();
  result.linesTotal = rawLines.length;
  const seenIds = new Map();
  rawLines.forEach((rawLine, index) => {
    const lineNo = index + 1;
    if (rawLine.trim() === '') {
      result.parseErrors.push({ line: lineNo, error: 'empty line' });
      return;
    }
    let event;
    try {
      event = JSON.parse(rawLine);
    } catch (error) {
      result.parseErrors.push({ line: lineNo, error: error.message });
      return;
    }
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      result.parseErrors.push({ line: lineNo, error: 'event is not a JSON object' });
      return;
    }
    result.validEvents.push(event);
    if (typeof event.id === 'string') {
      seenIds.set(event.id, (seenIds.get(event.id) || 0) + 1);
    }
  });
  result.duplicateEventIds = [...seenIds.entries()].filter(([, count]) => count > 1).map(([id, count]) => ({ id, count }));
  return result;
}

function listMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.md'))
    .map(entry => ({ name: entry.name, fullPath: path.join(dir, entry.name) }))
    .filter(entry => isSafePath(entry.fullPath, dir));
}

function readDepartmentNames(departmentsDir) {
  if (!fs.existsSync(departmentsDir)) return [];
  return fs.readdirSync(departmentsDir)
    .filter(name => name.toLowerCase().endsWith('.md'))
    .map(name => name.slice(0, -3))
    .sort();
}

function readTaskRecords(inboxDir, outboxDir) {
  const records = new Map();
  const orphanOutboxFiles = [];
  const invalidTaskFiles = [];
  const duplicateTaskRecords = [];
  let inboxFiles = 0;
  let outboxFiles = 0;

  for (const [location, dir] of [['inbox', inboxDir], ['outbox', outboxDir]]) {
    const files = listMarkdownFiles(dir);
    if (location === 'inbox') inboxFiles = files.length;
    else outboxFiles = files.length;
    for (const file of files) {
      let raw;
      try {
        raw = fs.readFileSync(file.fullPath, 'utf8');
      } catch (error) {
        invalidTaskFiles.push({ file: location + '/' + file.name, error: error.message });
        continue;
      }
      const parsed = parseFrontmatter(raw);
      const meta = parsed.meta || {};
      if (!parsed.hasFrontmatter || !meta.task_id) {
        if (location === 'outbox') orphanOutboxFiles.push(file.name);
        else invalidTaskFiles.push({ file: location + '/' + file.name, error: 'missing task_id frontmatter' });
        continue;
      }
      const record = { ...meta, location, file: file.name };
      if (records.has(meta.task_id)) {
        duplicateTaskRecords.push({ task_id: meta.task_id, kept: records.get(meta.task_id).location + '/' + records.get(meta.task_id).file, dropped: location + '/' + file.name });
        // Inbox is authoritative over outbox copies of the same task record.
        if (location === 'outbox') continue;
      }
      records.set(meta.task_id, record);
    }
  }
  return { records, inboxFiles, outboxFiles, orphanOutboxFiles, invalidTaskFiles, duplicateTaskRecords };
}

function collectMetrics({ root }) {
  const auditDir = path.join(root, 'audit');
  const inboxDir = path.join(root, 'employees', 'task-dispatcher', 'inbox');
  const outboxDir = path.join(root, 'employees', 'task-dispatcher', 'outbox');
  const departmentsDir = path.join(root, 'departments');

  const legacyPath = path.join(auditDir, 'events.jsonl');
  const chainPath = path.join(auditDir, 'events.chain.jsonl');

  const legacy = parseJsonLines(legacyPath, 'legacy');
  const chainInfo = verifyChain(auditDir);
  let chainEvents = [];
  let chainParse = null;
  if (fs.existsSync(chainPath)) {
    chainParse = parseJsonLines(chainPath, 'chain');
    chainEvents = readChainEvents(auditDir);
  }

  const allEvents = [...legacy.validEvents, ...chainEvents];
  const taskFiles = readTaskRecords(inboxDir, outboxDir);
  const departments = readDepartmentNames(departmentsDir);
  const departmentSet = new Set(departments);
  const departmentsAvailable = departments.length > 0;

  // --- Event-derived task history -----------------------------------------
  const createdFromEvents = new Set();
  const latestEventStatus = new Map();
  const explicitVetoEvents = [];
  for (const event of allEvents) {
    const details = event && typeof event.details === 'object' && event.details ? event.details : {};
    const taskId = typeof details.task_id === 'string' && details.task_id ? details.task_id : null;
    if (event.event_type === 'task_created' && taskId) createdFromEvents.add(taskId);
    if (event.event_type === 'task_status_updated' && taskId) {
      const status = details.new_status || details.status;
      if (typeof status === 'string' && status) latestEventStatus.set(taskId, status);
    }
    if (['compliance_veto', 'security_veto', 'owner_veto', 'task_vetoed'].includes(event.event_type)) {
      explicitVetoEvents.push({ taskId, eventId: event.id || null });
    }
  }

  // --- Current task file registry -----------------------------------------
  const fileIds = new Set(taskFiles.records.keys());
  const allKnownTaskIds = new Set([...createdFromEvents, ...fileIds]);
  const latestStatus = new Map(latestEventStatus);
  for (const [taskId, record] of taskFiles.records.entries()) {
    if (record.status) latestStatus.set(taskId, record.status);
  }

  const completedTaskIds = [...allKnownTaskIds].filter(id => latestStatus.get(id) === 'COMPLETED').sort();
  const vetoTaskIds = new Set();
  for (const veto of explicitVetoEvents) {
    vetoTaskIds.add(veto.taskId ? 'task:' + veto.taskId : 'event:' + (veto.eventId || Math.random().toString(36)));
  }
  for (const [taskId, status] of latestStatus.entries()) {
    if (status === 'VETOED') vetoTaskIds.add('task:' + taskId);
  }

  // --- Department workload (validated departments only) -------------------
  const departmentWorkload = {};
  const departmentWorkloadActive = {};
  for (const dept of departments) {
    departmentWorkload[dept] = 0;
    departmentWorkloadActive[dept] = 0;
  }
  const unmappedDepartments = {};
  for (const record of taskFiles.records.values()) {
    const dept = record.department || 'Unspecified';
    if (departmentsAvailable && !departmentSet.has(dept)) {
      unmappedDepartments[dept] = (unmappedDepartments[dept] || 0) + 1;
      continue;
    }
    departmentWorkload[dept] = (departmentWorkload[dept] || 0) + 1;
    if (!['COMPLETED', 'VETOED', 'FAILED'].includes(record.status)) {
      departmentWorkloadActive[dept] = (departmentWorkloadActive[dept] || 0) + 1;
    }
  }

  // --- Employee workload (declared assignee of current task records) ------
  const employeeWorkload = {};
  for (const record of taskFiles.records.values()) {
    const assignee = record.assigned_to || 'Unassigned';
    employeeWorkload[assignee] = (employeeWorkload[assignee] || 0) + 1;
  }

  const createdTaskFilesWithoutEvent = [...fileIds].filter(id => !createdFromEvents.has(id)).sort();
  const createdEventsWithoutTaskFile = [...createdFromEvents].filter(id => !fileIds.has(id)).sort();

  const auditEventsCount = legacy.validEvents.length + chainEvents.length;
  const warnings = [];
  if (legacy.parseErrors.length) warnings.push('legacy audit log contains ' + legacy.parseErrors.length + ' malformed line(s); valid lines were still counted');
  if (legacy.duplicateEventIds.length) warnings.push('legacy audit log contains duplicate event ids: ' + legacy.duplicateEventIds.map(d => d.id).join(', '));
  if (chainInfo.initialized && !chainInfo.valid) warnings.push('audit chain failed verification: ' + chainInfo.errors.join('; '));
  if (!chainInfo.initialized) warnings.push('audit chain is not initialized yet');
  if (createdEventsWithoutTaskFile.length) warnings.push('task_created events without a current task file: ' + createdEventsWithoutTaskFile.join(', '));
  if (createdTaskFilesWithoutEvent.length) warnings.push('task files without a task_created event: ' + createdTaskFilesWithoutEvent.join(', '));
  if (Object.keys(unmappedDepartments).length) warnings.push('task files use departments not present in departments/*.md');

  return {
    generated_at: new Date().toISOString(),
    // Frontend contract keys
    total_tasks_created: allKnownTaskIds.size,
    total_completed: completedTaskIds.length,
    total_vetoes: vetoTaskIds.size,
    audit_events_count: auditEventsCount,
    department_workload: departmentWorkload,
    department_workload_active: departmentWorkloadActive,
    employee_workload: employeeWorkload,
    // Backward-compatible aliases
    tasks: allKnownTaskIds.size,
    completed: completedTaskIds.length,
    vetoes: vetoTaskIds.size,
    // Reconciliation / audit detail
    reconciliation: {
      tasks_created_events_unique: createdFromEvents.size,
      task_files_unique: fileIds.size,
      current_task_files: taskFiles.records.size,
      task_files_without_creation_event: createdTaskFilesWithoutEvent,
      creation_events_without_task_file: createdEventsWithoutTaskFile,
      completed_task_ids: completedTaskIds,
      latest_status_by_task: Object.fromEntries([...latestStatus.entries()].sort(([a], [b]) => a.localeCompare(b))),
      invalid_task_files: taskFiles.invalidTaskFiles,
      orphan_outbox_files: taskFiles.orphanOutboxFiles,
      duplicate_task_records: taskFiles.duplicateTaskRecords,
      unmapped_departments: unmappedDepartments,
      inbox_files: taskFiles.inboxFiles,
      outbox_files: taskFiles.outboxFiles,
      tasks_deduped_by_id: taskFiles.duplicateTaskRecords.length
    },
    data_quality: {
      ok: legacy.parseErrors.length === 0 && legacy.duplicateEventIds.length === 0 && (!chainInfo.initialized || chainInfo.valid) && warnings.length === 0,
      warnings,
      legacy: {
        path: 'events.jsonl',
        exists: legacy.exists,
        lines_total: legacy.linesTotal,
        valid_events: legacy.validEvents.length,
        malformed_lines: legacy.parseErrors,
        duplicate_event_ids: legacy.duplicateEventIds
      },
      chain: {
        path: 'events.chain.jsonl',
        exists: fs.existsSync(chainPath),
        initialized: Boolean(chainInfo.initialized),
        valid: Boolean(chainInfo.valid),
        events: chainEvents.length,
        malformed_lines: chainParse ? chainParse.parseErrors : [],
        errors: chainInfo.errors || []
      },
      task_files: {
        inbox_files: taskFiles.inboxFiles,
        outbox_files: taskFiles.outboxFiles,
        task_records: taskFiles.records.size,
        orphan_outbox_files: taskFiles.orphanOutboxFiles,
        invalid_task_files: taskFiles.invalidTaskFiles
      }
    }
  };
}

module.exports = {
  collectMetrics,
  parseJsonLines,
  readTaskRecords,
  readDepartmentNames
};
