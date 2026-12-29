// test-quality/no-indeterminate-chai-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-indeterminate-chai-assertion
import { expect, assert } from 'chai';
expect(f).to.not.throw(TypeError);
