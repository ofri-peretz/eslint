// test-quality/no-inverted-assertion-arguments — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-inverted-assertion-arguments
import { expect, assert } from 'chai';
it('a', () => { assert.equal(1, f()); });
