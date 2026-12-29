// react-features/no-set-state-to-current-value — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/no-set-state-to-current-value
import { useState } from 'react';
export function useName() {
  const [name, setName] = useState('');
  return (next) => setName(next);
}
