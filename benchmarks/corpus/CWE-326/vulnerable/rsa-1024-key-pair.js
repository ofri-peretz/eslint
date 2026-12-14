// CWE-326: RSA key pair generated with a 1024-bit modulus
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// This MUST be detected — 1024-bit RSA is factorable with modest resources.
const crypto = require('crypto');

function newKeys() {
  return crypto.generateKeyPairSync('rsa', { modulusLength: 1024 });
}

module.exports = { newKeys };
