// test-quality/prefer-parameterized-tests — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/prefer-parameterized-tests
import { expect, it, describe, test } from '@jest/globals';
it('a', () => { const r = f(1); expect(r).toBe(true); });
it('b', () => { const r = f(2); expect(r).toBe(true); });
it('c', () => { const r = f(3); expect(r).toBe(true); });
