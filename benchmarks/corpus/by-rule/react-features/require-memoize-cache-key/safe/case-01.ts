// react-features/require-memoize-cache-key — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/require-memoize-cache-key
import memoize from 'lodash/memoize';
export const price = memoize(
  (id, currency) => id + currency,
  (id, currency) => `${id}:${currency}`,
);
