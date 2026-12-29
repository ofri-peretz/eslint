// react-a11y/no-conflicting-link-text — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-a11y/no-conflicting-link-text
export function Plans() {
  return (
    <nav>
      <a href="/plans/basic">View plans</a>
      <a href="/plans/pro">View plans</a>
    </nav>
  );
}
