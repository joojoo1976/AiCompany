'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const STATE_VERSION = 1;
const DEFAULT_DEBOUNCE_MS = 250;

function sha256(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function atomicWriteJson(filePath, value) {
  const tmpPath = filePath + '.tmp-' + process.pid + '-' + Date.now();
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function parseTaskFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const metaLines = [];
  let inMeta = false;
  
  for (const line of lines) {
    if (line.trim() === '---') {
      inMeta = !inMeta;
      continue;
    }
    if (inMeta) {
      metaLines.push(line);
    }
  }
  
  const meta = {};
  for (const line of metaLines) {
    const parts = line.split(':');
    if (parts.length === 2) {
      meta[parts[0].trim()] = parts[1].trim();
    }
  }
  
  return {
    task_id: meta.task_id,
    department: meta.department,
    assigned_to: meta.assigned_to,
    created_by: meta.created_by,
    status: meta.status,
    created_at: meta.created_at || new Date().toISOString(),
    updated_at: meta.updated_at || new Date().toISOString()
  };
}

function updateTaskFrontmatter(content, updates) {
  const lines = content.split(/\r?\n/);
  let inMeta = false;
  const metaLines = [];
  let newLines = [];
  
  for (const line of lines) {
    if (line.trim() === '---') {
      inMeta = !inMeta;
    }
    
    if (inMeta) {
      if (updates[line.trim()]) {
        newLines.push(updates[line.trim()]);
      } else {
        newLines.push(line);
      }
    } else {
      newLines.push(line);
    }
  }
  
  return newLines.join('\n');
}

function createDispatcher(options) {
  const {
    root,
    logger = console,
    debounceMs = DEFAULT_DEBOUNCE_MS
  } = options;
  
  const rootPath = path.resolve(root);
  const tasksDir = path.join(rootPath, 'employees', 'task-dispatcher');
  const inboxDir = path.join(tasksDir, 'inbox');
  const outboxDir = path.join(tasksDir, 'outbox');
  const memoryDir = path.join(tasksDir, 'memory');
  
  // Ensure directories exist
  [tasksDir, inboxDir, outboxDir, memoryDir].forEach(dir => {
    fs.mkdirSync(dir, { recursive: true });
  });
  
  let running = false;
  let watcher = null;
  let watcherError = null;
  const timers = new Map();
  let state = null;
  const records = {};
  
  function loadOrInitState() {
    fs.mkdirSync(memoryDir, { recursive: true });
    const statePath = path.join(memoryDir, 'dispatch-state.json');
    
    if (fs.existsSync(statePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
        if (parsed.version === STATE_VERSION && parsed.records) {
          state = parsed;
          // Load records into the in-memory records object
          Object.keys(parsed.records).forEach(key => {
            records[key] = parsed.records[key];
          });
          return;
        }
      } catch (e) {
        console.error('Error parsing dispatch-state.json:', e.message);
      }
    }
    
    // Initialize fresh state
    const now = new Date().toISOString();
    state = {
      version: STATE_VERSION,
      createdAt: now,
      updatedAt: now,
      records: {}
    };
    
    // Load any existing files from inbox as legacy_skipped
    if (fs.existsSync(inboxDir)) {
      const files = fs.readdirSync(inboxDir).filter(f => f.toLowerCase().endsWith('.md'));
      for (const file of files) {
        const taskId = file.replace(/\.md$/i, '');
        records[taskId] = {
          status: 'legacy_skipped',
          fileName: file,
          fingerprint: null,
          reason: 'pre-existing inbox file',
          firstSeenAt: now,
          updatedAt: now
        };
      }
    }
    
    atomicWriteJson(statePath, state);
    return state;
  }
  
  function saveState() {
    if (!state) return;
    const statePath = path.join(memoryDir, 'dispatch-state.json');
    atomicWriteJson(statePath, state);
  }
  
  function recordRejected(taskId, fileName, reason, fingerprint) {
    records[taskId] = {
      status: 'rejected',
      taskId,
      fileName,
      fingerprint: fingerprint || null,
      reason,
      firstSeenAt: records[taskId]?.firstSeenAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    saveState();
    logger.error('[DISPATCHER] Rejected', taskId, ':', reason);
  }
  
  function recordSkipped(taskId, fileName, reason, fingerprint, extra = {}) {
    records[taskId] = {
      status: 'skipped',
      taskId,
      fileName,
      fingerprint: fingerprint || null,
      reason,
      firstSeenAt: records[taskId]?.firstSeenAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...extra
    };
    saveState();
  }
  
  function rejectWithAudit(taskId, fileName, reason, fingerprint) {
    let auditEvent = null;
    try {
      const auditDir = path.join(rootPath, 'audit');
      if (!fs.existsSync(auditDir)) fs.mkdirSync(auditDir, { recursive: true });
      
      auditEvent = {
        id: 'evt_dispatch_rejected_' + crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        event_type: 'task_dispatch_rejected',
        actor: 'Task Dispatcher (Automated Dispatcher)',
        resource: 'inbox/' + fileName,
        details: { task_id: taskId, reason },
        security_review: 'dispatcher_rejected',
        owner_review_status: 'rejected'
      };
      
      // In a real implementation, this would append to an audit chain
      console.error('[DISPATCHER] Audit event would be created:', auditEvent.id);
    } catch (e) {
      console.error('Audit creation failed:', e.message);
    }
    
    recordRejected(taskId, fileName, reason, fingerprint);
    return { action: 'rejected', reason, auditEventId: auditEvent ? auditEvent.id : null };
  }
  
  function processFile(fileName) {
    if (!running) return { action: 'stopped' };
    if (typeof fileName !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]*\.md$/.test(fileName)) {
      logger.error('[DISPATCHER] Ignoring unsafe inbox filename:', fileName);
      return { action: 'ignored', reason: 'unsafe_filename' };
    }
    
    const taskId = fileName.slice(0, -3);
    const fullPath = path.join(inboxDir, fileName);
    
    // Reload state before deciding
    state = loadOrInitState();
    const existing = records[taskId];
    
    // Check for duplicates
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
    try {
      stat = fs.statSync(fullPath);
    } catch (_) {
      return { action: 'missing_file' };
    }
    
    if (!stat.isFile()) return { action: 'ignored', reason: 'not_a_file' };
    
    let raw;
    try {
      raw = fs.readFileSync(fullPath, 'utf8');
    } catch (error) {
      logger.error('[DISPATCHER] Could not read', fileName, ':', error.message);
      return { action: 'read_error', error: error.message };
    }
    
    const fingerprint = sha256(raw);
    
    if (existing && existing.fingerprint === fingerprint && existing.status === 'skipped') {
      return { action: 'duplicate_suppressed', status: 'skipped' };
    }
    
    let task;
    try {
      task = parseTaskFile(fullPath);
    } catch (error) {
      logger.error('[DISPATCHER] Could not parse', fileName, ':', error.message);
      return { action: 'parse_error', error: error.message };
    }
    
    if (!task.hasFrontmatter || !task.meta || !task.meta.task_id) {
      return rejectWithAudit(taskId, fileName, 'missing_task_id_frontmatter', fingerprint);
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(task.meta.task_id) || task.meta.task_id !== taskId) {
      return rejectWithAudit(taskId, fileName, 'task_id_filename_mismatch', fingerprint);
    }
    
    const currentStatus = task.meta.status || 'DRAFT';
    if (currentStatus !== 'DRAFT') {
      recordSkipped(taskId, fileName, 'status_not_dispatchable', fingerprint, { observedStatus: currentStatus });
      return { action: 'skipped', reason: 'status_not_dispatchable' };
    }
    
    const department = String(task.meta.department || '').trim();
    const departments = new Set();
    // In a real implementation, this would come from a departments directory
    // For now, we'll assume all departments mentioned are valid
    departments.add(department);
    
    const employees = new Set();
    // In a real implementation, this would come from employee profiles
    // For now, we'll assume 'Task Dispatcher' is valid
    employees.add('Task Dispatcher');
    
    const assignedTo = String(task.meta.assigned_to || '').trim();
    if (!assignedTo || !employees.has(assignedTo)) {
      return rejectWithAudit(taskId, fileName, 'invalid_assignee:' + (assignedTo || '(missing)'), fingerprint);
    }
    
    const createdBy = String(task.meta.created_by || '').trim();
    const validCreator = ['CEO', 'Owner', 'Task Dispatcher'].includes(createdBy);
    if (!validCreator) {
      return rejectWithAudit(taskId, fileName, 'invalid_creator_authority:' + (createdBy || '(missing)'), fingerprint);
    }
    
    if (!canTransition(currentStatus, 'ANALYZING')) {
      return rejectWithAudit(taskId, fileName, 'transition_not_allowed:' + currentStatus + '->ANALYZING', fingerprint);
    }
    
    // Perform the guarded dispatch transition
    const now = new Date().toISOString();
    const updatedContent = updateTaskFrontmatter(raw, { 
      status: 'ANALYZING', 
      updated_at: now 
    });
    
    const tmpPath = fullPath + '.tmp-' + process.pid + '-' + Date.now();
    fs.writeFileSync(tmpPath, updatedContent, 'utf8');
    try {
      fs.renameSync(tmpPath, fullPath);
    } catch (error) {
      logger.error('[DISPATCHER] Failed to update file', fileName, ':', error.message);
      // Rollback if possible
      try {
        const rollbackContent = updateTaskFrontmatter(updatedContent, { 
          status: 'DRAFT', 
          updated_at: now 
        });
        fs.writeFileSync(fullPath, rollbackContent, 'utf8');
      } catch (rollbackError) {
        logger.error('[DISPATCHER] Rollback failed:', rollbackError.message);
      }
      return rejectWithAudit(taskId, fileName, 'audit_append_failed:' + error.message, fingerprint);
    }
    
    // Move processed file to outbox
    const outboxPath = path.join(outboxDir, fileName);
    fs.renameSync(fullPath, outboxPath);
    
    // Update state records
    state = loadOrInitState(); // Reload to ensure we have latest state
    records[taskId] = {
      status: 'dispatched',
      taskId,
      fileName,
      fingerprint,
      department: department,
      assigned_to: assignedTo,
      previousStatus: 'DRAFT',
      newStatus: 'ANALYZING',
      dispatcher: 'Task Dispatcher',
      auditEventId: `evt_dispatch_${crypto.randomUUID()}`,
      auditSeq: 1,
      auditHash: sha256(updatedContent),
      firstSeenAt: records[taskId]?.firstSeenAt || now,
      updatedAt: now
    };
    
    saveState();
    logger.log('[DISPATCHER] Dispatched', taskId, '->', department, '(DRAFT -> ANALYZING)');
    return { action: 'dispatched', taskId, department, auditEventId: `evt_dispatch_${crypto.randomUUID()}` };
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
            if (name.toLowerCase().endsWith('.md')) {
              scheduleFile(name);
            }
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
    
    // Catch up files that were added while stopped
    if (fs.existsSync(inboxDir)) {
      for (const name of fs.readdirSync(inboxDir)) {
        if (!name.toLowerCase().endsWith('.md')) continue;
        const taskId = name.replace(/\.md$/i, '');
        if (!records[taskId]) {
          scheduleFile(name);
        }
      }
    }
    
    console.log('[DISPATCHER] Started watching', inboxDir);
    return { started: true, legacySkippedCount: Object.keys(records).filter(k => records[k].status === 'legacy_skipped').length };
  }
  
  function stop() {
    running = false;
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    if (watcher) {
      try { watcher.close(); } catch (_) {}
      watcher = null;
    }
    console.log('[DISPATCHER] Stopped');
  }
  
  return {
    start,
    stop,
    processFile,
    scheduleFile,
    getStatus: () => ({
      running,
      watcherError,
      statePath: path.join(memoryDir, 'dispatch-state.json'),
      stateExists: fs.existsSync(path.join(memoryDir, 'dispatch-state.json')),
      legacySkippedCount: Object.keys(records).filter(k => records[k].status === 'legacy_skipped').length
    })
  };
}

module.exports = { createDispatcher };