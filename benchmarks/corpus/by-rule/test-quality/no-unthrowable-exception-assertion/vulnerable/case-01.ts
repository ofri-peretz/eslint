// test-quality/no-unthrowable-exception-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-unthrowable-exception-assertion
import { expect, it, describe, test } from '@jest/globals';
it('a', async () => { expect(async () => f()).toThrow(); });
