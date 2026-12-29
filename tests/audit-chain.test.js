'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync, spawn } = require('node:child_process');

const chain = require('../tools/lib/audit-chain');

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function sha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function makeFixture() {
  const dir = tempDir('ai-company-chain-');
  const legacy = [
    JSON.stringify({ id: 'evt_legacy_1', timestamp: '2026-12-20T10:00:00.000Z', event_type: 'task_created', details: { task_id: 'LEG-1' } }),
    '{malformed json line',
    JSON.stringify({ id: 'evt_legacy_2', timestamp: '2026-12-20T10:01:00.000Z', event_type: 'owner_approval', details: { task_id: 'LEG-1' } })
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 'events.jsonl'), legacy, 'utf8');
  return dir;
}

function event(id) {
  return {
    id,
    timestamp: new Date().toISOString(),
    event_type: 'test_event',
    actor: 'Test',
    resource: 'test/' + id,
    details: { index: id },
    security_review: 'N/A',
    owner_review_status: 'test'
  };
}

function copyDir(src) {
  const dst = tempDir('ai-company-chain-tamper-');
  fs.cpSync(src, dst, { recursive: true });
  return dst;
}

test('canonicalize sorts keys recursively and keeps array order', () => {
  const a = { b: 1, a: { d: [1, 2], c: 'x' } };
  const b = { a: { c: 'x', d: [1, 2] }, b: 1 };
  assert.equal(chain.canonicalize(a), '{"a":{"c":"x","d":[1,2]},"b":1}');
  assert.equal(chain.canonicalize(a), chain.canonicalize(b));
});

test('chain initialisation anchors legacy log without modifying it', () => {
  const dir = makeFixture();
  const legacyBefore = sha(path.join(dir, 'events.jsonl'));
  const anchor = chain.ensureChain(dir);
  assert.equal(anchor.version, 2);
  assert.equal(anchor.legacy.sha256, legacyBefore);
  assert.equal(sha(path.join(dir, 'events.jsonl')), legacyBefore);
  const result = chain.verifyChain(dir);
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.eventCount, 1);
  assert.equal(result.genesis.seq, 1);
  assert.equal(result.legacy.matchesAnchor, true);
  const lines = fs.readFileSync(path.join(dir, 'events.chain.jsonl'), 'utf8').trim().split('\n');
  assert.equal(lines.length, 1);
  const genesis = JSON.parse(lines[0]);
  assert.equal(genesis.event_type, 'audit_chain_genesis');
  assert.equal(genesis.chain.seq, 1);
  assert.equal(genesis.chain.prev_hash, '0'.repeat(64));
  assert.equal(chain.computeEventHash(genesis), genesis.chain.hash);
});

function genesisPrev() {
  return '0'.repeat(64);
}

test('append links previous hash and keeps chain verifiable', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  const genesis = chain.readChainEvents(dir)[0];
  const e1 = chain.appendAuditEvent(dir, event('e1'));
  assert.equal(e1.chain.seq, 2);
  assert.equal(e1.chain.prev_hash, genesis.chain.hash);
  assert.equal(chain.computeEventHash(e1), e1.chain.hash);
  const e2 = chain.appendAuditEvent(dir, event('e2'));
  assert.equal(e2.chain.seq, 3);
  assert.equal(e2.chain.prev_hash, e1.chain.hash);
  const result = chain.verifyChain(dir);
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.eventCount, 3);
  assert.equal(result.head.seq, 3);
  assert.equal(result.tail.hash, e2.chain.hash);
  assert.equal(result.legacy.matchesAnchor, true);
});

