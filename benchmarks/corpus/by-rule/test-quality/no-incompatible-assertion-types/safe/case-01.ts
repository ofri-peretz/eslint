// test-quality/no-incompatible-assertion-types — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-incompatible-assertion-types
import { expect } from '@jest/globals';
const n: number = 1;
expect(n).toBe(1);
