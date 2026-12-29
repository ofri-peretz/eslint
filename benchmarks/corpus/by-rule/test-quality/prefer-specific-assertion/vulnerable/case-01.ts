// test-quality/prefer-specific-assertion — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/prefer-specific-assertion
import { expect, it, describe, test } from '@jest/globals';
expect(x).toBe(null);
