// Model of eslint-plugin-conventions/custom-error-definition.
// Written from docs/rules/custom-error-definition.md: Enforce a consistent shape for classes that extend `Error`.
module custom_error_definition {
  type Shape = NoName | BadClass | WrongName | NoSuper | Field | Ctor | NotError

  pure def reports(s: Shape): bool =
    Set(NoName, BadClass, WrongName, NoSuper).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(NoName, BadClass, WrongName, NoSuper, Field, Ctor, NotError).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
