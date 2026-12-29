// test-quality/require-hooks-before-test-cases — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/require-hooks-before-test-cases
import { expect, it, describe, test, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
describe('s', () => { beforeAll(() => {}); afterAll(() => {}); it('a', () => {}); });
