// react-features/no-leaked-number-render — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/no-leaked-number-render
declare const items: string[];
export const A = () => <div>{items.length > 0 && <ul />}</div>;
