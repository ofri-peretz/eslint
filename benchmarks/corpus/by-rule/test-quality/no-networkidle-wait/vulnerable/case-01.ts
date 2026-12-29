// test-quality/no-networkidle-wait — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-networkidle-wait
import { test, expect } from '@playwright/test';
await page.waitForLoadState('networkidle');
