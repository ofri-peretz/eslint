// Model of eslint-plugin-react-a11y/no-layout-table.
// A <table> with role="presentation" or "none" (any case) is used for layout. A
// role the file cannot know, and components, are silent.
module no_layout_table {
  type Role = Presentation | NoneRole | Upper | Braced | Grid | NoRole | Dynamic
  type El = Table | Component | Div

  pure def reports(role: Role, el: El): bool =
    el == Table and Set(Presentation, NoneRole, Upper, Braced).contains(role)

  var role: Role
  var el: El
  var verdict: bool

  action step = {
    nondet role0 = Set(Presentation, NoneRole, Upper, Braced, Grid, NoRole, Dynamic).oneOf()
    nondet el0 = Set(Table, Component, Div).oneOf()
    all { role' = role0, el' = el0, verdict' = reports(role0, el0) }
  }

  action init = step
}
