// test-quality/require-hooks-before-test-cases — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/require-hooks-before-test-cases
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
describe('s', () => { it('a', () => {}); beforeEach(() => {}); });
