// CWE-326: RSA key pair generated with a 2048-bit modulus
// @author       claude-sonnet-5-5
// @reviewedBy    benchmark-validator
// @lastReviewed  2026-12-14
// Safe — 2048 bits meets the current floor.
const crypto = require('crypto');

function newKeys() {
  return crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
}

module.exports = { newKeys };
