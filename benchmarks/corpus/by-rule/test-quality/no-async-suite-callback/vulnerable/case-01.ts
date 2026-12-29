// test-quality/no-async-suite-callback — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-async-suite-callback
describe('s', async () => { it('a', () => {}); });
