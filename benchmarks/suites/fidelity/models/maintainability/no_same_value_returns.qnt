// Model of eslint-plugin-maintainability/no-same-value-returns.
// Written from docs/rules/no-same-value-returns.md: a function whose every `return` gives the
// same constant, or the same local that nothing changes between the returns, is reported when
// there are at least two returns and the end of the function is unreachable. Not reported:
// differing values, a local that is reassigned, a function that can run off its end, and a bare
// `return`.
module no_same_value_returns {
  type Value = SameLiteral | DiffLiteral | SameLocal | ChangedLocal
  type End = AllReturn | FallOff | BareReturn

  pure def reports(v: Value, e: End): bool =
    Set(SameLiteral, SameLocal).contains(v) and e == AllReturn

  var value: Value
  var end: End
  var verdict: bool

  action step = {
    nondet v = Set(SameLiteral, DiffLiteral, SameLocal, ChangedLocal).oneOf()
    nondet e = Set(AllReturn, FallOff, BareReturn).oneOf()
    all { value' = v, end' = e, verdict' = reports(v, e) }
  }

  action init = step
}
