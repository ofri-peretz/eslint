// test-quality/no-unawaited-async-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-unawaited-async-assertion
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it('a', async () => { expect(f()).rejects.toThrow(); });
