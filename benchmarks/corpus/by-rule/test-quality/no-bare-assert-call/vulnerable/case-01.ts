// test-quality/no-bare-assert-call — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-bare-assert-call
import assert from 'node:assert';
assert(value);
