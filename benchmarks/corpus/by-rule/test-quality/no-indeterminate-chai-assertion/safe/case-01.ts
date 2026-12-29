// test-quality/no-indeterminate-chai-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-indeterminate-chai-assertion
import { expect, assert } from 'chai';
expect(x).to.equal(1);
