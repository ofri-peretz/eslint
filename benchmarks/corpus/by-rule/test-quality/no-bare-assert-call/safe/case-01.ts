// test-quality/no-bare-assert-call — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-bare-assert-call
import assert from 'node:assert';
assert.ok(value);
