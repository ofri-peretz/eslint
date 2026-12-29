// test-quality/no-assertion-outside-test — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-assertion-outside-test
import { expect, assert } from 'chai';
expect(x).to.equal(1);
it('a', () => {});
