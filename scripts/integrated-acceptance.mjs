#!/usr/bin/env node
// Isolated integrated acceptance: n8n webhook workflow -> disposable Command Center
// -> Task Dispatcher DRAFT->ANALYZING -> audit chain + metrics -> fresh-process persistence.
// Never mutates production task/inbox/outbox/audit files.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";

const PROD_ROOT = "E:\\MyCompany\\AI-Company";
const SERVER = path.join(PROD_ROOT, "tools", "server.js");
const VERIFIER = path.join(PROD_ROOT, "tools", "verify-audit-chain.js");
const N8N = "http://127.0.0.1:5678";
const CC_PORT = 55006;
const CC = `http://127.0.0.1:${CC_PORT}`;
const EVIDENCE_DIR = path.join(PROD_ROOT, "audit", "evidence", "remediation");
const PUBLIC_KEY_FILE = path.join(os.homedir(), ".ai-company", "secrets", "n8n-public-api-key.txt");

const lines = [];
const out = {
  timestamp: new Date().toISOString(),
  steps: {},
  checks: {},
};
function log(...args) {
  const line = args.join(" ");
  lines.push(line);
  console.log(line);
}
function sha256File(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}
function sha256Text(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
async function waitFor(label, fn, timeout = 15000, interval = 150) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try {
      const result = await fn();
      if (result) return result;
    } catch (err) {
      last = err;
    }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label}${last ? `: ${last.message}` : ""}`);
}
async function api(base, method, route, body, headers = {}) {
  const opts = { method, headers: { ...headers } };
  if (body !== undefined) {
    opts.headers["content-type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(base + route, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON */ }
  return { status: res.status, json, text };
}
function copyDirFiltered(src, dest, filterFn) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (!filterFn(s, entry)) continue;
    if (entry.isDirectory()) copyDirFiltered(s, d, filterFn);
    else if (entry.isFile()) fs.copyFileSync(s, d);
  }
}
function snapshotProd() {
  const audit = path.join(PROD_ROOT, "audit");
  const inbox = path.join(PROD_ROOT, "employees", "task-dispatcher", "inbox");
  const outbox = path.join(PROD_ROOT, "employees", "task-dispatcher", "outbox");
  const state = path.join(PROD_ROOT, "employees", "task-dispatcher", "memory", "dispatch-state.json");
  const fileHashes = {};
  for (const dir of [inbox, outbox]) {
    for (const name of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
      fileHashes[`${path.basename(dir)}/${name}`] = sha256File(path.join(dir, name));
    }
  }
  return {
    legacy_sha256: sha256File(path.join(audit, "events.jsonl")),
    chain_sha256: sha256File(path.join(audit, "events.chain.jsonl")),
    anchor_sha256: sha256File(path.join(audit, "audit-chain.json")),
    head_sha256: sha256File(path.join(audit, "events.chain.head.json")),
    dispatch_state_sha256: sha256File(state),
    task_file_hashes: fileHashes,
  };
}
async function startServer(root, port) {
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, AI_COMPANY_ROOT: root, AI_COMPANY_PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (d) => { stdout += d.toString(); });
  child.stderr.on("data", (d) => { stderr += d.toString(); });
  const exited = new Promise((resolve) => child.on("exit", (code, signal) => resolve({ code, signal })));
  try {
    await waitFor("command center health", async () => {
      if (child.exitCode !== null) throw new Error(`server exited code=${child.exitCode} stderr=${stderr}`);
      const r = await api(`http://127.0.0.1:${port}`, "GET", "/api/health");
      return r.status === 200 ? r.json : null;
    }, 12000, 150);
  } catch (err) {
    child.kill();
    throw new Error(`${err.message}\nstdout=${stdout}\nstderr=${stderr}`);
  }
  return {
    child,
    getLogs: () => ({ stdout, stderr }),
    async stop() {
      if (child.exitCode === null) {
        child.kill();
        await Promise.race([exited, sleep(3000)]);
        if (child.exitCode === null) child.kill("SIGKILL");
      }
    },
  };
}

