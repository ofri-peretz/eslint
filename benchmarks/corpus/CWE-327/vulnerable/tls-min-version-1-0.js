// CWE-327: TLS server that still accepts TLS 1.0
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// This MUST be detected — minVersion TLSv1 re-enables a protocol with known downgrade attacks.
const tls = require('tls');

function listen(options, onSocket) {
  return tls.createServer({ ...options, minVersion: 'TLSv1' }, onSocket);
}

module.exports = { listen };
