// test-quality/no-nested-vitest-mock — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-nested-vitest-mock
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
it('a', () => { vi.mock('./a'); });
