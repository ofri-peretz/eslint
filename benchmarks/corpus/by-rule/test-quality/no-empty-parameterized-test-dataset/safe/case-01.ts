// test-quality/no-empty-parameterized-test-dataset — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-empty-parameterized-test-dataset
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it.each([1])('%s', (a) => {});
