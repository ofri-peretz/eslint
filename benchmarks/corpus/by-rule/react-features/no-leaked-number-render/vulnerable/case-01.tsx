// react-features/no-leaked-number-render — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/no-leaked-number-render
declare const items: string[];
export const A = () => <div>{items.length && <ul />}</div>;
