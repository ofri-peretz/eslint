// Model of eslint-plugin-reliability/no-impossible-char-comparison.
// Written from docs/rules/no-impossible-char-comparison.md: a single character read from a string
// (`s[0]`, `s.at(0)`, `s.charAt(0)`) can never equal, or always differs from, a static string of
// two or more characters; an equality test (`===`, `!=`) between them is reported. The string must be
// provably a string: a literal, a `const` bound to one, or `String(x)`. Not reported: a variable
// index, an unknown or only type-annotated subject, a one-character or empty comparand, a
// non-string comparand, or an ordering operator.
module no_impossible_char_comparison {
  type Access = Index0 | IndexVar | At | CharAt
  type Subject = StrLit | ConstStr | StringCall | TypedParam | Unknown
  type Other = One | Two | Empty | Tpl | Num
  type Op = StrictEq | LooseNe | Less
  type Side = Left | Right

  pure def reports(a: Access, s: Subject, o: Other, op: Op): bool =
    Set(Index0, At, CharAt).contains(a) and Set(StrLit, ConstStr, StringCall).contains(s) and
    Set(Two, Tpl).contains(o) and op != Less

  var access: Access
  var subject: Subject
  var other: Other
  var op: Op
  var side: Side
  var verdict: bool

  action step = {
    nondet a = Set(Index0, IndexVar, At, CharAt).oneOf()
    nondet s = Set(StrLit, ConstStr, StringCall, TypedParam, Unknown).oneOf()
    nondet o = Set(One, Two, Empty, Tpl, Num).oneOf()
    nondet p = Set(StrictEq, LooseNe, Less).oneOf()
    nondet d = Set(Left, Right).oneOf()
    all { access' = a, subject' = s, other' = o, op' = p, side' = d, verdict' = reports(a, s, o, p) }
  }

  action init = step
}
