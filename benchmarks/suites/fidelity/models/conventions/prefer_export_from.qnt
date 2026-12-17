// Model of eslint-plugin-conventions/prefer-export-from.
// Written from docs/rules/prefer-export-from.md: Prefer `export … from` over importing a binding only to export it.
module prefer_export_from {
  type Shape = Named | Default | Namespace | Local | Already | TypeOnly

  pure def reports(s: Shape): bool =
    Set(Named, Default, Namespace).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(Named, Default, Namespace, Local, Already, TypeOnly).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
