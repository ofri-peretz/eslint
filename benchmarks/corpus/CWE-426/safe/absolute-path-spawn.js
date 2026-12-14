// CWE-426: Safe — program named by absolute path
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// This must NOT be flagged — an absolute path is not searched for in PATH.
const { spawnSync } = require('child_process');

function currentBranch() {
  return spawnSync('/usr/bin/git', ['rev-parse', '--abbrev-ref', 'HEAD'])
    .stdout;
}

module.exports = { currentBranch };
