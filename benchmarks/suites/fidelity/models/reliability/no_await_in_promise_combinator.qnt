// Model of eslint-plugin-reliability/no-await-in-promise-combinator.
// Written from docs/rules/no-await-in-promise-combinator.md: an element of the array literal
// passed to Promise.all, allSettled, any or race that is itself awaited runs before the
// combinator, so the work is serial. Reported: a direct or parenthesised `await` element, in
// either spelling of the method. Not reported: a plain promise element, an await inside a
// callback that builds the element, an array passed by name, a method on another object.
module no_await_in_promise_combinator {
  type Method = All | AllSettled | Any | Race | OtherObject
  type Spelling = Dot | Bracket
  type Element = AwaitDirect | AwaitParen | PlainPromise | AwaitInCallback
  type Arg = Literal | Named

  pure def reports(m: Method, e: Element, a: Arg): bool =
    m != OtherObject and a == Literal and Set(AwaitDirect, AwaitParen).contains(e)

  var method: Method
  var spelling: Spelling
  var element: Element
  var arg: Arg
  var verdict: bool

  action step = {
    nondet m = Set(All, AllSettled, Any, Race, OtherObject).oneOf()
    nondet s = Set(Dot, Bracket).oneOf()
    nondet e = Set(AwaitDirect, AwaitParen, PlainPromise, AwaitInCallback).oneOf()
    nondet a = Set(Literal, Named).oneOf()
    all { method' = m, spelling' = s, element' = e, arg' = a, verdict' = reports(m, e, a) }
  }

  action init = step
}
