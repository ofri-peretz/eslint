// test-quality/no-duplicate-parameterized-test-case — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-duplicate-parameterized-test-case
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it.each([[1, 2], [2, 3]])('%s', (a, b) => {});
