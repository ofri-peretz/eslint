// Model of eslint-plugin-reliability/no-loop-counter-reassignment.
// Written from docs/rules/no-loop-counter-reassignment.md: a plain `=` to a `for` loop's counter
// inside that loop's body (directly or inside a nested loop) is reported, unless the same block
// holds `arr.splice(counter, …)` as a direct statement (the index re-check after a removal). Any
// write to an outer counter in a nested loop's update clause is reported, splice or not.
// Not reported: `+=` / `++` skip-ahead in the body, another variable, a write inside a closure,
// or a write after the loop.
module no_loop_counter_reassignment {
  type Write = Assign | Compound | Increment
  type Target = Counter | Other
  type Place = Body | InnerBody | InnerUpdate | Closure | After
  type Splice = NoSplice | Sibling | InBranch | OtherIndex

  pure def reports(w: Write, t: Target, p: Place, s: Splice): bool =
    t == Counter and (
      p == InnerUpdate or
      (w == Assign and Set(Body, InnerBody).contains(p) and s != Sibling)
    )

  var write: Write
  var target: Target
  var place: Place
  var splice: Splice
  var verdict: bool

  action step = {
    nondet w = Set(Assign, Compound, Increment).oneOf()
    nondet t = Set(Counter, Other).oneOf()
    nondet p = Set(Body, InnerBody, InnerUpdate, Closure, After).oneOf()
    nondet s = Set(NoSplice, Sibling, InBranch, OtherIndex).oneOf()
    all { write' = w, target' = t, place' = p, splice' = s, verdict' = reports(w, t, p, s) }
  }

  action init = step
}
