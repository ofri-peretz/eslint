// Model of eslint-plugin-reliability/no-single-promise-combinator.
// Written from docs/rules/no-single-promise-combinator.md: Promise.all, any or race over an
// array literal of exactly one element waits for that one promise. Reported: a one-element
// literal, in either spelling of the method. Not reported: allSettled (it turns a rejection
// into a result), two elements, an empty array, a spread element, another object's method.
module no_single_promise_combinator {
  type Method = All | AllSettled | Any | Race | OtherObject
  type Spelling = Dot | Bracket
  type Items = One | Two | Empty | Spread

  pure def reports(m: Method, i: Items): bool =
    Set(All, Any, Race).contains(m) and i == One

  var method: Method
  var spelling: Spelling
  var items: Items
  var verdict: bool

  action step = {
    nondet m = Set(All, AllSettled, Any, Race, OtherObject).oneOf()
    nondet s = Set(Dot, Bracket).oneOf()
    nondet i = Set(One, Two, Empty, Spread).oneOf()
    all { method' = m, spelling' = s, items' = i, verdict' = reports(m, i) }
  }

  action init = step
}
