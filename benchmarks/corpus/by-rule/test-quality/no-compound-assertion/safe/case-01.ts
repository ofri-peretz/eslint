// test-quality/no-compound-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-compound-assertion
import { expect, assert } from 'chai';
assert.ok(a);
assert.ok(b);
