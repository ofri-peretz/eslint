// test-quality/require-test-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/require-test-assertion
import { expect, it, describe, test } from '@jest/globals';
it('a', () => { expect(f()).toBe(1); });
