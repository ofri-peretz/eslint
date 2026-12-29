// test-quality/no-async-test-with-done — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-async-test-with-done
it('a', (done) => { f(done); });
