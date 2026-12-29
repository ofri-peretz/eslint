// Model of eslint-plugin-maintainability/max-lines.
// Written from docs/rules/max-lines.md.
module max_lines {
  type Shape = Over | AtLimit | Blank | Comments | MultiLine

  pure def reports(s: Shape): bool = Set(Over, MultiLine).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Over, AtLimit, Blank, Comments, MultiLine).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
