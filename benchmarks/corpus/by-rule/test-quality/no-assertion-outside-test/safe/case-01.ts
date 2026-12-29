// test-quality/no-assertion-outside-test — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-assertion-outside-test
import { expect, assert } from 'chai';
it('a', () => { expect(1 + x).to.equal(2); });
