// test-quality/no-mismatched-presence-query — true positive
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by test-quality/no-mismatched-presence-query
import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
expect(screen.queryByText('a')).toBeInTheDocument();
