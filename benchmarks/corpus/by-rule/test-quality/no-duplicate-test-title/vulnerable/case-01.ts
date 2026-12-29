// test-quality/no-duplicate-test-title — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-duplicate-test-title
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
describe('x', () => { it('a', () => {}); it('a', () => {}); });
