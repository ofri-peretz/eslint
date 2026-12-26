// Model of eslint-plugin-reliability/no-array-concat-in-loop.
// Written from docs/rules/no-array-concat-in-loop.md: `a = a.concat(x)` in a loop copies the whole array on
// every pass. Reported when `a` is a `let` that starts as `[]` outside the nearest loop. Not reported: an
// accumulator that starts non-empty or unknown, one declared inside the loop body, no loop, a concat
// assigned to another variable, and `push`.
module no_array_concat_in_loop {
  type Start = Empty | NonEmpty | Call
  type Loop = ForOf | While | NoLoop
  type Place = Outside | InBody
  type Stmt = Accumulate | OtherTarget | Push

  pure def reports(start: Start, loop: Loop, place: Place, stmt: Stmt): bool =
    start == Empty and loop != NoLoop and place == Outside and stmt == Accumulate

  var start: Start
  var loop: Loop
  var place: Place
  var stmt: Stmt
  var verdict: bool

  action step = {
    nondet start0 = Set(Empty, NonEmpty, Call).oneOf()
    nondet loop0 = Set(ForOf, While, NoLoop).oneOf()
    nondet place0 = Set(Outside, InBody).oneOf()
    nondet stmt0 = Set(Accumulate, OtherTarget, Push).oneOf()
    all { start' = start0, loop' = loop0, place' = place0, stmt' = stmt0, verdict' = reports(start0, loop0, place0, stmt0) }
  }

  action init = step
}
