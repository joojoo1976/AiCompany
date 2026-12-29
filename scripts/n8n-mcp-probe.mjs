#!/usr/bin/env node
// Read-only n8n MCP over HTTP functional probe. Never prints the API key.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const keyFile = path.join(os.homedir(), ".ai-company", "secrets", "n8n-mcp-api-key.txt");
const apiKey = fs.readFileSync(keyFile, "utf8").replace(/^\uFEFF/, "").trim();
if (!apiKey) {
  console.error("missing MCP API key file");
  process.exit(1);
}
const url = "http://127.0.0.1:5678/mcp-server/http";
const baseHeaders = {
  "Content-Type": "application/json",
  Accept: "application/json, text/event-stream",
  Authorization: `Bearer ${apiKey}`,
};

function parseSse(text) {
  const messages = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const dataLines = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim());
    if (dataLines.length) {
      const joined = dataLines.join("\n");
      try {
        messages.push(JSON.parse(joined));
      } catch {
        messages.push({ _unparsed: joined.slice(0, 300) });
      }
    }
  }
  return messages;
}

async function rpc(label, payload, extraHeaders = {}) {
  const started = Date.now();
  const res = await fetch(url, {
    method: "POST",
    headers: { ...baseHeaders, ...extraHeaders },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  const ms = Date.now() - started;
  const contentType = res.headers.get("content-type") || "";
  const messages = contentType.includes("text/event-stream") ? parseSse(text) : [JSON.parse(text)];
  return { label, status: res.status, ms, sessionId: res.headers.get("mcp-session-id"), messages };
}

const lines = [];
const ts = new Date().toISOString();
lines.push(`timestamp=${ts}`);
lines.push(`endpoint=${url}`);
lines.push(`key_source=${keyFile} (value redacted)`);

let failed = false;

try {
  const init = await rpc("initialize", {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "ai-company-remediation-probe", version: "1.0.0" },
    },
  });
  lines.push(`initialize_http=${init.status} elapsed_ms=${init.ms} mcp_session_id=${init.sessionId ?? "none"}`);
  const initMsg = init.messages.find((m) => m.id === 1) || init.messages[0];
  lines.push(`initialize_result=${JSON.stringify(initMsg?.result ?? initMsg)}`);
  if (init.status !== 200 || !initMsg?.result) failed = true;

  // Notify initialized (may return 202/204/200).
  const notif = await fetch(url, {
    method: "POST",
    headers: { ...baseHeaders, ...(init.sessionId ? { "mcp-session-id": init.sessionId } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
  });
  lines.push(`notifications_initialized_http=${notif.status}`);

  const toolHeaders = init.sessionId ? { "mcp-session-id": init.sessionId } : {};
  const tools = await rpc(
    "tools/list",
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    toolHeaders,
  );
  lines.push(`tools_list_http=${tools.status} elapsed_ms=${tools.ms}`);
  const toolsMsg = tools.messages.find((m) => m.id === 2) || tools.messages[0];
  const toolList = toolsMsg?.result?.tools ?? [];
  lines.push(`tools_count=${toolList.length}`);
  lines.push(`tool_names=${toolList.map((t) => t.name).join(",")}`);
  for (const t of toolList) {
    lines.push(`tool:${t.name} description=${String(t.description || "").replace(/\s+/g, " ").slice(0, 160)}`);
  }
  if (tools.status !== 200 || !Array.isArray(toolList) || toolList.length === 0) failed = true;

  // Call a read-only list tool if one is exposed.
  const preferred = ["n8n_list_workflows", "list_workflows", "n8n_get_workflows", "search_workflows"];
  const listTool = toolList.find((t) => preferred.includes(t.name)) ||
    toolList.find((t) => /list/i.test(t.name) && /workflow/i.test(t.name));
  if (listTool) {
    const call = await rpc(
      "tools/call",
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: listTool.name, arguments: {} },
      },
      toolHeaders,
    );
    const callMsg = call.messages.find((m) => m.id === 3) || call.messages[0];
    const result = callMsg?.result;
    const contentText = (result?.content || []).map((c) => c.text || "").join("\n");
    lines.push(`tool_call=${listTool.name} http=${call.status}`);
    lines.push(`tool_call_is_error=${result?.isError ?? "false"}`);
    lines.push(`tool_call_preview=${contentText.replace(/\s+/g, " ").slice(0, 700)}`);
    if (call.status !== 200 || result?.isError) failed = true;
  } else {
    lines.push("tool_call=skipped (no list tool matched preferred names)");
  }
} catch (err) {
  failed = true;
  lines.push(`probe_error=${err?.stack || err}`);
}
lines.push(`probe_result=${failed ? "FAIL" : "PASS"}`);
const out = lines.join("\n") + "\n";
process.stdout.write(out);
if (process.env.MCP_PROBE_EVIDENCE) {
  fs.writeFileSync(process.env.MCP_PROBE_EVIDENCE, out, "utf8");
}
process.exit(failed ? 2 : 0);
