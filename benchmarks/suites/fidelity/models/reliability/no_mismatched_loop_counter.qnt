// Model of eslint-plugin-reliability/no-mismatched-loop-counter.
// Written from docs/rules/no-mismatched-loop-counter.md: a `for` loop whose test reads one
// variable while its update changes another cannot end the way it reads. Reported: both parts
// name something and they share no name. Not reported: the same variable in both, or no
// update at all. `j = x++` changes both `j` and `x`.
module no_mismatched_loop_counter {
  type Name = I | J
  type Update = UpdatesI | UpdatesJ | NoUpdate
  type Step = Increment | AddAssign | NestedInJ

  pure def reports(t: Name, u: Update, k: Step): bool =
    ((u == UpdatesI and t != I) or (u == UpdatesJ and t != J)) and
    not(k == NestedInJ and t == J)

  var tested: Name
  var update: Update
  var step_kind: Step
  var verdict: bool

  action step = {
    nondet t = Set(I, J).oneOf()
    nondet u = Set(UpdatesI, UpdatesJ, NoUpdate).oneOf()
    nondet k = Set(Increment, AddAssign, NestedInJ).oneOf()
    all { tested' = t, update' = u, step_kind' = k, verdict' = reports(t, u, k) }
  }

  action init = step
}
