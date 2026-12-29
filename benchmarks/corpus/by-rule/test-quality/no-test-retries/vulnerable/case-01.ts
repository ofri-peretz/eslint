// test-quality/no-test-retries — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-test-retries
jest.retryTimes(3);
