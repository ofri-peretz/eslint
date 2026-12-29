// test-quality/no-unspecific-exception-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-unspecific-exception-assertion
import { expect, assert } from 'chai';
it('a', () => { expect(f).to.throw(); });
