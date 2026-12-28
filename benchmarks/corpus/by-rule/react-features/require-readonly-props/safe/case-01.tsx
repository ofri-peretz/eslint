// react-features/require-readonly-props — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-features/require-readonly-props
type Props = { name: string };
export function Hello(props: Readonly<Props>) {
  return <p>{props.name}</p>;
}
