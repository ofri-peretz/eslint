// test-quality/no-trivial-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-trivial-assertion
import { expect, it, describe, test } from '@jest/globals';
expect(true).toBe(true);
