// Isolated, disposable fixture test of current tools/server.js.
// Runs on a copy under the approved temp directory and port 55006.
// Does not read or write production business data, production audit log, or production services.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const EV = __dirname;
const PROD_PORT = 55005;
const FIX = path.join(os.tmpdir(), 'opencode', 'ai-company-isolated-fixture');
const log = [];
function out(s) { console.log(s); log.push(s); }

fs.rmSync(FIX, { recursive: true, force: true });
fs.mkdirSync(path.join(FIX, 'tools'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'public'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'departments'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'knowledge'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'audit'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'employees', 'task-dispatcher', 'inbox'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'employees', 'task-dispatcher', 'outbox'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'employees', 'task-dispatcher', 'memory'), { recursive: true });
fs.mkdirSync(path.join(FIX, 'employees', 'Fixture-Employee'), { recursive: true });

let src = fs.readFileSync(path.join(EV, '..', '..', '..', 'tools', 'server.js'), 'utf8');
let count = 0;
src = src.replace('const PORT = 55005;', () => { count++; return 'const PORT = 55006;'; });
if (count !== 1) throw new Error('Port substitution failed: ' + count);
fs.writeFileSync(path.join(FIX, 'tools', 'server.js'), src, 'utf8');
fs.writeFileSync(path.join(FIX, 'public', 'index.html'), '<!doctype html><title>fixture</title>', 'utf8');
fs.writeFileSync(path.join(FIX, 'departments', 'Executive.md'), '# Executive\n', 'utf8');
fs.writeFileSync(path.join(FIX, 'knowledge', 'KB-1.md'), '# KB\n', 'utf8');
fs.writeFileSync(path.join(FIX, 'employees', 'Fixture-Employee', 'profile.md'), '---\nname: Fixture Employee\nrole: Tester\ndepartment: Executive\nlevel: L3\n---\n\n# Fixture Employee\n', 'utf8');
fs.writeFileSync(path.join(FIX, 'employees', 'task-dispatcher', 'inbox', 'FIX-001.md'), `---
task_id: FIX-001
title: "Fixture Task One"
status: DRAFT
priority: LOW
department: Executive
assigned_to: Fixture-Employee
created_by: CEO
created_at: 2026-12-29T00:00:00.000Z
updated_at: 2026-12-29T00:00:00.000Z
requires_approval: true
approval_type: Compliance Officer + Owner
---

# Task Description

Disposable fixture task for audit.
`, 'utf8');
fs.writeFileSync(path.join(FIX, 'audit', 'events.jsonl'), '', 'utf8');

const children = new Map();
const logs = new Map();
function startServer(tag) {
  const child = spawn(process.execPath, ['tools/server.js'], { cwd: FIX, windowsHide: true });
  const buf = { out: '', err: '' };
  logs.set(tag, buf);
  child.stdout.on('data', d => { buf.out += d.toString(); });
  child.stderr.on('data', d => { buf.err += d.toString(); });
  child.on('exit', (code, sig) => { buf.exit = `code=${code} sig=${sig}`; });
  children.set(tag, child);
  return child;
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  await new Promise(resolve => {
    child.once('exit', resolve);
    try { child.kill(); } catch (e) { resolve(); }
    setTimeout(resolve, 3000);
  });
}
async function waitHealth(tag, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch('http://127.0.0.1:55006/api/health');
      if (r.ok) return await r.json();
    } catch (e) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Server did not become healthy; logs=' + JSON.stringify(logs.get(tag)));
}
async function req(label, method, urlPath, body) {
  const t0 = performance.now();
  const opts = { method };
  if (body !== undefined) { opts.headers = { 'Content-Type': 'application/json' }; opts.body = JSON.stringify(body); }
  const r = await fetch('http://127.0.0.1:55006' + urlPath, opts);
  const text = await r.text();
  const ms = (performance.now() - t0).toFixed(2);
  let short = text.replace(/\s+/g, ' ').slice(0, 260);
  out(`[${label}] ${method} ${urlPath} => HTTP ${r.status} (${ms} ms) ct=${r.headers.get('content-type')} body=${short}`);
  return { status: r.status, text, headers: r.headers };
}
function auditStats() {
  const p = path.join(FIX, 'audit', 'events.jsonl');
  const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/).filter(Boolean);
  let valid = 0, invalid = 0, hashFields = 0;
  const types = {};
  for (const l of lines) {
    try {
      const o = JSON.parse(l);
      valid++;
      types[o.event_type] = (types[o.event_type] || 0) + 1;
      if (o.hash || o.prev_hash) hashFields++;
    } catch (e) { invalid++; }
  }
  return { lines: lines.length, valid, invalid, hashFields, types };
}

