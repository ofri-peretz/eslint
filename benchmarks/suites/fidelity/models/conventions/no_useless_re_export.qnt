// Model of eslint-plugin-conventions/no-useless-re-export.
// Written from docs/rules/no-useless-re-export.md: Disallow `export { a } from 'x'` next to `export * from 'x'`.
module no_useless_re_export {
  type Shape = Dup | DupFirst | Default | Renamed | OtherSource | NoWildcard

  pure def reports(s: Shape): bool =
    Set(Dup, DupFirst).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Dup, DupFirst, Default, Renamed, OtherSource, NoWildcard).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
