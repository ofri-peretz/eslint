// test-quality/no-async-suite-callback — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-async-suite-callback
describe('s', () => { it('a', async () => { await f(); }); });
