// test-quality/no-unexplained-test-skip — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-unexplained-test-skip
import { expect, it, describe, test } from '@jest/globals';
// Flaky until the clock is faked
it.skip('a', () => {});
