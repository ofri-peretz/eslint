// CWE-426: Untrusted Search Path — program resolved through PATH
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// This MUST be detected — a bare program name is looked up in PATH, so a
// writable directory ahead of the real one runs the attacker's binary.
const { spawnSync } = require('child_process');

function currentBranch() {
  return spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD']).stdout;
}

module.exports = { currentBranch };
