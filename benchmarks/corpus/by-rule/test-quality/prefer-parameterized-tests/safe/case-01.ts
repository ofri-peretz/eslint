// test-quality/prefer-parameterized-tests — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/prefer-parameterized-tests
import { expect, it, describe, test } from '@jest/globals';
it('a', () => { const r = f(1); expect(r).toBe(2); });
it('b', () => { const r = f(2); expect(r).toBe(3); });
