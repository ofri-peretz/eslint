// test-quality/no-duplicate-test-title — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-duplicate-test-title
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it('a', () => {});
it('b', () => {});
