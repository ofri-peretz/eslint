// test-quality/no-mismatched-presence-query — true negative
// @origin       rule-tests
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by test-quality/no-mismatched-presence-query
import { screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
expect(screen.getByText('a')).toBeInTheDocument();