test('concurrent appends from two processes stay sequential and unique', async () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  const modulePath = path.resolve(__dirname, '..', 'tools', 'lib', 'audit-chain.js');
  const script = `
    const chain = require(${JSON.stringify(modulePath)});
    const dir = process.argv[1];
    const worker = process.argv[2];
    for (let i = 0; i < 5; i++) {
      chain.appendAuditEvent(dir, {
        id: 'evt_' + worker + '_' + i,
        timestamp: new Date().toISOString(),
        event_type: 'concurrent_test',
        details: { worker, i }
      });
    }
  `;
  const run = worker => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', script, dir, worker], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', d => { stderr += d; });
    child.on('exit', code => code === 0 ? resolve() : reject(new Error('worker exit ' + code + ': ' + stderr)));
  });
  await Promise.all([run('A'), run('B')]);
  const result = chain.verifyChain(dir);
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(result.eventCount, 11);
  const events = chain.readChainEvents(dir);
  const ids = new Set(events.map(e => e.id));
  assert.equal(ids.size, 11);
  for (let i = 1; i < events.length; i++) {
    assert.equal(events[i].chain.seq, events[i - 1].chain.seq + 1);
    assert.equal(events[i].chain.prev_hash, events[i - 1].chain.hash);
  }
});

test('tamper: modified event byte is detected', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  chain.appendAuditEvent(dir, event('tamper-1'));
  chain.appendAuditEvent(dir, event('tamper-2'));
  const tampered = copyDir(dir);
  const chainFile = path.join(tampered, 'events.chain.jsonl');
  const text = fs.readFileSync(chainFile, 'utf8');
  fs.writeFileSync(chainFile, text.replace('tamper-1', 'tamper-X'), 'utf8');
  const result = chain.verifyChain(tampered);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(e => /hash mismatch/i.test(e)), result.errors.join('; '));
});

test('tamper: deleted tail line is detected by head anchor', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  chain.appendAuditEvent(dir, event('tail-1'));
  chain.appendAuditEvent(dir, event('tail-2'));
  const tampered = copyDir(dir);
  const chainFile = path.join(tampered, 'events.chain.jsonl');
  const lines = fs.readFileSync(chainFile, 'utf8').split('\n').filter(Boolean);
  fs.writeFileSync(chainFile, lines.slice(0, -1).join('\n') + '\n', 'utf8');
  const result = chain.verifyChain(tampered);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(e => /head/i.test(e)), result.errors.join('; '));
});

test('tamper: reordered and truncated chain lines are detected', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  chain.appendAuditEvent(dir, event('r1'));
  chain.appendAuditEvent(dir, event('r2'));
  const reordered = copyDir(dir);
  const file = path.join(reordered, 'events.chain.jsonl');
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  fs.writeFileSync(file, [lines[0], lines[2], lines[1]].join('\n') + '\n', 'utf8');
  const r1 = chain.verifyChain(reordered);
  assert.equal(r1.valid, false);
  assert.ok(r1.errors.some(e => /seq|prev_hash|hash mismatch/i.test(e)));

  const truncated = copyDir(dir);
  const tfile = path.join(truncated, 'events.chain.jsonl');
  fs.writeFileSync(tfile, fs.readFileSync(tfile, 'utf8').slice(0, 40), 'utf8');
  const r2 = chain.verifyChain(truncated);
  assert.equal(r2.valid, false);
});

test('tamper: legacy log modification breaks anchor match', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  fs.appendFileSync(path.join(dir, 'events.jsonl'), '{"id":"injected"}\n', 'utf8');
  const result = chain.verifyChain(dir);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(e => /Legacy events\.jsonl/i.test(e)), result.errors.join('; '));
});

test('verifier CLI exits 0 for valid and 2 for tampered chain', () => {
  const dir = makeFixture();
  chain.ensureChain(dir);
  chain.appendAuditEvent(dir, event('cli-1'));
  const cli = path.resolve(__dirname, '..', 'tools', 'verify-audit-chain.js');
  const ok = spawnSync(process.execPath, [cli, '--audit-dir', dir, '--json'], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr + ok.stdout);
  const parsed = JSON.parse(ok.stdout);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.eventCount, 2);

  const tampered = copyDir(dir);
  fs.appendFileSync(path.join(tampered, 'events.chain.jsonl'), '{"bad":true}\n', 'utf8');
  const bad = spawnSync(process.execPath, [cli, '--audit-dir', tampered], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stdout, /AUDIT_CHAIN_VALID=FALSE/);
});

test('uninitialised chain fails closed', () => {
  const dir = tempDir('ai-company-chain-empty-');
  const result = chain.verifyChain(dir);
  assert.equal(result.valid, false);
  assert.equal(result.initialized, false);
});
