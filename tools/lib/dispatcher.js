'use strict';

/**
 * Phase 7: durable automated task dispatcher.
 *
 * - Watches the Task Dispatcher inbox (fs.watch + debounce).
 * - Persists processed/legacy/rejected task state in dispatch-state.json so
 *   restarts and repeated fs events never duplicate dispatch or audit events.
 * - Pre-existing inbox files at first initialisation are recorded as
 *   legacy_skipped and left untouched (preserves production task records).
 * - Validates path, task id/frontmatter, department, ownership/authority,
 *   current status and the explicit transition table before dispatching.
 * - A dispatch is a guarded DRAFT -> ANALYZING transition performed by the
 *   existing Task Dispatcher employee, recorded as a hashed audit event.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { appendAuditEvent } = require('./audit-chain');
const {
  readTaskFile,
  updateTaskFrontmatter,
  canTransition,
  safeTaskPath,
  isValidStrictTaskId,
  isSafePath
} = require('./task-store');

const STATE_VERSION = 1;
const DEFAULT_DEBOUNCE_MS = 250;
const INITIAL_AUTHORITIES = new Set(['CEO', 'Owner', 'Task Dispatcher', 'System']);

function sha256(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function atomicWriteJson(filePath, value) {
  const tmp = filePath + '.tmp-' + process.pid + '-' + Date.now();
  const data = JSON.stringify(value, null, 2) + '\n';
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, filePath);
}

function readDepartmentSet(departmentsDir) {
  if (!fs.existsSync(departmentsDir)) return new Set();
  return new Set(
    fs.readdirSync(departmentsDir)
      .filter(name => name.toLowerCase().endsWith('.md'))
      .map(name => name.slice(0, -3))
  );
}

function parseEmployeeProfile(fullPath) {
  const content = fs.readFileSync(fullPath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const meta = {};
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return meta;
}

function readEmployeeRegistry(employeesDir) {
  const names = new Set(['Task Dispatcher']);
  const details = new Map();
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name === 'profile.md') {
        try {
          const meta = parseEmployeeProfile(full);
          if (meta.name) {
            names.add(meta.name);
            details.set(meta.name, meta);
          }
          const relId = path.relative(employeesDir, path.dirname(full)).replace(/\\/g, '/');
          if (relId) names.add(relId);
        } catch (_) { /* skip unreadable profile */ }
      }
    }
  };
  walk(employeesDir);
  return { names, details };
}

