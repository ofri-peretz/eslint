// CWE-732: private key file restricted to its owner
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// Safe — mode 0o600 gives the owner read and write and nobody else anything.
const fs = require('fs');

function storeKey(path, pem) {
  fs.writeFileSync(path, pem);
  fs.chmodSync(path, 0o600);
}

module.exports = { storeKey };
