// Model of eslint-plugin-modernization/prefer-string-trim-start-end.
// Written from docs/rules/prefer-string-trim-start-end.md: Prefer `trimStart()` and `trimEnd()` over the legacy `trimLeft()` and `trimRight()`.
module prefer_string_trim_start_end {
  type Shape = TrimLeft | TrimRight | TrimStart | TrimEnd | Trim | WithArg | Computed | Bare

  pure def reports(s: Shape): bool =
    Set(TrimLeft, TrimRight).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(TrimLeft, TrimRight, TrimStart, TrimEnd, Trim, WithArg, Computed, Bare).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
