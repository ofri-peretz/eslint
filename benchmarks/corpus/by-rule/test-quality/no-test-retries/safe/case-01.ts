// test-quality/no-test-retries — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-test-retries
describe('s', () => { it('a', () => {}); });
