// test-quality/no-self-comparison-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-self-comparison-assertion
import { expect, assert } from 'chai';
assert.equal(a.id, a.id);
