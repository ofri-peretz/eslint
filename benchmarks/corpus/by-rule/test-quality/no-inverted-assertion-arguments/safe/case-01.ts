// test-quality/no-inverted-assertion-arguments — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-inverted-assertion-arguments
import { expect, assert } from 'chai';
assert.equal(f(), 1);
