// react-a11y/no-headerless-table — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-a11y/no-headerless-table
export function People() {
  return (
    <table>
      <tbody>
        <tr>
          <th>Name</th>
          <th>Age</th>
        </tr>
        <tr>
          <td>Ada</td>
          <td>36</td>
        </tr>
      </tbody>
    </table>
  );
}
