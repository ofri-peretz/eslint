// react-features/require-readonly-props — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-features/require-readonly-props
type Props = { name: string };
export function Hello(props: Props) {
  return <p>{props.name}</p>;
}
