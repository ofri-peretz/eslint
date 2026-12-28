// Model of eslint-plugin-modernization/prefer-default-parameters.
// Written from docs/rules/prefer-default-parameters.md: Prefer default parameters and destructuring defaults over fallbacks in the function body.
module prefer_default_parameters {
  type Shape = NullishAssign | NullishOp | ArrowAssign | Dynamic | NotFirst | NotLast | UntypedOr | ReadFallback

  pure def reports(s: Shape): bool =
    Set(NullishAssign, NullishOp, ArrowAssign, UntypedOr, ReadFallback).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(NullishAssign, NullishOp, ArrowAssign, Dynamic, NotFirst, NotLast, UntypedOr, ReadFallback).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