(async () => {
  out('=== ISOLATED FIXTURE TEST of tools/server.js (copy at ' + FIX + ', port 55006) ===');
  out('production port 55005 untouched; port substitution count=' + count);
  out('timestamp_start=' + new Date().toISOString());

  // Run 1
  const c1 = startServer('run1');
  const health = await waitHealth('run1');
  out('health=' + JSON.stringify(health));
  await new Promise(r => setTimeout(r, 600));
  out('audit_after_startup=' + JSON.stringify(auditStats()));
  out('run1_stdout=' + JSON.stringify(logs.get('run1').out.trim()));

  await req('T1', 'GET', '/api/tasks');
  await req('T2', 'GET', '/api/tasks/FIX-001');
  await req('T3', 'GET', '/api/tasks/NO-SUCH-TASK');
  await req('T4', 'GET', '/api/tasks/..%2f..%2fserver.js');
  await req('T5', 'GET', '/api/employees');
  await req('T6', 'GET', '/api/departments');
  await req('T7', 'GET', '/api/knowledge');
  await req('T8', 'GET', '/api/approvals');
  await req('T9', 'POST', '/api/approvals/FIX-001', { decision: 'APPROVED' });
  await req('T10', 'GET', '/api/metrics/summary');

  // create task through POST
  const created = await req('T11', 'POST', '/api/tasks', {
    task_id: 'FIX-002', title: 'Fixture Task Two', description: 'created by isolated test',
    priority: 'MEDIUM', department: 'Executive', assigned_to: 'Fixture-Employee', requires_approval: true
  });
  await new Promise(r => setTimeout(r, 600));
  out('FIX-002_file_exists=' + fs.existsSync(path.join(FIX, 'employees', 'task-dispatcher', 'inbox', 'FIX-002.md')));
  out('audit_after_post=' + JSON.stringify(auditStats()));
  await req('T12', 'POST', '/api/tasks', { task_id: 'FIX-002', title: 'duplicate' });
  await req('T13', 'GET', '/api/tasks');

  // lifecycle on fixture task FIX-002: full valid chain then invalid transition
  const chain = ['ANALYZING', 'PENDING_APPROVAL', 'APPROVED', 'ASSIGNED', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'];
  for (const s of chain) await req('T14-' + s, 'PATCH', '/api/tasks/FIX-002', { status: s });
  await req('T14-invalid-transition', 'PATCH', '/api/tasks/FIX-002', { status: 'DRAFT' });
  await req('T15-invalid-status', 'PATCH', '/api/tasks/FIX-002', { status: 'BOGUS' });
  await req('T16-patch-not-found', 'PATCH', '/api/tasks/NOPE', { status: 'ANALYZING' });
  await req('T17-patch-no-body', 'PATCH', '/api/tasks/FIX-002', {});
  await req('T18-get-after-patch', 'GET', '/api/tasks/FIX-002');
  await req('T19-metrics-after-complete', 'GET', '/api/metrics/summary');
  await req('T20-audit', 'GET', '/api/audit');
  await req('T21-options', 'OPTIONS', '/api/tasks');
  out('audit_run1_final=' + JSON.stringify(auditStats()));
  out('run1_stdout_final=' + JSON.stringify(logs.get('run1').out.trim()));
  out('run1_stderr=' + JSON.stringify(logs.get('run1').err.trim()));

  // Restart test (default startup reprocesses all existing inbox files)
  const beforeRestart = auditStats();
  await stop(c1);
  const c2 = startServer('run2');
  await waitHealth('run2');
  await new Promise(r => setTimeout(r, 800));
  const afterRestart = auditStats();
  out('restart_auto_routed_before=' + (beforeRestart.types.task_auto_routed || 0) + ' after=' + (afterRestart.types.task_auto_routed || 0));
  out('restart_audit_before=' + JSON.stringify(beforeRestart) + ' after=' + JSON.stringify(afterRestart));
  out('run2_stdout=' + JSON.stringify(logs.get('run2').out.trim()));
  const inboxFiles = fs.readdirSync(path.join(FIX, 'employees', 'task-dispatcher', 'inbox')).filter(f => f.endsWith('.md')).length;
  out('inbox_md_files_on_restart=' + inboxFiles);
  await req('T22-metrics-after-restart', 'GET', '/api/metrics/summary');

  // Malformed audit JSON line effect (isolated copy only)
  await stop(c2);
  fs.appendFileSync(path.join(FIX, 'audit', 'events.jsonl'), '{"id":"evt_bad","timestamp":"2026-12-29T00:00:00Z","event_type":"bad_path","resource":"E:\\MyCompany\\AI-Company\\inbox\\bad.md"}\n', 'utf8');
  out('audit_after_inject_bad_json=' + JSON.stringify(auditStats()));
  const c3 = startServer('run3');
  await waitHealth('run3');
  await new Promise(r => setTimeout(r, 600));
  await req('T23-metrics-with-bad-json', 'GET', '/api/metrics/summary');
  await req('T24-audit-with-bad-json', 'GET', '/api/audit');
  out('run3_stdout=' + JSON.stringify(logs.get('run3').out.trim()));
  out('run3_stderr=' + JSON.stringify(logs.get('run3').err.trim()));
  await stop(c3);

  out('timestamp_end=' + new Date().toISOString());
  fs.writeFileSync(path.join(EV, '40-isolated-fixture-tests.txt'), log.join('\n') + '\n', 'utf8');
  // Preserve fixture artifacts as evidence
  for (const [tag, buf] of logs) {
    fs.writeFileSync(path.join(EV, '40-fixture-' + tag + '-stdout.txt'), buf.out, 'utf8');
    fs.writeFileSync(path.join(EV, '40-fixture-' + tag + '-stderr.txt'), buf.err, 'utf8');
  }
  fs.copyFileSync(path.join(FIX, 'audit', 'events.jsonl'), path.join(EV, '40-fixture-events.jsonl'));
  fs.rmSync(FIX, { recursive: true, force: true });
  out('fixture_cleaned_up=true');
})().catch(err => {
  console.error('FIXTURE_TEST_ERROR', err && err.stack || err);
  for (const [tag, c] of children) { try { c.kill(); } catch (e) {} }
  process.exitCode = 1;
});
