// react-a11y/no-broken-header-reference — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-a11y/no-broken-header-reference
export function People() {
  return (
    <table>
      <tr>
        <th id="name">Name</th>
      </tr>
      <tr>
        <td headers="name">Ada</td>
      </tr>
    </table>
  );
}
