// test-quality/no-async-test-with-done — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-async-test-with-done
it('a', async (done) => { await f(); done(); });
