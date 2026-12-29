// test-quality/no-oversized-mocha-timeout — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-oversized-mocha-timeout
describe('s', function () { this.timeout(5000); });
