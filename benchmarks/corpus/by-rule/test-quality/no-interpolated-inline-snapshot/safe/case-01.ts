// test-quality/no-interpolated-inline-snapshot — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-interpolated-inline-snapshot
import { expect, it, describe, test } from '@jest/globals';
expect(x).toMatchInlineSnapshot(`"a"`);
