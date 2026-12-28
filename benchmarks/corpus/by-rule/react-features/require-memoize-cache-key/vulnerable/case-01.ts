// react-features/require-memoize-cache-key — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/require-memoize-cache-key
import memoize from 'lodash/memoize';
export const price = memoize((id, currency) => id + currency);
