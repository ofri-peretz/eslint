// test-quality/no-unawaited-async-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-unawaited-async-assertion
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it('a', async () => { await expect(f()).rejects.toThrow(); });
