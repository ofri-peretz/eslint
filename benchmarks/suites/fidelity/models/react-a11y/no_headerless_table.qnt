// Model of eslint-plugin-react-a11y/no-headerless-table.
// A data <table> needs a row of only <th> or a column that is <th> in every row.
// Hidden, presentational and not-fully-written tables are skipped.
module no_headerless_table {
  type Grid = AllTd | HeadRow | HeadColumn | Partial | SpanColumn | Mapped | Child | ExprRows | DirectRows
  type Exempt = Plain | Presentation | NoneRole | DynRole | AriaHidden | HiddenAttr | InHidden | GridRole

  pure def reports(grid: Grid, exempt: Exempt): bool =
    Set(AllTd, Partial, DirectRows).contains(grid) and Set(Plain, GridRole).contains(exempt)

  var grid: Grid
  var exempt: Exempt
  var verdict: bool

  action step = {
    nondet grid0 = Set(AllTd, HeadRow, HeadColumn, Partial, SpanColumn, Mapped, Child, ExprRows, DirectRows).oneOf()
    nondet exempt0 = Set(Plain, Presentation, NoneRole, DynRole, AriaHidden, HiddenAttr, InHidden, GridRole).oneOf()
    all { grid' = grid0, exempt' = exempt0, verdict' = reports(grid0, exempt0) }
  }

  action init = step
}
