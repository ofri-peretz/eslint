// react-a11y/no-layout-table — true positive
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST be flagged by react-a11y/no-layout-table
export function Layout() {
  return (
    <table role="presentation">
      <tr>
        <td>Menu</td>
        <td>Page</td>
      </tr>
    </table>
  );
}
