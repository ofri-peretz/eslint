// react-features/no-debounce-in-render — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/no-debounce-in-render
import debounce from 'lodash/debounce';
export function Search({ query }) {
  const onChange = debounce(query, 300);
  return <input onChange={onChange} />;
}
