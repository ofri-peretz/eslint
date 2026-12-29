// test-quality/no-interpolated-inline-snapshot — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-interpolated-inline-snapshot
import { expect, it, describe, test } from '@jest/globals';
expect(x).toMatchInlineSnapshot(`${y}`);
