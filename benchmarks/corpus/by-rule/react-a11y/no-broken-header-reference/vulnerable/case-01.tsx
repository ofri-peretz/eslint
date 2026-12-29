// react-a11y/no-broken-header-reference — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-a11y/no-broken-header-reference
export function People() {
  return (
    <table>
      <tr>
        <th id="name">Name</th>
      </tr>
      <tr>
        <td headers="nmae">Ada</td>
      </tr>
    </table>
  );
}
