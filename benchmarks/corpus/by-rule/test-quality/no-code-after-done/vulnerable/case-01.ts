// test-quality/no-code-after-done — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-code-after-done
it('a', (done) => { done(); expect(x).to.equal(1); });
