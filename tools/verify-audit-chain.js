#!/usr/bin/env node
'use strict';

/**
 * CLI verifier for the Phase 6 SHA-256 audit chain.
 * Exit codes: 0 valid, 2 invalid/uninitialized, 1 usage/IO error.
 */

const path = require('path');
const { verifyChain } = require('./lib/audit-chain');

function main() {
  const args = process.argv.slice(2);
  let auditDir = path.resolve(__dirname, '..', 'audit');
  let json = false;
  let expectedHead = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--audit-dir' && args[i + 1]) { auditDir = path.resolve(args[++i]); }
    else if (args[i] === '--json') { json = true; }
    else if (args[i] === '--expected-head' && args[i + 1]) { expectedHead = args[++i]; }
    else if (args[i] === '--help' || args[i] === '-h') {
      console.log('Usage: node tools/verify-audit-chain.js [--audit-dir <dir>] [--expected-head <sha256>] [--json]');
      process.exit(0);
    } else {
      console.error('Unknown argument:', args[i]);
      process.exit(1);
    }
  }
  const result = verifyChain(auditDir, expectedHead ? { expectedHead } : {});
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('AUDIT_CHAIN_VALID=' + (result.valid ? 'TRUE' : 'FALSE'));
    console.log('initialized=' + result.initialized + ' eventCount=' + (result.eventCount || 0));
    if (result.tail) console.log('tail_seq=' + result.tail.seq + ' tail_hash=' + result.tail.hash);
    if (result.legacy) console.log('legacy_sha256=' + result.legacy.sha256 + ' legacy_matches_anchor=' + result.legacy.matchesAnchor);
    if (result.chainFile) console.log('chain_sha256=' + result.chainFile.sha256);
    if (result.errors && result.errors.length) {
      console.log('errors=' + result.errors.length);
      for (const error of result.errors) console.log(' - ' + error);
    }
  }
  process.exit(result.valid ? 0 : 2);
}

try {
  main();
} catch (error) {
  console.error('Verifier error:', error.message);
  process.exit(1);
}
