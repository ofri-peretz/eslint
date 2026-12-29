// react-features/no-debounce-in-render — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/no-debounce-in-render
import debounce from 'lodash/debounce';
import { useMemo } from 'react';
export function Search({ query }) {
  const onChange = useMemo(() => debounce(query, 300), [query]);
  return <input onChange={onChange} />;
}