async function main() {
  const n8nKey = fs.readFileSync(PUBLIC_KEY_FILE, "utf8").replace(/^\uFEFF/, "").trim();
  const n8nHeaders = { "X-N8N-API-KEY": n8nKey };
  log(`timestamp=${out.timestamp}`);
  log(`fixture_port=${CC_PORT}`);
  log(`n8n_base=${N8N}`);

  // ---------- 1. Isolated fixture ----------
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "ai-company-integrated-"));
  out.fixture = fixture;
  fs.mkdirSync(path.join(fixture, "audit"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "public"), { recursive: true });
  for (const d of ["inbox", "outbox", "memory"]) {
    fs.mkdirSync(path.join(fixture, "employees", "task-dispatcher", d), { recursive: true });
  }
  // Real department and employee profile registry copied read-only (no task/inbox/outbox data).
  copyDirFiltered(path.join(PROD_ROOT, "departments"), path.join(fixture, "departments"), () => true);
  copyDirFiltered(path.join(PROD_ROOT, "employees"), path.join(fixture, "employees"), (full, entry) => {
    const rel = path.relative(path.join(PROD_ROOT, "employees"), full);
    if (rel.startsWith("task-dispatcher")) return false;
    return entry.isDirectory() ? true : entry.name === "profile.md";
  });
  // Ensure task-dispatcher profile exists in fixture.
  fs.mkdirSync(path.join(fixture, "employees", "task-dispatcher"), { recursive: true });
  fs.copyFileSync(
    path.join(PROD_ROOT, "employees", "task-dispatcher", "profile.md"),
    path.join(fixture, "employees", "task-dispatcher", "profile.md"),
  );
  fs.writeFileSync(path.join(fixture, "audit", "events.jsonl"), "", "utf8");
  fs.writeFileSync(path.join(fixture, "public", "index.html"), "<html><body>fixture</body></html>", "utf8");
  const fixtureDepartments = fs.readdirSync(path.join(fixture, "departments")).filter((f) => f.endsWith(".md"));
  log(`fixture_root=${fixture}`);
  log(`fixture_departments=${fixtureDepartments.length} (${fixtureDepartments.join(",")})`);
  out.steps.fixture = { root: fixture, departments: fixtureDepartments.length };

  const prodBefore = snapshotProd();
  const prodMetricsBefore = (await api("http://127.0.0.1:55005", "GET", "/api/metrics/summary")).json;
  out.steps.production_before = {
    legacy_sha256: prodBefore.legacy_sha256,
    chain_sha256: prodBefore.chain_sha256,
    task_file_count: Object.keys(prodBefore.task_file_hashes).length,
    metrics: {
      total_tasks_created: prodMetricsBefore.total_tasks_created,
      total_completed: prodMetricsBefore.total_completed,
      total_vetoes: prodMetricsBefore.total_vetoes,
      audit_events_count: prodMetricsBefore.audit_events_count,
    },
  };
  log(`production_before legacy_sha256=${prodBefore.legacy_sha256} task_files=${Object.keys(prodBefore.task_file_hashes).length} tasks_created=${prodMetricsBefore.total_tasks_created} audit_events=${prodMetricsBefore.audit_events_count}`);

  let server = null;
  let workflowId = null;
  let activated = false;
  const webhookPath = `ai-company-integration-acceptance-${Date.now()}`;
  const taskId = `N8N-ACCEPT-${Date.now()}`;
  out.workflow = { webhook_path: webhookPath, task_id: taskId };

  try {
    // ---------- 2. Start disposable Command Center ----------
    server = await startServer(fixture, CC_PORT);
    const health1 = await api(CC, "GET", "/api/health");
    const verify1 = await api(CC, "GET", "/api/audit/verify");
    const dispatch0 = await api(CC, "GET", "/api/dispatch/status");
    const metrics0 = await api(CC, "GET", "/api/metrics/summary");
    const tasks0 = await api(CC, "GET", "/api/tasks");
    log(`fixture_health_http=${health1.status} status=${health1.json?.status} pid=${health1.json?.pid} audit_valid=${health1.json?.audit_chain?.valid} dispatcher_running=${health1.json?.dispatcher?.running}`);
    log(`fixture_baseline tasks_created=${metrics0.json?.total_tasks_created} task_files=${tasks0.json?.count} chain_valid=${verify1.json?.valid} chain_events=${verify1.json?.eventCount} legacy_sha256=${verify1.json?.legacy?.sha256}`);
    out.steps.baseline = {
      health: health1.json,
      verify: verify1.json,
      dispatch: dispatch0.json,
      metrics: metrics0.json,
      task_count: tasks0.json?.count,
    };
    out.checks.fixture_baseline_ok =
      health1.status === 200 && health1.json.status === "ok" &&
      health1.json.audit_chain.valid === true && health1.json.dispatcher.running === true &&
      metrics0.json.total_tasks_created === 0 && tasks0.json.count === 0 &&
      verify1.json.valid === true && verify1.json.eventCount === 1;

    // ---------- 3. Create + activate n8n acceptance workflow ----------
    const webhookNodeId = crypto.randomUUID();
    const httpNodeId = crypto.randomUUID();
    const workflowPayload = {
      name: `AI-Company | 12 Integrated Acceptance Intake (${taskId})`,
      nodes: [
        {
          id: webhookNodeId,
          name: "Acceptance Webhook",
          webhookId: crypto.randomUUID(),
          type: "n8n-nodes-base.webhook",
          typeVersion: 2,
          position: [0, 0],
          parameters: {
            httpMethod: "POST",
            path: webhookPath,
            responseMode: "lastNode",
            options: {},
          },
        },
        {
          id: httpNodeId,
          name: "Command Center Test API",
          type: "n8n-nodes-base.httpRequest",
          typeVersion: 4.2,
          position: [280, 0],
          parameters: {
            method: "POST",
            url: `${CC}/api/tasks`,
            sendBody: true,
            specifyBody: "json",
            jsonBody: '={{ JSON.stringify({ task_id: $json.body.task_id, title: "n8n Integrated Acceptance Task", description: "Created via n8n webhook workflow against disposable Command Center fixture", department: "Technology", priority: "MEDIUM", assigned_to: "Task Dispatcher" }) }}',
            options: {},
          },
        },
      ],
      connections: {
        "Acceptance Webhook": { main: [[{ node: "Command Center Test API", type: "main", index: 0 }]] },
      },
      settings: { executionOrder: "v1" },
    };
    const createRes = await api(N8N, "POST", "/api/v1/workflows", workflowPayload, n8nHeaders);
    if (createRes.status !== 200 && createRes.status !== 201) {
      throw new Error(`workflow create failed http=${createRes.status} body=${createRes.text.slice(0, 500)}`);
    }
    workflowId = createRes.json.id;
    log(`n8n_workflow_create_http=${createRes.status} id=${workflowId} name=${createRes.json.name}`);
    const activateRes = await api(N8N, "POST", `/api/v1/workflows/${workflowId}/activate`, {}, n8nHeaders);
    activated = activateRes.status === 200 && activateRes.json?.active === true;
    log(`n8n_workflow_activate_http=${activateRes.status} active=${activateRes.json?.active} activeVersionId=${activateRes.json?.activeVersionId}`);
    out.workflow = { ...out.workflow, id: workflowId, created_http: createRes.status, activate_http: activateRes.status, active_after_activate: activateRes.json?.active, active_version_id: activateRes.json?.activeVersionId };

    // ---------- 4. Trigger n8n webhook -> fixture Command Center ----------
    // Newly published webhooks can take a short moment to register in n8n's webhook map; retry only on 404.
    let trigger = null;
    for (let attempt = 1; attempt <= 20; attempt++) {
      trigger = await api(N8N, "POST", `/webhook/${webhookPath}`, {
        task_id: taskId,
        title: "n8n Integrated Acceptance Task",
        source: "n8n-webhook-integrated-acceptance",
      });
      if (trigger.status !== 404) break;
      await sleep(250);
    }
    log(`n8n_webhook_trigger_http=${trigger.status} body=${trigger.text.replace(/\s+/g, " ").slice(0, 400)}`);
    out.steps.trigger = { http: trigger.status, body: trigger.json ?? trigger.text.slice(0, 1000) };

    // ---------- 5. Wait for dispatcher DRAFT -> ANALYZING ----------
    const taskAfter = await waitFor("task transition to ANALYZING", async () => {
      const r = await api(CC, "GET", `/api/tasks/${encodeURIComponent(taskId)}`);
      if (r.status === 200 && r.json?.status === "ANALYZING") return r.json;
      return null;
    }, 20000, 200);
    log(`fixture_task_after_dispatch id=${taskAfter.task_id} status=${taskAfter.status} assigned_to=${taskAfter.assigned_to} file=${taskAfter.file} department=${taskAfter.department}`);
    const metrics1 = await api(CC, "GET", "/api/metrics/summary");
    const dispatch1 = await api(CC, "GET", "/api/dispatch/status");
    const audit1 = await api(CC, "GET", "/api/audit");
    const verify1b = await api(CC, "GET", "/api/audit/verify");
    const taskAuditEvents = (audit1.json?.events || []).filter((e) =>
      e.event_type === "task_created" || e.event_type === "task_dispatched" || e.event_type === "task_dispatch_rejected"
    );
    const dispatchedEvents = taskAuditEvents.filter((e) => e.event_type === "task_dispatched" && e.details?.task_id === taskId);
    const createdEvents = taskAuditEvents.filter((e) => e.event_type === "task_created" && e.details?.task_id === taskId);
    log(`fixture_metrics total_tasks_created=${metrics1.json?.total_tasks_created} total_completed=${metrics1.json?.total_completed} audit_events_count=${metrics1.json?.audit_events_count}`);
    log(`fixture_dispatch_status counts=${JSON.stringify(dispatch1.json?.counts)} records=${dispatch1.json?.records?.length ?? 0}`);
    log(`fixture_audit created_events=${createdEvents.length} dispatched_events=${dispatchedEvents.length} chain_valid=${verify1b.json?.valid} eventCount=${verify1b.json?.eventCount} head=${verify1b.json?.tail?.hash}`);
    out.steps.after_dispatch = {
      task: { task_id: taskAfter.task_id, status: taskAfter.status, assigned_to: taskAfter.assigned_to, department: taskAfter.department, file: taskAfter.file },
      metrics: {
        total_tasks_created: metrics1.json?.total_tasks_created,
        total_completed: metrics1.json?.total_completed,
        total_vetoes: metrics1.json?.total_vetoes,
        audit_events_count: metrics1.json?.audit_events_count,
        department_workload: metrics1.json?.department_workload,
        employee_workload: metrics1.json?.employee_workload,
      },
      dispatch: { counts: dispatch1.json?.counts, running: dispatch1.json?.running },
      audit: {
        created_events: createdEvents.map((e) => ({ seq: e.seq, event_type: e.event_type, hash: e.hash, details_task_id: e.details?.task_id })),
        dispatched_events: dispatchedEvents.map((e) => ({ seq: e.seq, event_type: e.event_type, hash: e.hash, details_task_id: e.details?.task_id })),
        verify: { valid: verify1b.json?.valid, eventCount: verify1b.json?.eventCount, tail: verify1b.json?.tail, legacy: verify1b.json?.legacy },
      },
    };
    const inboxFile = path.join(fixture, "employees", "task-dispatcher", "inbox", `${taskId}.md`);
    const inboxText = fs.readFileSync(inboxFile, "utf8");
    log(`fixture_inbox_file=${inboxFile} sha256=${sha256Text(inboxText)} has_analyzing=${/^status:\s*ANALYZING$/m.test(inboxText)}`);
    out.steps.after_dispatch.inbox_sha256 = sha256Text(inboxText);

    // CLI verification of the fixture chain (separate process).
    const cli = spawnSync(process.execPath, [VERIFIER, "--audit-dir", path.join(fixture, "audit"), "--json"], { encoding: "utf8" });
    let cliJson = null;
    try { cliJson = JSON.parse(cli.stdout); } catch { /* ignore */ }
    log(`fixture_cli_verify_exit=${cli.status} valid=${cliJson?.valid} eventCount=${cliJson?.eventCount}`);
    out.steps.cli_verify_before_restart = { exit: cli.status, valid: cliJson?.valid, eventCount: cliJson?.eventCount, tail: cliJson?.tail, stderr: cli.stderr?.slice(0, 300) };

    out.checks.dispatch_flow_ok =
      trigger.status >= 200 && trigger.status < 300 &&
      taskAfter.status === "ANALYZING" &&
      metrics1.json?.total_tasks_created === 1 &&
      createdEvents.length === 1 && dispatchedEvents.length === 1 &&
      verify1b.json?.valid === true &&
      cli.status === 0 && cliJson?.valid === true &&
      /^status:\s*ANALYZING$/m.test(inboxText);

    // ---------- 6. Fresh-process persistence (restart disposable server) ----------
    const headBeforeRestart = verify1b.json?.tail?.hash;
    const eventCountBeforeRestart = verify1b.json?.eventCount;
    await server.stop();
    server = null;
    server = await startServer(fixture, CC_PORT);
    const health2 = await api(CC, "GET", "/api/health");
    const taskAfterRestart = await api(CC, "GET", `/api/tasks/${encodeURIComponent(taskId)}`);
    const verify2 = await api(CC, "GET", "/api/audit/verify");
    const dispatch2 = await api(CC, "GET", "/api/dispatch/status");
    const audit2 = await api(CC, "GET", "/api/audit");
    const metrics2 = await api(CC, "GET", "/api/metrics/summary");
    const dispatchedAfterRestart = (audit2.json?.events || []).filter((e) => e.event_type === "task_dispatched" && e.details?.task_id === taskId);
    const cli2 = spawnSync(process.execPath, [VERIFIER, "--audit-dir", path.join(fixture, "audit"), "--json"], { encoding: "utf8" });
    let cliJson2 = null;
    try { cliJson2 = JSON.parse(cli2.stdout); } catch { /* ignore */ }
    log(`restart_health_http=${health2.status} pid=${health2.json?.pid} audit_valid=${health2.json?.audit_chain?.valid} dispatcher_running=${health2.json?.dispatcher?.running}`);
    log(`restart_task_status=${taskAfterRestart.json?.status} dispatched_events=${dispatchedAfterRestart.length} chain_valid=${verify2.json?.valid} eventCount=${verify2.json?.eventCount} head_unchanged=${verify2.json?.tail?.hash === headBeforeRestart} events_unchanged=${verify2.json?.eventCount === eventCountBeforeRestart}`);
    log(`restart_dispatch_counts=${JSON.stringify(dispatch2.json?.counts)} metrics_created=${metrics2.json?.total_tasks_created}`);
    log(`restart_cli_verify_exit=${cli2.status} valid=${cliJson2?.valid}`);
    out.steps.after_restart = {
      health: { status: health2.status, pid: health2.json?.pid, audit_chain: health2.json?.audit_chain, dispatcher: health2.json?.dispatcher },
      task_status: taskAfterRestart.json?.status,
      dispatched_events: dispatchedAfterRestart.length,
      verify: { valid: verify2.json?.valid, eventCount: verify2.json?.eventCount, tail: verify2.json?.tail },
      dispatch_counts: dispatch2.json?.counts,
      metrics_created: metrics2.json?.total_tasks_created,
      cli_exit: cli2.status,
      cli_valid: cliJson2?.valid,
    };
    out.checks.fresh_process_persistence_ok =
      health2.status === 200 && health2.json?.audit_chain?.valid === true && health2.json?.dispatcher?.running === true &&
      taskAfterRestart.status === 200 && taskAfterRestart.json?.status === "ANALYZING" &&
      verify2.json?.valid === true && verify2.json?.eventCount === eventCountBeforeRestart &&
      verify2.json?.tail?.hash === headBeforeRestart && dispatchedAfterRestart.length === 1 &&
      cli2.status === 0 && cliJson2?.valid === true && metrics2.json?.total_tasks_created === 1;

    // ---------- 7. Deactivate acceptance workflow ----------
    const deact = await api(N8N, "POST", `/api/v1/workflows/${workflowId}/deactivate`, undefined, n8nHeaders);
    activated = false;
    const wfGet = await api(N8N, "GET", `/api/v1/workflows/${workflowId}`, undefined, n8nHeaders);
    log(`n8n_workflow_deactivate_http=${deact.status} active_after=${wfGet.json?.active}`);
    out.workflow.deactivate_http = deact.status;
    out.workflow.active_after = wfGet.json?.active;
    out.checks.workflow_cleanup_ok = deact.status === 200 && wfGet.json?.active === false;
  } finally {
    if (server) await server.stop();
    if (workflowId && activated) {
      try {
        const deact = await api(N8N, "POST", `/api/v1/workflows/${workflowId}/deactivate`, undefined, n8nHeaders);
        log(`n8n_workflow_emergency_deactivate_http=${deact.status}`);
      } catch (err) {
        log(`n8n_workflow_emergency_deactivate_error=${err.message}`);
      }
    }
  }

  // ---------- 8. Production unaffected verification ----------
  const prodAfter = snapshotProd();
  const prodMetricsAfter = (await api("http://127.0.0.1:55005", "GET", "/api/metrics/summary")).json;
  const prodUnchanged =
    prodAfter.legacy_sha256 === prodBefore.legacy_sha256 &&
    prodAfter.chain_sha256 === prodBefore.chain_sha256 &&
    prodAfter.anchor_sha256 === prodBefore.anchor_sha256 &&
    prodAfter.head_sha256 === prodBefore.head_sha256 &&
    prodAfter.dispatch_state_sha256 === prodBefore.dispatch_state_sha256 &&
    JSON.stringify(prodAfter.task_file_hashes) === JSON.stringify(prodBefore.task_file_hashes) &&
    prodMetricsAfter.total_tasks_created === prodMetricsBefore.total_tasks_created &&
    prodMetricsAfter.total_completed === prodMetricsBefore.total_completed &&
    prodMetricsAfter.total_vetoes === prodMetricsBefore.total_vetoes &&
    prodMetricsAfter.audit_events_count === prodMetricsBefore.audit_events_count;
  log(`production_unchanged=${prodUnchanged} legacy_sha256=${prodAfter.legacy_sha256} task_files=${Object.keys(prodAfter.task_file_hashes).length} tasks_created=${prodMetricsAfter.total_tasks_created} completed=${prodMetricsAfter.total_completed} audit_events=${prodMetricsAfter.audit_events_count}`);
  out.steps.production_after = {
    legacy_sha256: prodAfter.legacy_sha256,
    chain_sha256: prodAfter.chain_sha256,
    anchor_sha256: prodAfter.anchor_sha256,
    head_sha256: prodAfter.head_sha256,
    dispatch_state_sha256: prodAfter.dispatch_state_sha256,
    task_file_count: Object.keys(prodAfter.task_file_hashes).length,
    metrics: {
      total_tasks_created: prodMetricsAfter.total_tasks_created,
      total_completed: prodMetricsAfter.total_completed,
      total_vetoes: prodMetricsAfter.total_vetoes,
      audit_events_count: prodMetricsAfter.audit_events_count,
    },
  };
  out.checks.production_unchanged_ok = prodUnchanged;

  const required = [
    "fixture_baseline_ok",
    "dispatch_flow_ok",
    "fresh_process_persistence_ok",
    "workflow_cleanup_ok",
    "production_unchanged_ok",
  ];
  out.overall_pass = required.every((k) => out.checks[k] === true);
  log(`checks=${JSON.stringify(out.checks)}`);
  log(`integrated_acceptance_result=${out.overall_pass ? "PASS" : "FAIL"}`);
  fs.writeFileSync(path.join(EVIDENCE_DIR, "28-integrated-acceptance.txt"), lines.join("\n") + "\n", "utf8");
  fs.writeFileSync(path.join(EVIDENCE_DIR, "28-integrated-acceptance-result.json"), JSON.stringify(out, null, 2), "utf8");
  process.exit(out.overall_pass ? 0 : 2);
}

main().catch((err) => {
  log(`fatal_error=${err.stack || err.message}`);
  fs.writeFileSync(path.join(EVIDENCE_DIR, "28-integrated-acceptance.txt"), lines.join("\n") + "\n", "utf8");
  process.exit(1);
});
