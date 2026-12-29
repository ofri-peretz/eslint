// test-quality/no-invalid-disappearance-query — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-invalid-disappearance-query
import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
await waitForElementToBeRemoved(() => screen.queryByText('a'));
