// Model of eslint-plugin-reliability/no-equality-loop-exit.
// Written from docs/rules/no-equality-loop-exit.md: a `for` loop whose test compares its stepped
// counter with `==`, `!=`, `===` or `!==` is reported. Not reported: a relational test, a test on
// a variable the update does not step (the counter may sit on either side of the test), and the one loop that cannot skip its bound: `!=`/`!==`,
// a step of exactly one, a literal start and a literal end with the step heading toward the end,
// and a body that never touches the counter.
module no_equality_loop_exit {
  type Op = Eq | StrictEq | Ne | StrictNe | Lt
  type Step = Inc | Dec | AddOne | SubOne | AddThree
  type Start = StartLow | StartHigh | StartVar
  type End = EndLow | EndHigh | EndVar
  type Use = Untouched | Touched
  type Tested = Counter | Other
  type Side = CounterLeft | CounterRight

  pure def up(s: Step): bool = Set(Inc, AddOne, AddThree).contains(s)

  pure def cannotSkip(o: Op, s: Step, b: Start, e: End, u: Use): bool =
    Set(Ne, StrictNe).contains(o) and s != AddThree and u == Untouched and
      ((b == StartLow and e == EndHigh and up(s)) or (b == StartHigh and e == EndLow and not(up(s))))

  pure def reports(o: Op, s: Step, b: Start, e: End, u: Use, t: Tested): bool =
    o != Lt and t == Counter and not(cannotSkip(o, s, b, e, u))

  var op: Op
  var stepKind: Step
  var start: Start
  var end: End
  var use: Use
  var tested: Tested
  var side: Side
  var verdict: bool

  action step = {
    nondet o = Set(Eq, StrictEq, Ne, StrictNe, Lt).oneOf()
    nondet s = Set(Inc, Dec, AddOne, SubOne, AddThree).oneOf()
    nondet b = Set(StartLow, StartHigh, StartVar).oneOf()
    nondet e = Set(EndLow, EndHigh, EndVar).oneOf()
    nondet u = Set(Untouched, Touched).oneOf()
    nondet t = Set(Counter, Other).oneOf()
    nondet d = Set(CounterLeft, CounterRight).oneOf()
    all {
      op' = o, stepKind' = s, start' = b, end' = e, use' = u, tested' = t, side' = d,
      verdict' = reports(o, s, b, e, u, t),
    }
  }

  action init = step
}
