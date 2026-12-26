// Model of eslint-plugin-reliability/no-stateful-global-regex.
// A regex with the `g` or `y` flag keeps `lastIndex` between calls. Reported:
// `g` together with `y` (however the regex is built), and a global regex run in
// a loop CONDITION where it is rebuilt on every iteration. Reported when a
// global (non-sticky) regex held in a variable is run on two different inputs
// with no reset. Not reported: a sticky-only regex, one input, the same input
// twice, a `lastIndex = 0` reset, a reset by running it on the empty string, and
// a variable-held regex used in a loop condition (it runs to the end).
module no_stateful_global_regex {
  type Flags = Plain | G | Y | GY
  type Form = Literal | Constructor
  type Holder = Inline | Variable
  type Use = Unused | LoopCondition | TwoInputs | SameInputTwice | TwoInputsWithReset | TwoInputsWithEmptyReset

  pure def hasG(f: Flags): bool = Set(G, GY).contains(f)

  pure def reports(f: Flags, h: Holder, u: Use): bool =
    f == GY or
    (hasG(f) and h == Inline and u == LoopCondition) or
    (f == G and h == Variable and u == TwoInputs)

  var flags: Flags
  var form: Form
  var holder: Holder
  var use: Use
  var verdict: bool

  action step = {
    nondet f = Set(Plain, G, Y, GY).oneOf()
    nondet m = Set(Literal, Constructor).oneOf()
    nondet h = Set(Inline, Variable).oneOf()
    nondet u = Set(Unused, LoopCondition, TwoInputs, SameInputTwice, TwoInputsWithReset, TwoInputsWithEmptyReset).oneOf()
    all { flags' = f, form' = m, holder' = h, use' = u, verdict' = reports(f, h, u) }
  }

  action init = step
}
