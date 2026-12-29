'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const {
  ensureChain,
  appendAuditEvent,
  verifyChain,
  readChainEvents
} = require('./lib/audit-chain');
const {
  readTaskFile,
  updateTaskFrontmatter,
  canTransition,
  VALID_STATUSES,
  safeTaskPath,
  isValidStrictTaskId,
  normalizeTaskId,
  isSafePath,
  buildTaskMarkdown
} = require('./lib/task-store');
const { collectMetrics, parseJsonLines } = require('./lib/metrics');
const { createDispatcher } = require('./lib/dispatcher');

const ROOT = path.resolve(process.env.AI_COMPANY_ROOT || path.join(__dirname, '..'));
const PUBLIC = path.join(ROOT, 'public');
const TASKS_DIR = path.join(ROOT, 'employees', 'task-dispatcher');
const INBOX = path.join(TASKS_DIR, 'inbox');
const OUTBOX = path.join(TASKS_DIR, 'outbox');
const MEMORY = path.join(TASKS_DIR, 'memory');
const AUDIT = path.join(ROOT, 'audit');
const EMPLOYEES = path.join(ROOT, 'employees');
const DEPARTMENTS = path.join(ROOT, 'departments');
const KNOWLEDGE = path.join(ROOT, 'knowledge');
const PORT = Number(process.env.AI_COMPANY_PORT || 55005);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.csv': 'text/csv; charset=utf-8'
};

