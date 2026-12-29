// test-quality/no-compound-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-compound-assertion
import assert from 'node:assert';
assert.ok(a > 0 && b > 0);
