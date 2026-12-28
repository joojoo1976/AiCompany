const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const TASKS_DIR = path.join(ROOT, 'employees', 'task-dispatcher');
const INBOX = path.join(TASKS_DIR, 'inbox');
const OUTBOX = path.join(TASKS_DIR, 'outbox');
const MEMORY = path.join(TASKS_DIR, 'memory');
const AUDIT = path.join(ROOT, 'audit');
const EMPLOYEES = path.join(ROOT, 'employees');
const DEPARTMENTS = path.join(ROOT, 'departments');
const KNOWLEDGE = path.join(ROOT, 'knowledge');
const PORT = 55005;

const MIME = {
  '.html':'text/html; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.js':'application/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.md':'text/markdown; charset=utf-8',
  '.png':'image/png',
  '.jpg':'image/jpeg',
  '.svg':'image/svg+xml',
  '.csv':'text/csv; charset=utf-8'
};

function ensureDirs() {
  for (const d of [INBOX, OUTBOX, MEMORY, path.join(AUDIT)]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
}
ensureDirs();

// --- Automatic Task Routing Watcher (C5) ---
const watchedInbox = new Set();

function processInboxFile(fullPath, fileName) {
  const cleanId = fileName.replace(/\.md$/, '');
  if (watchedInbox.has(cleanId)) return; // idempotency
  watchedInbox.add(cleanId);

  try {
    const t = readTaskFile(fullPath);
    if (!t.meta || !t.meta.task_id) return;

    // Log routing event
    const evt = {
      id: 'evt_' + Date.now(),
      timestamp: new Date().toISOString(),
      event_type: 'task_auto_routed',
      actor: 'Automatic Task Routing Watcher',
      resource: 'inbox/' + fileName,
      details: { task_id: t.meta.task_id, title: t.meta.title, department: t.meta.department },
      security_review: 'N/A',
      owner_review_status: 'auto_routed'
    };
    try { fs.appendFileSync(path.join(AUDIT, 'events.jsonl'), JSON.stringify(evt) + '\n', 'utf-8'); } catch(e) {}

    console.log('[AUTO-ROUTER] Routed task:', t.meta.task_id, '->', t.meta.department);
  } catch(e) {
    console.error('[AUTO-ROUTER] Error processing', fileName, e.message);
  }
}

// Start watcher if inbox exists
try {
  if (fs.existsSync(INBOX)) {
    const watcher = fs.watch(INBOX, { recursive: false }, (eventType, filename) => {
      if (eventType === 'rename' || eventType === 'change') {
        if (filename && filename.endsWith('.md')) {
          const full = path.join(INBOX, filename);
          processInboxFile(full, filename);
        }
      }
    });
    // Process any existing files already in inbox
    for (const f of fs.readdirSync(INBOX)) {
      if (f.endsWith('.md')) {
        processInboxFile(path.join(INBOX, f), f);
      }
    }
    console.log('[AUTO-ROUTER] Watching inbox:', INBOX);
  }
} catch(e) {
  console.error('[AUTO-ROUTER] Watcher setup failed:', e.message);
}

function isSafePath(filePath, baseDir) {
  const resolvedPath = path.resolve(filePath);
  const resolvedBase = path.resolve(baseDir);
  return resolvedPath.startsWith(resolvedBase);
}

function send(res, code, data, contentType='application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': contentType, 'Access-Control-Allow-Origin': '*' });
  res.end(typeof data === 'string' ? data : JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e6) reject(new Error('too large')); });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch(e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function slugify(s) {
  return String(s || 'task').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40) || 'task';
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
  } catch(e) {}
  return results;
}

function listMdFiles(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
      const full = path.join(dir, f);
      const stat = fs.statSync(full);
      return { name: f, path: full, size: stat.size, mtime: stat.mtime.toISOString() };
    });
  } catch(e) { return []; }
}

function readTaskFile(fullPath) {
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { raw, meta: {}, body: raw };
  const meta = {};
  m[1].split('\n').forEach(line => {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      let v = line.slice(idx+1).trim();
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1,-1);
      meta[k] = v;
    }
  });
  return { raw, meta, body: m[2] };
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
  return `---
task_id: ${id}
title: "${(task.title||'Untitled Task').replace(/"/g,'\\"')}"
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

${task.description || ''}

## Subtasks

${(task.subtasks || []).map((s,i) => `${i+1}. ${s}`).join('\n') || '1. To be decomposed by Task Dispatcher.'}

## Execution Log

- [ ] Draft completed
- [ ] Review passed
- [ ] Approved (if required)
- [ ] Completed

## Output

(Results will be stored in outbox/${id}-Final-Approved.md)
`;
}

// Task Lifecycle Transition Guards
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

