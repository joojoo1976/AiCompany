'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const SERVER = path.resolve(__dirname, '..', 'tools', 'server.js');
const VERIFIER = path.resolve(__dirname, '..', 'tools', 'verify-audit-chain.js');

function sha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function taskFile({ id, status = 'DRAFT', department = 'Executive', assigned = 'Task Dispatcher', creator = 'CEO', approval = false }) {
  return `---
task_id: ${id}
title: "Task ${id}"
status: ${status}
priority: MEDIUM
department: ${department}
assigned_to: ${assigned}
created_by: ${creator}
created_at: 2026-12-20T10:00:00.000Z
updated_at: 2026-12-20T10:00:00.000Z
requires_approval: ${approval}
approval_type: ${approval ? 'Compliance Officer + Owner' : 'None'}
---

# Task Description

Fixture task ${id}
`;
}

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-company-integration-'));
  for (const dir of [
    'audit',
    'departments',
    'employees/task-dispatcher/inbox',
    'employees/task-dispatcher/outbox',
    'employees/task-dispatcher/memory',
    'employees/CEO',
    'knowledge',
    'public'
  ]) fs.mkdirSync(path.join(root, dir), { recursive: true });

  fs.writeFileSync(path.join(root, 'departments', 'Executive.md'), '# Executive\n', 'utf8');
  fs.writeFileSync(path.join(root, 'departments', 'Technology.md'), '# Technology\n', 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'profile.md'), '---\nname: Task Dispatcher\nrole: Routing\ndepartment: Executive\nlevel: L2\n---\n# Task Dispatcher\n', 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'CEO', 'profile.md'), '---\nname: CEO (Chief Executive Officer)\nrole: Leadership\ndepartment: Executive\nlevel: L1\n---\n# CEO\n', 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'LEG-1.md'), taskFile({ id: 'LEG-1', status: 'DRAFT', department: 'Executive', approval: true }), 'utf8');
  fs.writeFileSync(path.join(root, 'employees', 'task-dispatcher', 'outbox', 'LEG-1-Final-Approved.md'), '# Legacy deliverable without frontmatter\n', 'utf8');

  const legacyLines = [
    JSON.stringify({ id: 'evt_leg_1', timestamp: '2026-12-20T10:00:00.000Z', event_type: 'task_created', actor: 'CEO', resource: 'inbox/LEG-1.md', details: { task_id: 'LEG-1', title: 'Legacy' } }),
    '{malformed legacy line',
    JSON.stringify({ id: 'evt_leg_2', timestamp: '2026-12-20T10:01:00.000Z', event_type: 'owner_approval', actor: 'Owner', resource: 'inbox/LEG-1.md', details: { task_id: 'LEG-1' } })
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'audit', 'events.jsonl'), legacyLines, 'utf8');
  fs.writeFileSync(path.join(root, 'public', 'index.html'), '<html><body>fixture</body></html>', 'utf8');
  return root;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

async function waitFor(fn, { timeout = 7000, interval = 50, label = 'condition' } = {}) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try {
      last = await fn();
      if (last) return last;
    } catch (error) { last = error; }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw new Error('Timed out waiting for ' + label + '; last=' + (last instanceof Error ? last.message : JSON.stringify(last)));
}

async function startServer(root, port) {
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, AI_COMPANY_ROOT: root, AI_COMPANY_PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', d => { stdout += d.toString(); });
  child.stderr.on('data', d => { stderr += d.toString(); });
  const exited = new Promise(resolve => child.on('exit', (code, signal) => resolve({ code, signal })));
  try {
    await waitFor(async () => {
      if (child.exitCode !== null) throw new Error('server exited early code=' + child.exitCode + ' stderr=' + stderr);
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      return r.status === 200 ? r.json() : false;
    }, { timeout: 10000, interval: 100, label: 'server health' });
  } catch (error) {
    child.kill();
    throw new Error(error.message + '\nstdout=' + stdout + '\nstderr=' + stderr);
  }
  return {
    child,
    port,
    base: `http://127.0.0.1:${port}`,
    getLogs: () => ({ stdout, stderr }),
    async stop() {
      if (child.exitCode === null) {
        child.kill();
        await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 3000))]);
        if (child.exitCode === null) child.kill('SIGKILL');
      }
    }
  };
}

