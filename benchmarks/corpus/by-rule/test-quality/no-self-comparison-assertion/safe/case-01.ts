// test-quality/no-self-comparison-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-self-comparison-assertion
import { expect, assert } from 'chai';
assert.equal(a.id, b.id);
