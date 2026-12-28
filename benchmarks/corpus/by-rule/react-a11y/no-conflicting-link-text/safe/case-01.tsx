// react-a11y/no-conflicting-link-text — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-a11y/no-conflicting-link-text
export function Plans() {
  return (
    <nav>
      <a href="/plans/basic">View basic plans</a>
      <a href="/plans/pro">View pro plans</a>
    </nav>
  );
}