async function api(base, method, route, body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['content-type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(base + route, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) { /* non-JSON response */ }
  return { status: res.status, json, text };
}

test('Phase 5/6/7 end-to-end fixture: legacy skip, dispatch, chain, metrics, restart idempotency', { timeout: 90000 }, async () => {
  const root = makeFixture();
  const port = await getFreePort();
  const legacyPath = path.join(root, 'audit', 'events.jsonl');
  const legacyBefore = sha(legacyPath);
  const legacyTaskPath = path.join(root, 'employees', 'task-dispatcher', 'inbox', 'LEG-1.md');
  const legacyTaskBefore = sha(legacyTaskPath);

  let server = await startServer(root, port);
  try {
    // Startup is idempotent and does not touch legacy task/audit records.
    assert.equal(sha(legacyPath), legacyBefore);
    assert.equal(sha(legacyTaskPath), legacyTaskBefore);
    let h = await api(server.base, 'GET', '/api/health');
    assert.equal(h.json.status, 'ok');
    assert.equal(h.json.audit_chain.initialized, true);
    assert.equal(h.json.audit_chain.valid, true);
    assert.equal(h.json.dispatcher.running, true);

    let verify = await api(server.base, 'GET', '/api/audit/verify');
    assert.equal(verify.status, 200);
    assert.equal(verify.json.valid, true, verify.json.errors.join('; '));
    assert.equal(verify.json.eventCount, 1); // genesis only; legacy untouched
    assert.equal(verify.json.legacy.matchesAnchor, true);
    assert.equal(verify.json.legacy.sha256, legacyBefore);

    let dispatch = await api(server.base, 'GET', '/api/dispatch/status');
    assert.equal(dispatch.json.counts.legacy_skipped, 1);
    assert.equal(dispatch.json.counts.dispatched, 0);
    assert.equal(dispatch.json.counts.total, 1);
    assert.equal(fs.readFileSync(legacyTaskPath, 'utf8').includes('status: DRAFT'), true);
    assert.equal(sha(legacyTaskPath), legacyTaskBefore);

    // Basic read APIs preserve contracts.
    const employees = await api(server.base, 'GET', '/api/employees');
    assert.ok(employees.json.count >= 2);
    const departments = await api(server.base, 'GET', '/api/departments');
    assert.equal(departments.json.count, 2);
    const approvals = await api(server.base, 'GET', '/api/approvals');
    assert.equal(approvals.json.count, 1);
    assert.equal(approvals.json.approvals[0].file, 'LEG-1.md');

    // Validation at POST boundary.
    assert.equal((await api(server.base, 'POST', '/api/tasks', { task_id: 'BAD-DEPT', title: 'x', department: 'Nope' })).status, 400);
    assert.equal((await api(server.base, 'POST', '/api/tasks', { task_id: 'BAD-ASSIGNEE', title: 'x', department: 'Executive', assigned_to: 'Ghost' })).status, 400);
    assert.equal((await api(server.base, 'POST', '/api/tasks', { task_id: 'BAD-STATUS', title: 'x', department: 'Executive', status: 'COMPLETED' })).status, 400);
    assert.equal((await api(server.base, 'POST', '/api/tasks', { task_id: '../evil', title: 'x', department: 'Executive' })).status, 400);

    // Create a real new task: dispatcher must transition DRAFT -> ANALYZING.
    const created = await api(server.base, 'POST', '/api/tasks', {
      task_id: 'FIX-100', title: 'Fixture dispatch', description: 'Safe isolated task', department: 'Technology', priority: 'HIGH'
    });
    assert.equal(created.status, 201);
    assert.equal(created.json.task_id, 'FIX-100');
    assert.equal((await api(server.base, 'POST', '/api/tasks', { task_id: 'FIX-100', title: 'dup', department: 'Executive' })).status, 409);

    const dispatchedTask = await waitFor(async () => {
      const r = await api(server.base, 'GET', '/api/tasks/FIX-100');
      return r.json && r.json.status === 'ANALYZING' ? r.json : false;
    }, { label: 'dispatcher DRAFT -> ANALYZING' });
    assert.equal(dispatchedTask.department, 'Technology');

    dispatch = await api(server.base, 'GET', '/api/dispatch/status');
    assert.equal(dispatch.json.counts.legacy_skipped, 1);
    assert.equal(dispatch.json.counts.dispatched, 1);
    const fixRecord = dispatch.json.recentRecords.find(r => r.taskId === 'FIX-100');
    assert.equal(fixRecord.status, 'dispatched');
    assert.equal(fixRecord.previousStatus, 'DRAFT');
    assert.equal(fixRecord.newStatus, 'ANALYZING');
    assert.ok(Number.isInteger(fixRecord.auditSeq) && fixRecord.auditSeq >= 3);

    verify = await api(server.base, 'GET', '/api/audit/verify');
    assert.equal(verify.json.valid, true, verify.json.errors.join('; '));
    assert.equal(verify.json.eventCount, 3); // genesis, task_created, task_dispatched
    assert.equal(verify.json.legacy.matchesAnchor, true);
    assert.equal(sha(legacyPath), legacyBefore);

    const audit = await api(server.base, 'GET', '/api/audit');
    const types = audit.json.events.map(e => e.event_type);
    assert.ok(types.includes('task_created'));
    assert.ok(types.includes('task_dispatched'));
    assert.equal(types.includes('task_auto_routed'), false);
    assert.equal(audit.json.legacy_count, 2);
    assert.equal(audit.json.legacy.malformed_lines.length, 1);
    assert.equal(audit.json.chain.valid, true);
    assert.equal(audit.json.events.every(e => e.id !== 'evt_leg_1' || !e.chain), true);

    // PATCH lifecycle: empty/invalid requests fail, valid transitions succeed.
    assert.equal((await api(server.base, 'PATCH', '/api/tasks/FIX-100', {})).status, 400);
    assert.equal((await api(server.base, 'PATCH', '/api/tasks/FIX-100', { status: 'BOGUS' })).status, 400);
    assert.equal((await api(server.base, 'PATCH', '/api/tasks/FIX-100', { status: 'COMPLETED' })).status, 400);
    assert.equal((await api(server.base, 'PATCH', '/api/tasks/FIX-100-UNKNOWN', { status: 'ANALYZING' })).status, 404);
    assert.equal((await api(server.base, 'GET', '/api/tasks/BAD%20ID')).status, 400);
    assert.ok([400, 404].includes((await api(server.base, 'GET', '/api/tasks/..%2Fserver.js')).status));

    const chainSteps = ['PENDING_APPROVAL', 'APPROVED', 'ASSIGNED', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'];
    for (const status of chainSteps) {
      const r = await api(server.base, 'PATCH', '/api/tasks/FIX-100', { status });
      assert.equal(r.status, 200, status + ': ' + r.text);
      assert.equal(r.json.status, status);
    }
    // Same-status request is a true no-op (no new audit event).
    const noop = await api(server.base, 'PATCH', '/api/tasks/FIX-100', { status: 'COMPLETED' });
    assert.equal(noop.status, 200);
    assert.equal(noop.json.unchanged, true);
    assert.equal((await api(server.base, 'PATCH', '/api/tasks/FIX-100', { status: 'DRAFT' })).status, 400);

    // Rejected files written into inbox trigger validation and are not modified.
    const inbox = path.join(root, 'employees', 'task-dispatcher', 'inbox');
    const badDeptPath = path.join(inbox, 'BAD-DEPT-FILE.md');
    fs.writeFileSync(badDeptPath, taskFile({ id: 'BAD-DEPT-FILE', department: 'Imaginary' }), 'utf8');
    const roguePath = path.join(inbox, 'ROGUE-1.md');
    fs.writeFileSync(roguePath, taskFile({ id: 'ROGUE-1', creator: 'Rogue Actor' }), 'utf8');
    const mismatchPath = path.join(inbox, 'MISMATCH.md');
    fs.writeFileSync(mismatchPath, taskFile({ id: 'OTHER-ID' }), 'utf8');
    const specificPath = path.join(inbox, 'ASSIGNED-1.md');
    fs.writeFileSync(specificPath, taskFile({ id: 'ASSIGNED-1', assigned: 'CEO (Chief Executive Officer)' }), 'utf8');
    const analyzingPath = path.join(inbox, 'ALREADY-ANALYZING.md');
    fs.writeFileSync(analyzingPath, taskFile({ id: 'ALREADY-ANALYZING', status: 'ANALYZING' }), 'utf8');

    await waitFor(async () => {
      const r = await api(server.base, 'GET', '/api/dispatch/status');
      const statuses = Object.fromEntries(r.json.recentRecords.map(x => [x.taskId, x.status + ':' + (x.reason || '')]));
      return ['BAD-DEPT-FILE', 'ROGUE-1', 'MISMATCH'].every(id => statuses[id] && statuses[id].startsWith('rejected:'))
        && statuses['ASSIGNED-1'] && statuses['ASSIGNED-1'].startsWith('skipped:')
        && statuses['ALREADY-ANALYZING'] && statuses['ALREADY-ANALYZING'].startsWith('skipped:');
    }, { label: 'validation outcomes' });
    for (const file of [badDeptPath, roguePath, mismatchPath, specificPath, analyzingPath]) {
      const content = fs.readFileSync(file, 'utf8');
      const expected = file.includes('ALREADY-ANALYZING') ? 'status: ANALYZING' : 'status: DRAFT';
      assert.ok(content.includes(expected), path.basename(file) + ' must remain ' + expected);
    }

    const wrongAssigneePath = path.join(inbox, 'WRONG-ASSIGNEE.md');
    fs.writeFileSync(wrongAssigneePath, taskFile({ id: 'WRONG-ASSIGNEE', assigned: 'Ghost Employee' }), 'utf8');
    await waitFor(async () => {
      const r = await api(server.base, 'GET', '/api/dispatch/status');
      const row = r.json.recentRecords.find(x => x.taskId === 'WRONG-ASSIGNEE');
      return row && row.status === 'rejected';
    }, { label: 'wrong assignee rejection' });
    assert.ok(fs.readFileSync(wrongAssigneePath, 'utf8').includes('status: DRAFT'));

    // Metrics reflect legacy + chain data correctly despite malformed legacy line.
    const metrics = await api(server.base, 'GET', '/api/metrics/summary');
    assert.equal(metrics.status, 200);
    // Task files include LEG-1, FIX-100 and the five manually written validation
    // fixtures (the mismatched task counts under its frontmatter id OTHER-ID).
    assert.equal(metrics.json.total_tasks_created, 8);
    assert.equal(metrics.json.total_completed, 1);
    assert.equal(metrics.json.total_vetoes, 0);
    assert.deepEqual(metrics.json.department_workload, { Executive: 6, Technology: 1 });
    assert.deepEqual(metrics.json.reconciliation.unmapped_departments, { Imaginary: 1 });
    // 2 valid legacy lines + 13 chain events (genesis, created, dispatched,
    // 6 lifecycle updates, 4 rejection audits).
    assert.equal(metrics.json.audit_events_count, 15);
    assert.equal(metrics.json.reconciliation.tasks_created_events_unique, 2);
    assert.equal(metrics.json.data_quality.legacy.valid_events, 2);
    assert.equal(metrics.json.data_quality.legacy.malformed_lines.length, 1);
    assert.equal(metrics.json.data_quality.chain.valid, true);
    assert.equal(metrics.json.reconciliation.completed_task_ids.includes('FIX-100'), true);

    verify = await api(server.base, 'GET', '/api/audit/verify');
    assert.equal(verify.json.valid, true, verify.json.errors.join('; '));
    const eventCountBeforeRestart = verify.json.eventCount;
    const tailBeforeRestart = verify.json.tail.hash;
    assert.equal(sha(legacyTaskPath), legacyTaskBefore);
    assert.equal(sha(legacyPath), legacyBefore);

    const cli = spawnSync(process.execPath, [VERIFIER, '--audit-dir', path.join(root, 'audit'), '--json'], { encoding: 'utf8' });
    assert.equal(cli.status, 0, cli.stderr + cli.stdout);
    assert.equal(JSON.parse(cli.stdout).valid, true);

    // Restart: no duplicate dispatch and no new audit events.
    await server.stop();
    server = await startServer(root, port);
    await new Promise(resolve => setTimeout(resolve, 700)); // allow any startup scheduling to settle
    verify = await api(server.base, 'GET', '/api/audit/verify');
    assert.equal(verify.json.valid, true, verify.json.errors.join('; '));
    assert.equal(verify.json.eventCount, eventCountBeforeRestart);
    assert.equal(verify.json.tail.hash, tailBeforeRestart);
    dispatch = await api(server.base, 'GET', '/api/dispatch/status');
    assert.equal(dispatch.json.counts.dispatched, 1);
    assert.equal(dispatch.json.counts.legacy_skipped, 1);
    assert.equal(fs.readFileSync(legacyTaskPath, 'utf8').includes('status: DRAFT'), true);
    assert.equal(sha(legacyTaskPath), legacyTaskBefore);
    assert.equal(sha(legacyPath), legacyBefore);
    assert.equal(fs.readFileSync(path.join(root, 'employees', 'task-dispatcher', 'inbox', 'FIX-100.md'), 'utf8').includes('status: COMPLETED'), true);
  } finally {
    await server.stop();
  }
});
