// CWE-327: TLS server that requires TLS 1.2 or newer
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// Safe — minVersion TLSv1.2 refuses the legacy protocols.
const tls = require('tls');

function listen(options, onSocket) {
  return tls.createServer({ ...options, minVersion: 'TLSv1.2' }, onSocket);
}

module.exports = { listen };
