// test-quality/no-early-return-test-skip — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-early-return-test-skip
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it('a', () => { if (!process.env.CI) return; expect(x).toBe(1); });
