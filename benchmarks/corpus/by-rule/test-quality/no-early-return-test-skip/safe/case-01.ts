// test-quality/no-early-return-test-skip — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-early-return-test-skip
import { expect, it, describe, test } from '@jest/globals';
it('a', () => { expect(x).toBe(1); return; });