function canTransition(current, next) {
  if (current === next) return true;
  return TRANSITIONS[current] && TRANSITIONS[current].includes(next);
}

function safeTaskPath(dir, id) {
  // Strict sanitization: alphanumeric and dashes only
  const cleanId = String(id || '').replace(/[^a-zA-Z0-9-]/g, '');
  const fileName = cleanId.endsWith('.md') ? cleanId : cleanId + '.md';
  const full = path.join(dir, fileName);
  // Double-check with isSafePath logic
  if (!isSafePath(full, dir)) throw new Error('Path traversal detected');
  return { full, cleanId };
}

function handleApi(req, res, pathname) {
  if (req.method === 'OPTIONS') { res.writeHead(204, {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type'}); res.end(); return true; }

  if (pathname === '/api/health' && req.method === 'GET') {
    send(res, 200, { status: 'ok', service: 'AI Company Command Center', port: PORT, timestamp: new Date().toISOString() });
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
          // Metadata extraction from profile.md (Phase, Role, etc. found in YAML or frontmatter)
          const metaMatch = content.match(/^---\n([\s\S]*?)\n---/m);
          const meta = {};
          if (metaMatch) {
            metaMatch[1].split('\n').forEach(line => {
              const idx = line.indexOf(':');
              if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx+1).trim();
            });
          }
          list.push({ id: d, name: nameMatch ? nameMatch[1].trim() : d, hasProfile: true, ...meta });
      }
    } catch(e) {}
    send(res, 200, { count: list.length, employees: list });
    return true;
  }

  if (pathname === '/api/departments' && req.method === 'GET') {
    const list = [];
    try {
      for (const f of fs.readdirSync(DEPARTMENTS)) {
        if (f.endsWith('.md')) list.push({ id: f.replace('.md',''), name: f.replace('.md','') });
      }
    } catch(e) {}
    send(res, 200, { count: list.length, departments: list });
    return true;
  }

  if (pathname === '/api/tasks' && req.method === 'GET') {
    const tasks = [];
    for (const dir of [INBOX, OUTBOX]) {
      const label = dir === INBOX ? 'inbox' : 'outbox';
      for (const f of listMdFiles(dir)) {
        const t = readTaskFile(f.path);
        tasks.push({ file: f.name, location: label, mtime: f.mtime, ...t.meta, body: (t.body||'').slice(0,500) });
      }
    }
    tasks.sort((a,b) => new Date(b.mtime||0) - new Date(a.mtime||0));
    send(res, 200, { count: tasks.length, tasks });
    return true;
  }

  if (pathname === '/api/metrics/summary' && req.method === 'GET') {
    let evts = [];
    try {
      if (fs.existsSync(path.join(AUDIT, 'events.jsonl'))) {
        evts = fs.readFileSync(path.join(AUDIT, 'events.jsonl'), 'utf-8').split('\n').filter(Boolean).map(JSON.parse);
      }
    } catch(e) { console.error('Metrics error:', e); }
    const tasks = evts.filter(e => e.event_type === 'task_created').length;
    const completed = evts.filter(e => e.event_type === 'task_status_updated' && e.details && e.details.status === 'COMPLETED').length;
    const vetoes = evts.filter(e => e.event_type === 'compliance_veto' || e.event_type === 'security_veto').length;
    send(res, 200, { tasks, completed, vetoes });
    return true;
  }

  if (pathname === '/api/tasks' && req.method === 'POST') {
    parseBody(req).then(body => {
      const rawId = body.task_id || ('TASK-' + Date.now());
      let idInfo;
      try {
        idInfo = safeTaskPath(INBOX, rawId);
      } catch(e) {
        send(res, 400, { error: 'Invalid task ID' });
        return;
      }
      const { full: fullPath, cleanId: id } = idInfo;
      const fileName = id.endsWith('.md') ? id : id + '.md';
      if (fs.existsSync(fullPath)) {
        send(res, 409, { error: 'Task already exists', task_id: id });
        return;
      }
      const md = buildTaskMarkdown({ ...body, task_id: id });
      fs.writeFileSync(fullPath, md, 'utf-8');
      try {
        const evt = { id: 'evt_' + Date.now(), timestamp: new Date().toISOString(), event_type: 'task_created', actor: 'CEO', resource: 'inbox/' + fileName, details: { task_id: id, title: body.title, priority: body.priority }, security_review: 'N/A', owner_review_status: 'created' };
        fs.appendFileSync(path.join(AUDIT, 'events.jsonl'), JSON.stringify(evt) + '\n', 'utf-8');
      } catch(e) {}
      send(res, 201, { success: true, task_id: id, file: fileName, path: 'inbox/' + fileName });
    }).catch(e => send(res, 400, { error: e.message }));
    return true;
  }

  const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
  if (taskMatch && req.method === 'GET') {
    const id = decodeURIComponent(taskMatch[1]);
    try {
      const { full, cleanId } = safeTaskPath(INBOX, id);
      const outFull = path.join(OUTBOX, cleanId.endsWith('.md') ? cleanId : cleanId + '.md');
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
    } catch(e) {}
    send(res, 404, { error: 'Task not found', task_id: id });
    return true;
  }

  if (taskMatch && req.method === 'PATCH') {
    const id = decodeURIComponent(taskMatch[1]);
    parseBody(req).then(body => {
      const newStatus = body.status;
      if (newStatus && !VALID_STATUSES.includes(newStatus)) {
        send(res, 400, { error: 'Invalid status', allowed: VALID_STATUSES });
        return;
      }

      let inPath, outPath;
      try {
        inPath = safeTaskPath(INBOX, id).full;
        outPath = safeTaskPath(OUTBOX, id).full;
      } catch(e) {
        send(res, 400, { error: 'Invalid path' });
        return;
      }

      let found = false;
      for (const fullPath of [inPath, outPath]) {
        if (fs.existsSync(fullPath)) {
          const t = readTaskFile(fullPath);
          const currentStatus = t.meta.status || 'DRAFT';
          const statusToSet = newStatus || currentStatus;

          if (newStatus && !canTransition(currentStatus, newStatus)) {
            send(res, 400, { error: `Invalid transition from ${currentStatus} to ${newStatus}` });
            return;
          }

          const updated = t.raw.replace(/^status:\s*.+$/m, 'status: ' + statusToSet)
            .replace(/^updated_at:\s*.+$/m, 'updated_at: ' + new Date().toISOString());
          fs.writeFileSync(fullPath, updated, 'utf-8');
          found = true;
          try {
            const dirLabel = fullPath.includes('inbox') ? 'inbox' : 'outbox';
            const evt = { id: 'evt_' + Date.now(), timestamp: new Date().toISOString(), event_type: 'task_status_updated', actor: 'CEO', resource: dirLabel + '/' + path.basename(fullPath), details: { task_id: id, new_status: statusToSet }, security_review: 'N/A', owner_review_status: 'updated' };
            fs.appendFileSync(path.join(AUDIT, 'events.jsonl'), JSON.stringify(evt) + '\n', 'utf-8');
          } catch(e) { console.error('Audit log write error:', e.message); }
          send(res, 200, { success: true, task_id: id, status: statusToSet });
          break;
        }
      }
      if (!found) send(res, 404, { error: 'Task not found', task_id: id });
    }).catch(e => send(res, 400, { error: e.message }));
    return true;
  }

  if (pathname === '/api/audit' && req.method === 'GET') {
    try {
      const lines = fs.readFileSync(path.join(AUDIT, 'events.jsonl'), 'utf-8').trim().split('\n').filter(Boolean);
      const events = lines.map(l => { try { return JSON.parse(l); } catch(e){ return { raw: l }; } });
      send(res, 200, { count: events.length, events: events.reverse() });
    } catch(e) { send(res, 200, { count: 0, events: [] }); }
    return true;
  }

  if (pathname === '/api/approvals' && req.method === 'GET') {
    const approvals = [];
    for (const dir of [INBOX, OUTBOX]) {
      for (const f of listMdFiles(dir)) {
        const t = readTaskFile(f.path);
        if (t.meta.requires_approval === 'true') {
          approvals.push({ file: f.name, location: dir===INBOX?'inbox':'outbox', status: t.meta.status, ...t.meta });
        }
      }
    }
    send(res, 200, { count: approvals.length, approvals });
    return true;
  }

  if (pathname === '/api/knowledge' && req.method === 'GET') {
    try {
      const files = listMdFiles(KNOWLEDGE);
      const content = files.map(f => { const t = readTaskFile(f.path); return { ...t.meta, body: t.body, file: f.name }; });
      send(res, 200, { count: content.length, knowledge: content });
    } catch(e) { send(res, 500, { error: 'Knowledge base access failed' }); }
    return true;
  }

  return false;
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  if (pathname.startsWith('/api/')) {
    if (handleApi(req, res, pathname)) return;
    send(res, 404, { error: 'Not found', path: pathname });
    return;
  }

  let filePath = path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname);
  if (!isSafePath(filePath, PUBLIC)) { send(res, 403, 'Forbidden', 'text/plain'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { send(res, 404, 'Not Found', 'text/plain'); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AI Company Command Center running at http://localhost:${PORT}/`);
  console.log(`Root: ${ROOT}`);
  console.log(`Inbox: ${INBOX}`);
  console.log(`Outbox: ${OUTBOX}`);
});

server.on('error', (e) => {
  console.error('Server error:', e.message);
  process.exit(1);
});
