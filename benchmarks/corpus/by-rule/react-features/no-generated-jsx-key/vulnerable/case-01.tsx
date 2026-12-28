// react-features/no-generated-jsx-key — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/no-generated-jsx-key
export const List = ({ items }) => (
  <ul>
    {items.map((i) => (
      <li key={Math.random()}>{i}</li>
    ))}
  </ul>
);
