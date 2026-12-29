// test-quality/no-invalid-disappearance-query — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-invalid-disappearance-query
import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
await waitForElementToBeRemoved(() => screen.getByText('a'));
