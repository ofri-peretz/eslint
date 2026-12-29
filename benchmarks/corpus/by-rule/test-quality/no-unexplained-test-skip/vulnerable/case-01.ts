// test-quality/no-unexplained-test-skip — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-unexplained-test-skip
import { expect, it, describe, test } from '@jest/globals';
it.skip('a', () => {});