function ensureDirs() {
  for (const d of [INBOX, OUTBOX, MEMORY, AUDIT]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
}
ensureDirs();

let dispatcher = null;
let dispatcherStartError = null;
let auditChainStartupError = null;

try {
  ensureChain(AUDIT);
} catch (error) {
  auditChainStartupError = error.message;
  console.error('[AUDIT-CHAIN] Initialization error:', error.message);
}

try {
  dispatcher = createDispatcher({ root: ROOT });
  dispatcher.start();
} catch (error) {
  dispatcherStartError = error.message;
  console.error('[DISPATCHER] Initialization error:', error.message);
}

function send(res, code, data, contentType = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
  res.end(typeof data === 'string' ? data : JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let rejected = false;
    req.on('data', c => {
      if (rejected) return;
      body += c;
      if (body.length > 1e6) {
        rejected = true;
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (rejected) return;
      try { resolve(body ? JSON.parse(body) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function recursiveScanProfiles(dir) {
  const results = [];
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...recursiveScanProfiles(full));
      } else if (entry.name === 'profile.md') {
        results.push(full);
      }
    }
  } catch (e) { /* empty or unreadable employee tree */ }
  return results;
}

function listMdFiles(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
      const full = path.join(dir, f);
      const stat = fs.statSync(full);
      return { name: f, path: full, size: stat.size, mtime: stat.mtime.toISOString() };
    });
  } catch (e) { return []; }
}

function readDepartmentList() {
  try {
    return fs.readdirSync(DEPARTMENTS)
      .filter(f => f.toLowerCase().endsWith('.md'))
      .map(f => f.slice(0, -3));
  } catch (e) { return []; }
}

function readEmployeeNames() {
  const names = new Set(['Task Dispatcher']);
  for (const full of recursiveScanProfiles(EMPLOYEES)) {
    try {
      const content = fs.readFileSync(full, 'utf8');
      const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (match) {
        const nameMatch = match[1].match(/^name:\s*(.+)$/m);
        if (nameMatch && nameMatch[1].trim()) names.add(nameMatch[1].trim());
      }
    } catch (e) { /* skip unreadable profile */ }
  }
  return names;
}

function createAuditEvent(fields) {
  return appendAuditEvent(AUDIT, fields);
}

function handleApi(req, res, pathname) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return true;
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    let chainStatus = { initialized: false, valid: false };
    try {
      const v = verifyChain(AUDIT);
      chainStatus = { initialized: Boolean(v.initialized), valid: Boolean(v.valid) };
    } catch (e) { chainStatus = { initialized: false, valid: false, error: e.message }; }
    send(res, 200, {
      status: 'ok',
      service: 'AI Company Command Center',
      port: PORT,
      pid: process.pid,
      timestamp: new Date().toISOString(),
      audit_chain: chainStatus,
      dispatcher: {
        running: Boolean(dispatcher && dispatcher.getStatus().running),
        error: dispatcherStartError || auditChainStartupError || null
      }
    });
    return true;
  }

  if (pathname === '/api/employees' && req.method === 'GET') {
    const list = [];
    try {
      const profileFiles = recursiveScanProfiles(EMPLOYEES);
      for (const full of profileFiles) {
        const d = path.dirname(full).replace(EMPLOYEES + path.sep, '');
        if (!fs.existsSync(full)) continue;
        const content = fs.readFileSync(full, 'utf-8');
        const nameMatch = content.match(/^#\s*(.+)/m);
        const metaMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/m);
        const meta = {};
        if (metaMatch) {
          metaMatch[1].split(/\r?\n/).forEach(line => {
            const idx = line.indexOf(':');
            if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
          });
        }
        list.push({ id: d, name: nameMatch ? nameMatch[1].trim() : d, hasProfile: true, ...meta });
      }
    } catch (e) { /* preserve empty response on filesystem error */ }
    send(res, 200, { count: list.length, employees: list });
    return true;
  }

  if (pathname === '/api/departments' && req.method === 'GET') {
    const list = readDepartmentList().map(name => ({ id: name, name }));
    send(res, 200, { count: list.length, departments: list });
    return true;
  }

  if (pathname === '/api/tasks' && req.method === 'GET') {
    const tasks = [];
    for (const dir of [INBOX, OUTBOX]) {
      const label = dir === INBOX ? 'inbox' : 'outbox';
      for (const f of listMdFiles(dir)) {
        const t = readTaskFile(f.path);
        tasks.push({ file: f.name, location: label, mtime: f.mtime, ...t.meta, body: (t.body || '').slice(0, 500) });
      }
    }
    tasks.sort((a, b) => new Date(b.mtime || 0) - new Date(a.mtime || 0));
    send(res, 200, { count: tasks.length, tasks });
    return true;
  }

  if (pathname === '/api/metrics/summary' && req.method === 'GET') {
    try {
      const metrics = collectMetrics({ root: ROOT });
      send(res, 200, metrics);
    } catch (error) {
      console.error('Metrics error:', error.message);
      send(res, 500, { error: 'Metrics computation failed', message: error.message });
    }
    return true;
  }

  if (pathname === '/api/tasks' && req.method === 'POST') {
    parseBody(req).then(body => {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        send(res, 400, { error: 'JSON object body required' });
        return;
      }
      const rawId = body.task_id || ('TASK-' + Date.now());
      const normalizedId = normalizeTaskId(rawId);
      if (!isValidStrictTaskId(normalizedId)) {
        send(res, 400, { error: 'Invalid task ID' });
        return;
      }
      let idInfo;
      try {
        idInfo = safeTaskPath(INBOX, normalizedId);
      } catch (e) {
        send(res, 400, { error: 'Invalid task ID' });
        return;
      }
      const { full: fullPath, cleanId: id, fileName } = idInfo;
      if (fs.existsSync(fullPath)) {
        send(res, 409, { error: 'Task already exists', task_id: id });
        return;
      }

      const department = body.department || 'Executive';
      const departments = readDepartmentList();
      if (!departments.includes(department)) {
        send(res, 400, { error: 'Invalid department', allowed: departments });
        return;
      }
      const assignedTo = body.assigned_to || 'Task Dispatcher';
      if (typeof assignedTo !== 'string' || !readEmployeeNames().has(assignedTo)) {
        send(res, 400, { error: 'Invalid assignee' });
        return;
      }
      if (body.status !== undefined && body.status !== 'DRAFT') {
        send(res, 400, { error: 'New tasks must start in DRAFT status' });
        return;
      }

      const md = buildTaskMarkdown({
        ...body,
        task_id: id,
        status: 'DRAFT',
        department,
        assigned_to: assignedTo
      });
      fs.writeFileSync(fullPath, md, 'utf-8');
      try {
        createAuditEvent({
          id: 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10),
          timestamp: new Date().toISOString(),
          event_type: 'task_created',
          actor: 'CEO',
          resource: 'inbox/' + fileName,
          details: {
            task_id: id,
            title: body.title,
            priority: body.priority,
            department,
            assigned_to: assignedTo
          },
          security_review: 'N/A',
          owner_review_status: 'created'
        });
      } catch (auditError) {
        try { fs.unlinkSync(fullPath); } catch (_) { /* best-effort rollback */ }
        console.error('Audit log write error:', auditError.message);
        send(res, 500, { error: 'Audit log write failed; task creation rolled back' });
        return;
      }
      send(res, 201, { success: true, task_id: id, file: fileName, path: 'inbox/' + fileName });
    }).catch(e => send(res, 400, { error: e.message }));
    return true;
  }

  const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
  if (taskMatch && req.method === 'GET') {
    const id = decodeURIComponent(taskMatch[1]);
    if (!isValidStrictTaskId(normalizeTaskId(id))) {
      send(res, 400, { error: 'Invalid task ID' });
      return true;
    }
    try {
      const { full, cleanId } = safeTaskPath(INBOX, id);
      const outName = cleanId + '.md';
      const outFull = path.join(OUTBOX, outName);
      if (fs.existsSync(full)) {
        const t = readTaskFile(full);
        send(res, 200, { file: path.basename(full), location: 'inbox', ...t.meta, body: t.body, raw: t.raw });
        return true;
      }
      if (fs.existsSync(outFull)) {
        const t = readTaskFile(outFull);
        send(res, 200, { file: path.basename(outFull), location: 'outbox', ...t.meta, body: t.body, raw: t.raw });
        return true;
      }
    } catch (e) { /* fall through to 404 */ }
    send(res, 404, { error: 'Task not found', task_id: id });
    return true;
  }

  if (taskMatch && req.method === 'PATCH') {
    const id = decodeURIComponent(taskMatch[1]);
    if (!isValidStrictTaskId(normalizeTaskId(id))) {
      send(res, 400, { error: 'Invalid task ID' });
      return true;
    }
    parseBody(req).then(body => {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        send(res, 400, { error: 'JSON object body required' });
        return;
      }
      const newStatus = body.status;
      if (typeof newStatus !== 'string' || !newStatus) {
        send(res, 400, { error: 'Status is required', allowed: VALID_STATUSES });
        return;
      }
      if (!VALID_STATUSES.includes(newStatus)) {
        send(res, 400, { error: 'Invalid status', allowed: VALID_STATUSES });
        return;
      }

      let inPath, outPath;
      try {
        inPath = safeTaskPath(INBOX, id).full;
        outPath = safeTaskPath(OUTBOX, id).full;
      } catch (e) {
        send(res, 400, { error: 'Invalid path' });
        return;
      }

      let found = false;
      for (const fullPath of [inPath, outPath]) {
        if (!fs.existsSync(fullPath)) continue;
        const t = readTaskFile(fullPath);
        const currentStatus = t.meta.status || 'DRAFT';
        if (currentStatus === newStatus) {
          send(res, 200, { success: true, task_id: id, status: newStatus, unchanged: true });
          return;
        }
        if (!canTransition(currentStatus, newStatus)) {
          send(res, 400, { error: `Invalid transition from ${currentStatus} to ${newStatus}` });
          return;
        }
        const now = new Date().toISOString();
        const updated = updateTaskFrontmatter(t.raw, { status: newStatus, updated_at: now });
        fs.writeFileSync(fullPath, updated, 'utf-8');
        try {
          createAuditEvent({
            id: 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10),
            timestamp: now,
            event_type: 'task_status_updated',
            actor: 'CEO',
            resource: (fullPath === inPath ? 'inbox/' : 'outbox/') + path.basename(fullPath),
            details: { task_id: id, previous_status: currentStatus, new_status: newStatus },
            security_review: 'N/A',
            owner_review_status: 'updated'
          });
        } catch (auditError) {
          try { fs.writeFileSync(fullPath, t.raw, 'utf-8'); } catch (_) { /* best-effort rollback */ }
          console.error('Audit log write error:', auditError.message);
          send(res, 500, { error: 'Audit log write failed; status update rolled back' });
          return;
        }
        found = true;
        send(res, 200, { success: true, task_id: id, status: newStatus });
        return;
      }
      if (!found) send(res, 404, { error: 'Task not found', task_id: id });
    }).catch(e => send(res, 400, { error: e.message }));
    return true;
  }

  if (pathname === '/api/audit' && req.method === 'GET') {
    try {
      const legacy = parseJsonLines(path.join(AUDIT, 'events.jsonl'), 'legacy');
      const chainEvents = readChainEvents(AUDIT);
      const merged = [...legacy.validEvents, ...chainEvents];
      const verification = verifyChain(AUDIT);
      send(res, 200, {
        count: merged.length,
        events: merged.reverse(),
        legacy_count: legacy.validEvents.length,
        chain_count: chainEvents.length,
        legacy: {
          lines_total: legacy.linesTotal,
          valid_events: legacy.validEvents.length,
          malformed_lines: legacy.parseErrors,
          duplicate_event_ids: legacy.duplicateEventIds
        },
        chain: {
          initialized: verification.initialized,
          valid: verification.valid,
          eventCount: verification.eventCount,
          tail: verification.tail || null,
          errors: verification.errors
        }
      });
    } catch (error) {
      send(res, 500, { error: 'Audit log read failed', message: error.message });
    }
    return true;
  }

  if (pathname === '/api/audit/verify' && req.method === 'GET') {
    try {
      const verification = verifyChain(AUDIT);
      send(res, 200, verification);
    } catch (error) {
      send(res, 500, { valid: false, error: error.message });
    }
    return true;
  }

  if (pathname === '/api/dispatch/status' && req.method === 'GET') {
    if (!dispatcher) {
      send(res, 200, { running: false, error: dispatcherStartError, stateExists: false });
      return true;
    }
    const status = dispatcher.getStatus();
    status.error = dispatcherStartError;
    send(res, 200, status);
    return true;
  }

  if (pathname === '/api/approvals' && req.method === 'GET') {
    const approvals = [];
    for (const dir of [INBOX, OUTBOX]) {
      for (const f of listMdFiles(dir)) {
        const t = readTaskFile(f.path);
        if (t.meta.requires_approval === 'true') {
          approvals.push({ file: f.name, location: dir === INBOX ? 'inbox' : 'outbox', status: t.meta.status, ...t.meta });
        }
      }
    }
    send(res, 200, { count: approvals.length, approvals });
    return true;
  }

  if (pathname.match(/^\/api\/approvals\/[^/]+$/) && req.method === 'POST') {
    const approvalMatch = pathname.match(/^\/api\/approvals\/([^/]+)$/);
    const id = decodeURIComponent(approvalMatch[1]);
    if (!isValidStrictTaskId(normalizeTaskId(id))) {
      send(res, 400, { error: 'Invalid task ID' });
      return true;
    }
    parseBody(req).then(body => {
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        send(res, 400, { error: 'JSON object body required' });
        return;
      }
      const decision = String(body.decision || '').toUpperCase();
      if (!['APPROVED', 'VETOED', 'REVISE'].includes(decision)) {
        send(res, 400, { error: 'Invalid decision', allowed: ['APPROVED', 'VETOED', 'REVISE'] });
        return;
      }
      let inPath, outPath, foundPath, t;
      try {
        inPath = safeTaskPath(INBOX, id).full;
        outPath = safeTaskPath(OUTBOX, id).full;
      } catch (e) {
        send(res, 400, { error: 'Invalid path' });
        return;
      }
      for (const fullPath of [inPath, outPath]) {
        if (!fs.existsSync(fullPath)) continue;
        t = readTaskFile(fullPath);
        foundPath = fullPath;
        break;
      }
      if (!foundPath || !t) {
        send(res, 404, { error: 'Task not found', task_id: id });
        return;
      }
      const currentStatus = t.meta.status || 'DRAFT';
      if (t.meta.requires_approval !== 'true' && t.meta.requires_approval !== true) {
        send(res, 400, { error: 'Task does not require approval', task_id: id });
        return;
      }
      let newStatus;
      if (decision === 'APPROVED') {
        if (canTransition(currentStatus, 'ASSIGNED')) newStatus = 'ASSIGNED';
        else if (canTransition(currentStatus, 'APPROVED')) newStatus = 'APPROVED';
        else {
          send(res, 400, { error: 'Cannot approve from ' + currentStatus, task_id: id });
          return;
        }
      } else if (decision === 'VETOED') {
        if (!canTransition(currentStatus, 'VETOED')) {
          send(res, 400, { error: 'Cannot veto from ' + currentStatus, task_id: id });
          return;
        }
        newStatus = 'VETOED';
      } else { // REVISE
        if (canTransition(currentStatus, 'REVIEW')) newStatus = 'REVIEW';
        else if (canTransition(currentStatus, 'IN_PROGRESS')) newStatus = 'IN_PROGRESS';
        else {
          send(res, 400, { error: 'Cannot revise from ' + currentStatus, task_id: id });
          return;
        }
      }
      const now = new Date().toISOString();
      const updated = updateTaskFrontmatter(t.raw, { status: newStatus, updated_at: now });
      fs.writeFileSync(foundPath, updated, 'utf-8');
      if (decision === 'APPROVED' && foundPath === inPath) {
        const outName = path.basename(foundPath);
        const outFull = path.join(OUTBOX, outName);
        fs.renameSync(foundPath, outFull);
      }
      const resourceLocation = (decision === 'APPROVED' && foundPath === inPath) ? 'outbox/' : (foundPath === inPath ? 'inbox/' : 'outbox/');
      try {
        createAuditEvent({
          id: 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10),
          timestamp: now,
          event_type: 'task_status_updated',
          actor: 'CEO',
          resource: resourceLocation + path.basename(foundPath),
          details: { task_id: id, previous_status: currentStatus, new_status: newStatus, decision },
          security_review: 'N/A',
          owner_review_status: 'updated'
        });
      } catch (auditError) {
        try { fs.writeFileSync(foundPath, t.raw, 'utf-8'); } catch (_) { /* best-effort rollback */ }
        console.error('Audit log write error:', auditError.message);
        send(res, 500, { error: 'Audit log write failed; approval rolled back' });
        return;
      }
      send(res, 200, { success: true, task_id: id, status: newStatus, decision });
    }).catch(e => send(res, 400, { error: e.message }));
    return true;
  }

  if (pathname === '/api/knowledge' && req.method === 'GET') {
    try {
      const files = listMdFiles(KNOWLEDGE);
      const content = files.map(f => {
        const t = readTaskFile(f.path);
        return { ...t.meta, body: t.body, file: f.name };
      });
      send(res, 200, { count: content.length, knowledge: content });
    } catch (e) { send(res, 500, { error: 'Knowledge base access failed' }); }
    return true;
  }

  return false;
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  let pathname;
  try {
    pathname = decodeURIComponent(parsed.pathname || '/');
  } catch (e) {
    send(res, 400, 'Bad Request', 'text/plain');
    return;
  }

  if (pathname.startsWith('/api/')) {
    if (handleApi(req, res, pathname)) return;
    send(res, 404, { error: 'Not found', path: pathname });
    return;
  }

  let relative;
  if (pathname === '/' || pathname === '') relative = 'index.html';
  else if (pathname === '/company-office' || pathname === '/company-office/') relative = 'company-office.html';
  else relative = pathname.replace(/^\/+/, '');

  const filePath = path.join(PUBLIC, relative);
  if (!isSafePath(filePath, PUBLIC) || relative.includes('\0')) {
    send(res, 403, 'Forbidden', 'text/plain');
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) { send(res, 404, 'Not Found', 'text/plain'); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AI Company Command Center running at http://127.0.0.1:${PORT}/`);
  console.log(`Root: ${ROOT}`);
  console.log(`Inbox: ${INBOX}`);
  console.log(`Outbox: ${OUTBOX}`);
  console.log(`Audit chain: ${auditChainStartupError ? 'ERROR ' + auditChainStartupError : 'initialized'}`);
  console.log(`Dispatcher: ${dispatcherStartError ? 'ERROR ' + dispatcherStartError : 'running'}`);
});

server.on('error', (e) => {
  console.error('Server error:', e.message);
  if (dispatcher) dispatcher.stop();
  process.exit(1);
});

function shutdown() {
  if (dispatcher) dispatcher.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