function createDispatcher(options) {
  const root = path.resolve(options.root);
  const logger = options.logger || console;
  const debounceMs = Number.isFinite(options.debounceMs) ? Math.max(0, options.debounceMs) : DEFAULT_DEBOUNCE_MS;
  const auditDir = path.join(root, 'audit');
  const tasksDir = path.join(root, 'employees', 'task-dispatcher');
  const inboxDir = path.join(tasksDir, 'inbox');
  const memoryDir = path.join(tasksDir, 'memory');
  const statePath = path.join(memoryDir, 'dispatch-state.json');
  const employeesDir = path.join(root, 'employees');
  const departmentsDir = path.join(root, 'departments');

  let watcher = null;
  let running = false;
  let watcherError = null;
  let state = null;
  const timers = new Map();

  function loadOrInitState() {
    fs.mkdirSync(inboxDir, { recursive: true });
    fs.mkdirSync(memoryDir, { recursive: true });
    if (fs.existsSync(statePath)) {
      const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      if (!parsed || parsed.version !== STATE_VERSION || typeof parsed.records !== 'object' || parsed.records === null) {
        throw new Error('Dispatch state file has unsupported or corrupt format');
      }
      return parsed;
    }

    // First initialisation: every file already present is pre-existing legacy
    // data and is recorded without being modified or dispatched.
    const records = {};
    const now = new Date().toISOString();
    const existing = fs.readdirSync(inboxDir)
      .filter(name => name.toLowerCase().endsWith('.md'))
      .sort();
    for (const fileName of existing) {
      const fullPath = path.join(inboxDir, fileName);
      if (!isSafePath(fullPath, inboxDir)) continue;
      const taskId = fileName.replace(/\.md$/i, '');
      let fingerprint = null;
      try { fingerprint = sha256(fs.readFileSync(fullPath)); } catch (_) { /* leave null */ }
      records[taskId] = {
        status: 'legacy_skipped',
        taskId,
        fileName,
        fingerprint,
        reason: 'pre-existing inbox file at dispatcher initialisation',
        firstSeenAt: now,
        updatedAt: now
      };
    }
    const created = {
      version: STATE_VERSION,
      createdAt: now,
      updatedAt: now,
      initializedFromPreexistingInbox: true,
      legacySkippedCount: existing.length,
      records
    };
    atomicWriteJson(statePath, created);
    return created;
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    atomicWriteJson(statePath, state);
  }

  function recordRejected(taskId, fileName, reason, fingerprint) {
    const now = new Date().toISOString();
    state.records[taskId] = {
      status: 'rejected',
      taskId,
      fileName,
      fingerprint: fingerprint || null,
      reason,
      firstSeenAt: (state.records[taskId] && state.records[taskId].firstSeenAt) || now,
      updatedAt: now
    };
    saveState();
    logger.error('[DISPATCHER] Rejected', taskId, ':', reason);
  }

  function recordSkipped(taskId, fileName, reason, fingerprint, extra = {}) {
    const now = new Date().toISOString();
    state.records[taskId] = {
      status: 'skipped',
      taskId,
      fileName,
      fingerprint: fingerprint || null,
      reason,
      firstSeenAt: (state.records[taskId] && state.records[taskId].firstSeenAt) || now,
      updatedAt: now,
      ...extra
    };
    saveState();
  }

  function rejectWithAudit(taskId, fileName, reason, fingerprint) {
    let auditEvent = null;
    try {
      auditEvent = appendAuditEvent(auditDir, {
        id: 'evt_dispatch_rejected_' + crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        event_type: 'task_dispatch_rejected',
        actor: 'Task Dispatcher (Automated Dispatcher)',
        resource: 'inbox/' + fileName,
        details: { task_id: taskId, reason },
        security_review: 'dispatcher_rejected',
        owner_review_status: 'rejected'
      });
    } catch (error) {
      logger.error('[DISPATCHER] Audit append failed for rejection of', taskId, ':', error.message);
    }
    recordRejected(taskId, fileName, reason, fingerprint);
    return { action: 'rejected', reason, auditEventId: auditEvent ? auditEvent.id : null };
  }

  function processFile(fileName) {
    if (!running) return { action: 'stopped' };
    if (typeof fileName !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]*\.md$/.test(fileName)) {
      logger.error('[DISPATCHER] Ignoring unsafe inbox filename:', String(fileName));
      return { action: 'ignored', reason: 'unsafe_filename' };
    }

    const taskId = fileName.slice(0, -3);
    const fullPath = path.join(inboxDir, fileName);
    if (!isSafePath(fullPath, inboxDir) || path.dirname(path.resolve(fullPath)) !== path.resolve(inboxDir)) {
      logger.error('[DISPATCHER] Path escapes inbox:', fileName);
      return { action: 'ignored', reason: 'path_escape' };
    }

    // Reload state from disk before deciding, so another process/manual edit is
    // observed and duplicate dispatch is suppressed.
    state = loadOrInitState();
    const existing = state.records[taskId];
    if (existing && ['dispatched', 'legacy_skipped'].includes(existing.status)) {
      return { action: 'duplicate_suppressed', status: existing.status };
    }
    if (existing && existing.status === 'rejected') {
      return { action: 'duplicate_suppressed', status: 'rejected' };
    }
    if (!fs.existsSync(fullPath)) {
      return { action: 'missing_file' };
    }
    let stat;
    try { stat = fs.statSync(fullPath); } catch (_) { return { action: 'missing_file' }; }
    if (!stat.isFile()) return { action: 'ignored', reason: 'not_a_file' };

    let raw;
    try {
      raw = fs.readFileSync(fullPath, 'utf8');
    } catch (error) {
      // Transient read problem: do not record, allow a later fs event to retry.
      logger.error('[DISPATCHER] Could not read', fileName, ':', error.message);
      return { action: 'read_error', error: error.message };
    }
    const fingerprint = sha256(raw);

    if (existing && existing.fingerprint === fingerprint && existing.status === 'skipped') {
      return { action: 'duplicate_suppressed', status: 'skipped' };
    }

    let task;
    try {
      task = readTaskFile(fullPath);
    } catch (error) {
      logger.error('[DISPATCHER] Could not parse', fileName, ':', error.message);
      return { action: 'parse_error', error: error.message };
    }
    if (!task.hasFrontmatter || !task.meta || !task.meta.task_id) {
      return rejectWithAudit(taskId, fileName, 'missing_task_id_frontmatter', fingerprint);
    }
    if (!isValidStrictTaskId(task.meta.task_id) || task.meta.task_id !== taskId) {
      return rejectWithAudit(taskId, fileName, 'task_id_filename_mismatch', fingerprint);
    }

    const currentStatus = task.meta.status || 'DRAFT';
    if (currentStatus !== 'DRAFT') {
      recordSkipped(taskId, fileName, 'status_not_dispatchable', fingerprint, { observedStatus: currentStatus });
      return { action: 'skipped', reason: 'status_not_dispatchable' };
    }

    const department = String(task.meta.department || '').trim();
    const departments = readDepartmentSet(departmentsDir);
    if (!department || !departments.has(department)) {
      return rejectWithAudit(taskId, fileName, 'unknown_department:' + (department || '(missing)'), fingerprint);
    }

    const employees = readEmployeeRegistry(employeesDir);
    const assignedTo = String(task.meta.assigned_to || '').trim();
    if (!assignedTo || !employees.names.has(assignedTo)) {
      return rejectWithAudit(taskId, fileName, 'invalid_assignee:' + (assignedTo || '(missing)'), fingerprint);
    }
    // Authority check: the dispatcher may only take over tasks explicitly
    // assigned to the Task Dispatcher (or unassigned) or tasks assigned to a
    // validated employee; tasks assigned to an employee are left for that
    // employee and are not auto-reassigned.
    if (assignedTo !== 'Task Dispatcher' && employees.names.has(assignedTo)) {
      recordSkipped(taskId, fileName, 'assigned_to_specific_employee', fingerprint, { assignedTo });
      return { action: 'skipped', reason: 'assigned_to_specific_employee' };
    }

    const createdBy = String(task.meta.created_by || '').trim();
    const validCreator = INITIAL_AUTHORITIES.has(createdBy) || employees.names.has(createdBy);
    if (!validCreator) {
      return rejectWithAudit(taskId, fileName, 'invalid_creator_authority:' + (createdBy || '(missing)'), fingerprint);
    }

    if (!canTransition(currentStatus, 'ANALYZING')) {
      return rejectWithAudit(taskId, fileName, 'transition_not_allowed:' + currentStatus + '->ANALYZING', fingerprint);
    }

    // Perform the guarded dispatch transition.
    const now = new Date().toISOString();
    const updatedRaw = updateTaskFrontmatter(raw, { status: 'ANALYZING', updated_at: now });
    const tmpPath = fullPath + '.tmp-' + process.pid + '-' + Date.now();
    fs.writeFileSync(tmpPath, updatedRaw, 'utf8');
    try {
      fs.renameSync(tmpPath, fullPath);
    } catch (error) {
      try { fs.unlinkSync(tmpPath); } catch (_) { /* best effort */ }
      throw error;
    }

    let auditEvent;
    try {
      auditEvent = appendAuditEvent(auditDir, {
        id: 'evt_dispatch_' + crypto.randomUUID(),
        timestamp: now,
        event_type: 'task_dispatched',
        actor: 'Task Dispatcher (Automated Dispatcher)',
        resource: 'inbox/' + fileName,
        details: {
          task_id: taskId,
          department,
          assigned_to: assignedTo,
          previous_status: 'DRAFT',
          new_status: 'ANALYZING',
          dispatcher: 'Task Dispatcher',
          routing: 'department-intake'
        },
        security_review: 'dispatcher_validated',
        owner_review_status: 'auto_dispatched'
      });
    } catch (error) {
      logger.error('[DISPATCHER] Audit append failed after transition of', taskId, ':', error.message);
      // Best-effort rollback keeps task state truthful if the audit chain fails.
      try {
        const rollback = updateTaskFrontmatter(updatedRaw, { status: 'DRAFT', updated_at: now });
        fs.writeFileSync(fullPath, rollback, 'utf8');
      } catch (_) { /* leave as-is if rollback fails; error is logged */ }
      recordRejected(taskId, fileName, 'audit_append_failed:' + error.message, fingerprint);
      return { action: 'rejected', reason: 'audit_append_failed' };
    }

    state.records[taskId] = {
      status: 'dispatched',
      taskId,
      fileName,
      fingerprint,
      department,
      assignedTo,
      previousStatus: 'DRAFT',
      newStatus: 'ANALYZING',
      dispatcher: 'Task Dispatcher',
      auditEventId: auditEvent.id,
      auditSeq: auditEvent.chain.seq,
      auditHash: auditEvent.chain.hash,
      firstSeenAt: (existing && existing.firstSeenAt) || now,
      updatedAt: now
    };
    saveState();
    logger.log('[DISPATCHER] Dispatched', taskId, '->', department, '(DRAFT -> ANALYZING), audit seq', auditEvent.chain.seq);
    return { action: 'dispatched', taskId, department, auditEventId: auditEvent.id, auditSeq: auditEvent.chain.seq };
  }

  function scheduleFile(fileName) {
    if (!running) return;
    if (typeof fileName !== 'string' || !fileName.toLowerCase().endsWith('.md')) return;
    if (timers.has(fileName)) clearTimeout(timers.get(fileName));
    const timer = setTimeout(() => {
      timers.delete(fileName);
      try {
        processFile(fileName);
      } catch (error) {
        logger.error('[DISPATCHER] Unexpected error processing', fileName, ':', error.message);
      }
    }, debounceMs);
    timers.set(fileName, timer);
  }

  function start() {
    if (running) return { started: false, reason: 'already_running' };
    state = loadOrInitState();
    running = true;
    watcherError = null;
    try {
      watcher = fs.watch(inboxDir, { recursive: false }, (eventType, filename) => {
        if (eventType === 'rename' || eventType === 'change') {
          if (filename) {
            const name = String(filename);
            if (name.toLowerCase().endsWith('.md')) scheduleFile(name);
          }
        }
      });
      watcher.on('error', (error) => {
        watcherError = error.message;
        logger.error('[DISPATCHER] Watcher error:', error.message);
      });
    } catch (error) {
      running = false;
      watcherError = error.message;
      logger.error('[DISPATCHER] Could not watch inbox:', error.message);
      throw error;
    }

    // Catch up files added while the dispatcher was stopped. Pre-existing files
    // from first initialisation are already recorded as legacy_skipped.
    for (const name of fs.readdirSync(inboxDir)) {
      if (!name.toLowerCase().endsWith('.md')) continue;
      const taskId = name.replace(/\.md$/i, '');
      const existing = state.records[taskId];
      if (!existing) scheduleFile(name);
    }
    logger.log('[DISPATCHER] Watching inbox:', inboxDir, '| legacy_skipped=' + state.legacySkippedCount);
    return { started: true, legacySkippedCount: state.legacySkippedCount, watcherError: null };
  }

  function stop() {
    running = false;
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    if (watcher) {
      try { watcher.close(); } catch (_) { /* best effort */ }
      watcher = null;
    }
  }

  function getStatus() {
    let currentState = state;
    try {
      if (fs.existsSync(statePath)) currentState = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    } catch (_) { /* report in-memory state */ }
    const records = (currentState && currentState.records) || {};
    const counts = { total: 0, dispatched: 0, legacy_skipped: 0, rejected: 0, skipped: 0 };
    for (const record of Object.values(records)) {
      counts.total += 1;
      if (Object.prototype.hasOwnProperty.call(counts, record.status)) counts[record.status] += 1;
    }
    return {
      running,
      watcherError,
      stateFile: statePath,
      stateExists: fs.existsSync(statePath),
      legacySkippedCount: currentState ? currentState.legacySkippedCount : null,
      counts,
      recentRecords: Object.values(records)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
        .slice(0, 20)
    };
  }

  return {
    start,
    stop,
    processFile,
    scheduleFile,
    getStatus,
    statePath,
    inboxDir,
    // exposed for tests that need to wait for debounce completion
    waitForIdle() {
      return new Promise(resolve => {
        const check = () => {
          if (timers.size === 0) resolve();
          else setTimeout(check, Math.max(10, Math.min(50, debounceMs)));
        };
        setTimeout(check, debounceMs + 10);
      });
    }
  };
}

module.exports = { createDispatcher };
