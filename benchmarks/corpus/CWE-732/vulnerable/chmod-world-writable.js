// CWE-732: private key file made world-writable
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// This MUST be detected — mode 0o777 lets any local user replace the key.
const fs = require('fs');

function storeKey(path, pem) {
  fs.writeFileSync(path, pem);
  fs.chmodSync(path, 0o777);
}

module.exports = { storeKey };
