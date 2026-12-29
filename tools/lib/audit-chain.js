'use strict';

/**
 * Phase 6: versioned SHA-256 audit chain.
 *
 * The legacy `audit/events.jsonl` file is treated as immutable evidence and is
 * never rewritten. New events are appended to `audit/events.chain.jsonl` with
 * an explicit version, sequence number, previous hash and canonical hash.
 *
 * Files (relative to the audit directory):
 *   audit-chain.json       immutable anchor (algorithm, legacy hash, genesis)
 *   events.chain.jsonl     append-only chained events (one JSON object per line)
 *   events.chain.head.json tail anchor (updated atomically after each append)
 *   .audit-chain.lock      short-lived cross-process append lock
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CHAIN_VERSION = 2;
const HASH_ALGORITHM = 'sha256';
const GENESIS_PREV_HASH = '0'.repeat(64);
const ANCHOR_FILE = 'audit-chain.json';
const CHAIN_FILE = 'events.chain.jsonl';
const HEAD_FILE = 'events.chain.head.json';
const LOCK_FILE = '.audit-chain.lock';
const LEGACY_FILE = 'events.jsonl';
const LOCK_TIMEOUT_MS = 5000;
const LOCK_STALE_MS = 30000;

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Deterministic canonical JSON: object keys sorted recursively, arrays keep
 * order, no insignificant whitespace. Output is valid JSON.
 */
function canonicalize(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Cannot canonicalize non-finite number');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(item => canonicalize(item === undefined ? null : item)).join(',') + ']';
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value).filter(key => value[key] !== undefined).sort();
    return '{' + keys.map(key => JSON.stringify(key) + ':' + canonicalize(value[key])).join(',') + '}';
  }
  throw new Error('Cannot canonicalize value of type ' + typeof value);
}

function eventForHash(event) {
  const copy = JSON.parse(JSON.stringify(event));
  if (!isPlainObject(copy.chain)) throw new Error('Event is missing chain metadata');
  delete copy.chain.hash;
  return copy;
}

function computeEventHash(event) {
  return sha256Hex(canonicalize(eventForHash(event)));
}

function sleepSync(ms) {
  const shared = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(shared, 0, 0, ms);
}

function processExists(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function acquireLock(lockPath) {
  const started = Date.now();
  for (;;) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      try {
        fs.writeSync(fd, JSON.stringify({ pid: process.pid, createdAt: new Date().toISOString() }));
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      let released = false;
      return () => {
        if (released) return;
        released = true;
        try { fs.unlinkSync(lockPath); } catch (_) { /* best effort */ }
      };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      let stale = false;
      try {
        const stat = fs.statSync(lockPath);
        const age = Date.now() - stat.mtimeMs;
        let holderPid = null;
        try {
          const parsed = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
          holderPid = parsed && parsed.pid;
        } catch (_) { /* lock may be mid-write */ }
        if (age > LOCK_STALE_MS || (holderPid && !processExists(holderPid) && age > 500)) {
          stale = true;
        }
      } catch (_) {
        // Lock disappeared between open and stat; retry immediately.
        continue;
      }
      if (stale) {
        try { fs.unlinkSync(lockPath); } catch (_) { /* another process handled it */ }
        continue;
      }
      if (Date.now() - started > LOCK_TIMEOUT_MS) {
        throw new Error('Audit chain lock timeout after ' + LOCK_TIMEOUT_MS + 'ms');
      }
      sleepSync(15);
    }
  }
}

function atomicWriteJson(filePath, value) {
  const tmp = filePath + '.tmp-' + process.pid + '-' + Date.now();
  const data = JSON.stringify(value, null, 2) + '\n';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, data, 0, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, filePath);
}

