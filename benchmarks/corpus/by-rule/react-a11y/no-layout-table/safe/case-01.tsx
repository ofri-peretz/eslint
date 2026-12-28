// react-a11y/no-layout-table — true negative
// @origin       rule-docs
// @caution      Written by the rule's author, so it cannot measure precision.
// This MUST NOT be flagged by react-a11y/no-layout-table
export function Layout() {
  return (
    <div className="grid">
      <nav>Menu</nav>
      <main>Page</main>
    </div>
  );
}
