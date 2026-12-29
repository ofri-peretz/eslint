// test-quality/no-networkidle-wait — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-networkidle-wait
import { test, expect } from '@playwright/test';
await page.waitForLoadState('load');