function appendLineFsync(filePath, line) {
  const fd = fs.openSync(filePath, 'a');
  try {
    fs.writeSync(fd, line, null, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

function fileInfo(filePath) {
  if (!fs.existsSync(filePath)) return { exists: false, bytes: 0, sha256: null, lines: 0 };
  const data = fs.readFileSync(filePath);
  let lines = 0;
  if (data.length > 0) {
    const text = data.toString('utf8');
    lines = text.split('\n').filter((line, idx, arr) => !(idx === arr.length - 1 && line === '')).length;
  }
  return {
    exists: true,
    bytes: data.length,
    sha256: crypto.createHash('sha256').update(data).digest('hex'),
    lines
  };
}

function readChainRaw(chainPath) {
  if (!fs.existsSync(chainPath)) return null;
  const text = fs.readFileSync(chainPath, 'utf8');
  if (text.length === 0) return [];
  // Preserve empty lines inside the file so verification can report them.
  const parts = text.split('\n');
  if (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
}

function initLocked(auditDir) {
  const anchorPath = path.join(auditDir, ANCHOR_FILE);
  const chainPath = path.join(auditDir, CHAIN_FILE);
  const headPath = path.join(auditDir, HEAD_FILE);
  if (fs.existsSync(anchorPath)) {
    if (!fs.existsSync(chainPath) || !fs.existsSync(headPath)) {
      throw new Error('Audit chain anchor exists but chain/head file is missing');
    }
    return JSON.parse(fs.readFileSync(anchorPath, 'utf8'));
  }

  const legacyPath = path.join(auditDir, LEGACY_FILE);
  const legacy = fileInfo(legacyPath);
  const createdAt = new Date().toISOString();
  const genesisId = 'chain_genesis_' + (legacy.sha256 ? legacy.sha256.slice(0, 16) : 'empty');
  const genesis = {
    id: genesisId,
    timestamp: createdAt,
    event_type: 'audit_chain_genesis',
    actor: 'Audit Chain Initializer',
    resource: 'audit/' + LEGACY_FILE,
    details: {
      chainVersion: CHAIN_VERSION,
      algorithm: HASH_ALGORITHM,
      legacyFile: LEGACY_FILE,
      legacyExists: legacy.exists,
      legacySha256: legacy.sha256,
      legacyBytes: legacy.bytes,
      legacyLines: legacy.lines,
      note: 'Version 2 chain initialized; legacy events.jsonl preserved without modification.'
    },
    security_review: 'N/A',
    owner_review_status: 'system_initialized',
    chain: {
      version: CHAIN_VERSION,
      seq: 1,
      prev_hash: GENESIS_PREV_HASH
    }
  };
  genesis.chain.hash = computeEventHash(genesis);

  const anchor = {
    version: CHAIN_VERSION,
    algorithm: HASH_ALGORITHM,
    canonicalization: 'recursive-key-sort-json',
    chainFile: CHAIN_FILE,
    headFile: HEAD_FILE,
    createdAt,
    legacy: {
      file: LEGACY_FILE,
      exists: legacy.exists,
      bytes: legacy.bytes,
      lines: legacy.lines,
      sha256: legacy.sha256,
      note: 'Legacy log preserved byte-for-byte and excluded from the new chain.'
    },
    genesis: {
      seq: 1,
      eventId: genesis.id,
      timestamp: genesis.timestamp,
      prevHash: GENESIS_PREV_HASH,
      hash: genesis.chain.hash
    }
  };

  // Create chain first, then anchors. If interrupted before anchors are written,
  // remove the partial chain so the next initialisation starts cleanly.
  appendLineFsync(chainPath, JSON.stringify(genesis) + '\n');
  try {
    atomicWriteJson(anchorPath, anchor);
    atomicWriteJson(headPath, {
      version: CHAIN_VERSION,
      algorithm: HASH_ALGORITHM,
      eventCount: 1,
      seq: 1,
      hash: genesis.chain.hash,
      lastEventId: genesis.id,
      timestamp: genesis.timestamp,
      updatedAt: createdAt
    });
  } catch (error) {
    try { fs.unlinkSync(chainPath); } catch (_) { /* best effort */ }
    throw error;
  }
  return anchor;
}

function ensureChain(auditDir) {
  fs.mkdirSync(auditDir, { recursive: true });
  const release = acquireLock(path.join(auditDir, LOCK_FILE));
  try {
    return initLocked(auditDir);
  } finally {
    release();
  }
}

/**
 * Append one event to the chained log. The caller supplies event fields without
 * `chain`; the chain metadata and hash are added atomically under a lock.
 */
function appendAuditEvent(auditDir, eventInput) {
  if (!isPlainObject(eventInput)) throw new Error('Audit event must be an object');
  if (eventInput.chain !== undefined) throw new Error('Caller must not supply chain metadata');

  fs.mkdirSync(auditDir, { recursive: true });
  const release = acquireLock(path.join(auditDir, LOCK_FILE));
  try {
    initLocked(auditDir);
    const chainPath = path.join(auditDir, CHAIN_FILE);
    const headPath = path.join(auditDir, HEAD_FILE);
    const lines = readChainRaw(chainPath) || [];
    if (lines.length === 0) throw new Error('Audit chain is empty');
    const last = JSON.parse(lines[lines.length - 1]);
    if (!last || !last.chain || typeof last.chain.hash !== 'string') {
      throw new Error('Audit chain tail is malformed');
    }
    const head = JSON.parse(fs.readFileSync(headPath, 'utf8'));
    if (head.seq !== last.chain.seq || head.hash !== last.chain.hash) {
      throw new Error('Audit chain head mismatch; refusing to append until verified');
    }

    const event = JSON.parse(JSON.stringify(eventInput));
    event.chain = {
      version: CHAIN_VERSION,
      seq: last.chain.seq + 1,
      prev_hash: last.chain.hash
    };
    event.chain.hash = computeEventHash(event);

    appendLineFsync(chainPath, JSON.stringify(event) + '\n');
    atomicWriteJson(headPath, {
      version: CHAIN_VERSION,
      algorithm: HASH_ALGORITHM,
      eventCount: last.chain.seq + 1,
      seq: event.chain.seq,
      hash: event.chain.hash,
      lastEventId: event.id,
      timestamp: event.timestamp,
      updatedAt: new Date().toISOString()
    });
    return event;
  } finally {
    release();
  }
}

function verifyChain(auditDir, options = {}) {
  const anchorPath = path.join(auditDir, ANCHOR_FILE);
  const chainPath = path.join(auditDir, CHAIN_FILE);
  const headPath = path.join(auditDir, HEAD_FILE);
  const legacyPath = path.join(auditDir, LEGACY_FILE);
  const errors = [];

  if (!fs.existsSync(anchorPath)) {
    return {
      valid: false,
      initialized: false,
      errors: ['Audit chain is not initialized (missing ' + ANCHOR_FILE + ')'],
      eventCount: 0,
      auditDir
    };
  }

  let anchor;
  try {
    anchor = JSON.parse(fs.readFileSync(anchorPath, 'utf8'));
  } catch (error) {
    return { valid: false, initialized: false, errors: ['Anchor is not valid JSON: ' + error.message], eventCount: 0, auditDir };
  }

  if (anchor.version !== CHAIN_VERSION) errors.push('Unsupported anchor version: ' + anchor.version);
  if (anchor.algorithm !== HASH_ALGORITHM) errors.push('Unsupported algorithm: ' + anchor.algorithm);
  if (anchor.chainFile !== CHAIN_FILE || anchor.headFile !== HEAD_FILE) errors.push('Anchor file names do not match verifier expectations');

  // Legacy log must stay byte-identical to the anchored snapshot.
  const legacyNow = fileInfo(legacyPath);
  let legacyMatches = false;
  if (anchor.legacy && anchor.legacy.exists) {
    legacyMatches = legacyNow.exists && legacyNow.sha256 === anchor.legacy.sha256 && legacyNow.bytes === anchor.legacy.bytes;
    if (!legacyMatches) errors.push('Legacy events.jsonl does not match anchored SHA-256/byte length');
  } else if (anchor.legacy && !anchor.legacy.exists) {
    legacyMatches = !legacyNow.exists;
    if (!legacyMatches) errors.push('Legacy events.jsonl appeared after being anchored as absent');
  }

  if (!fs.existsSync(chainPath)) {
    errors.push('Missing chain file ' + CHAIN_FILE);
    return { valid: false, initialized: true, errors, eventCount: 0, auditDir };
  }

  const lines = readChainRaw(chainPath);
  if (!lines || lines.length === 0) errors.push('Chain file is empty');

  const ids = new Set();
  let prevHash = GENESIS_PREV_HASH;
  let lastEvent = null;
  let genesis = null;
  const parsedEvents = [];

  (lines || []).forEach((line, index) => {
    const lineNo = index + 1;
    if (line.trim() === '') {
      errors.push('Line ' + lineNo + ': empty line inside chain');
      return;
    }
    let event;
    try {
      event = JSON.parse(line);
    } catch (error) {
      errors.push('Line ' + lineNo + ': invalid JSON (' + error.message + ')');
      return;
    }
    parsedEvents.push(event);
    if (!isPlainObject(event) || !isPlainObject(event.chain)) {
      errors.push('Line ' + lineNo + ': missing chain metadata');
      return;
    }
    const seqExpected = index + 1;
    if (event.chain.version !== CHAIN_VERSION) errors.push('Line ' + lineNo + ': unsupported chain version ' + event.chain.version);
    if (event.chain.seq !== seqExpected) errors.push('Line ' + lineNo + ': expected seq ' + seqExpected + ' but found ' + event.chain.seq);
    if (event.chain.prev_hash !== prevHash) errors.push('Line ' + lineNo + ': prev_hash does not match previous hash');
    if (typeof event.chain.hash !== 'string' || !/^[0-9a-f]{64}$/.test(event.chain.hash)) {
      errors.push('Line ' + lineNo + ': hash is not a lowercase SHA-256 hex digest');
    } else {
      let computed;
      try {
        computed = computeEventHash(event);
      } catch (error) {
        errors.push('Line ' + lineNo + ': cannot canonicalize event (' + error.message + ')');
      }
      if (computed && computed !== event.chain.hash) errors.push('Line ' + lineNo + ': hash mismatch (event content changed)');
    }
    if (typeof event.id !== 'string' || event.id.length === 0) {
      errors.push('Line ' + lineNo + ': missing event id');
    } else if (ids.has(event.id)) {
      errors.push('Line ' + lineNo + ': duplicate event id ' + event.id);
    } else {
      ids.add(event.id);
    }
    if (typeof event.timestamp !== 'string' || Number.isNaN(Date.parse(event.timestamp))) {
      errors.push('Line ' + lineNo + ': invalid timestamp');
    }
    if (index === 0) {
      genesis = event;
      if (event.event_type !== 'audit_chain_genesis') errors.push('Line 1: first event must be audit_chain_genesis');
      if (anchor.genesis && event.id !== anchor.genesis.eventId) errors.push('Line 1: genesis event id does not match anchor');
      if (anchor.genesis && event.chain.hash !== anchor.genesis.hash) errors.push('Line 1: genesis hash does not match anchor');
    }
    prevHash = event.chain.hash;
    lastEvent = event;
  });

  let head = null;
  if (!fs.existsSync(headPath)) {
    errors.push('Missing head file ' + HEAD_FILE);
  } else {
    try {
      head = JSON.parse(fs.readFileSync(headPath, 'utf8'));
      if (head.version !== CHAIN_VERSION) errors.push('Head version mismatch');
      if (head.eventCount !== parsedEvents.length) errors.push('Head eventCount ' + head.eventCount + ' does not match chain count ' + parsedEvents.length);
      if (!lastEvent || head.seq !== lastEvent.chain.seq) errors.push('Head seq does not match chain tail');
      if (!lastEvent || head.hash !== lastEvent.chain.hash) errors.push('Head hash does not match chain tail');
    } catch (error) {
      errors.push('Head file is not valid JSON: ' + error.message);
    }
  }

  if (typeof options.expectedHead === 'string' && lastEvent && lastEvent.chain.hash !== options.expectedHead) {
    errors.push('Chain tail hash does not match externally expected head');
  }

  const chainInfo = fileInfo(chainPath);
  return {
    valid: errors.length === 0,
    initialized: true,
    algorithm: HASH_ALGORITHM,
    version: CHAIN_VERSION,
    eventCount: parsedEvents.length,
    tail: lastEvent ? {
      seq: lastEvent.chain.seq,
      hash: lastEvent.chain.hash,
      eventId: lastEvent.id,
      eventType: lastEvent.event_type,
      timestamp: lastEvent.timestamp
    } : null,
    genesis: genesis ? {
      seq: genesis.chain.seq,
      hash: genesis.chain.hash,
      eventId: genesis.id,
      timestamp: genesis.timestamp
    } : null,
    head,
    chainFile: {
      path: chainPath,
      bytes: chainInfo.bytes,
      sha256: chainInfo.sha256
    },
    legacy: {
      path: legacyPath,
      exists: legacyNow.exists,
      bytes: legacyNow.bytes,
      lines: legacyNow.lines,
      sha256: legacyNow.sha256,
      anchoredSha256: anchor.legacy ? anchor.legacy.sha256 : null,
      matchesAnchor: legacyMatches
    },
    errors
  };
}

function readChainEvents(auditDir) {
  const chainPath = path.join(auditDir, CHAIN_FILE);
  const lines = readChainRaw(chainPath);
  if (!lines) return [];
  const events = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line);
      if (isPlainObject(parsed)) events.push(parsed);
    } catch (_) { /* verification reports malformed chain lines */ }
  }
  return events;
}

module.exports = {
  CHAIN_VERSION,
  HASH_ALGORITHM,
  GENESIS_PREV_HASH,
  ANCHOR_FILE,
  CHAIN_FILE,
  HEAD_FILE,
  LEGACY_FILE,
  canonicalize,
  computeEventHash,
  sha256Hex,
  ensureChain,
  appendAuditEvent,
  verifyChain,
  readChainEvents
};
