// react-a11y/no-headerless-table — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-a11y/no-headerless-table
export function People() {
  return (
    <table>
      <tbody>
        <tr>
          <td>Ada</td>
          <td>36</td>
        </tr>
      </tbody>
    </table>
  );
}
