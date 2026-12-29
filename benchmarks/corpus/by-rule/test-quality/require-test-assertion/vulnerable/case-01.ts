// test-quality/require-test-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/require-test-assertion
import { expect, it, describe, test } from '@jest/globals';
it('a', () => { f(); });
