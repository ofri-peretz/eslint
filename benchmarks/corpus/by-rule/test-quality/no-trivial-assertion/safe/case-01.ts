// test-quality/no-trivial-assertion — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-trivial-assertion
import { expect, it, describe, test } from '@jest/globals';
expect(f()).toBeTruthy();
