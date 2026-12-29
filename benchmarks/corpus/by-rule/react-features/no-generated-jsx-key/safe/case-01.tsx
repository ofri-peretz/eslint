// react-features/no-generated-jsx-key — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/no-generated-jsx-key
export const List = ({ items }) => (
  <ul>
    {items.map((i) => (
      <li key={i.id}>{i.name}</li>
    ))}
  </ul>
);
