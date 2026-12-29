// react-features/no-state-set-during-render — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/no-state-set-during-render
import { useState } from 'react';
export function Counter() {
  const [count, setCount] = useState(0);
  setCount(count + 1);
  return <p>{count}</p>;
}
