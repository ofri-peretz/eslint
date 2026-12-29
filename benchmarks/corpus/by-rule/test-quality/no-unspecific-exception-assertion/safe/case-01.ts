// test-quality/no-unspecific-exception-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-unspecific-exception-assertion
import { expect, assert } from 'chai';
it('a', () => { expect(f).to.throw(TypeError); });
