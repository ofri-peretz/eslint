// Model of eslint-plugin-reliability/no-nested-then.
// Written from docs/rules/no-nested-then.md: a `.then()` / `.catch()` inside the callback of another `.then()` /
// `.catch()` is reported, unless an argument uses a parameter or local variable of that enclosing callback
// (the flat form cannot reach it). Not reported: `.finally()`, or an outer method that is not then/catch.
module no_nested_then {
  type Outer = OThen | OCatch | OFinally | OMap
  type Inner = IThen | ICatch | IFinally
  type Uses = UNone | UParam | ULocal | UOutside

  pure def reports(outer: Outer, inner: Inner, uses: Uses): bool =
    Set(OThen, OCatch).contains(outer) and Set(IThen, ICatch).contains(inner) and Set(UNone, UOutside).contains(uses)

  var outer: Outer
  var inner: Inner
  var uses: Uses
  var verdict: bool

  action step = {
    nondet outer0 = Set(OThen, OCatch, OFinally, OMap).oneOf()
    nondet inner0 = Set(IThen, ICatch, IFinally).oneOf()
    nondet uses0 = Set(UNone, UParam, ULocal, UOutside).oneOf()
    all { outer' = outer0, inner' = inner0, uses' = uses0, verdict' = reports(outer0, inner0, uses0) }
  }

  action init = step
}
