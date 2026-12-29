// test-quality/no-oversized-mocha-timeout — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-oversized-mocha-timeout
describe('s', function () { this.timeout(2147483648); });
