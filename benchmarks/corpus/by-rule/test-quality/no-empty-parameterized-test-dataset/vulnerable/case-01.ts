// test-quality/no-empty-parameterized-test-dataset — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-empty-parameterized-test-dataset
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it.each([])('%s', (a) => {});
