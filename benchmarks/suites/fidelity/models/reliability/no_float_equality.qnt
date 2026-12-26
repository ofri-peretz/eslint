// Model of eslint-plugin-reliability/no-float-equality.
// Equality on a value that is provably a float with no exact binary form is
// unreliable (0.1 + 0.2 !== 0.3). Reported: `===`, `!==`, `==`, a `switch` case,
// a pair of range comparisons that collapse to equality, and a test-runner
// equality matcher. Not reported: an operand that is exact in binary (an integer,
// 0.5, 3 / 2, arithmetic landing on an integer), a `let` (it may change), ordering
// comparisons, a range with two different bounds, and `toBeCloseTo`.
module no_float_equality {
  type Operand = Integer | ExactFraction | InexactDecimal | InexactQuotient | ExactQuotient | InexactSum | IntegerSum | NegatedInexact | CastInexact | ConstInexact | ConstInteger | LetInexact
  type Context = Strict | NotStrict | Loose | Less | SwitchCase | RangeSame | RangeDifferent | ExpectToBe | ExpectToBeCloseTo

  pure def isFloat(o: Operand): bool =
    Set(InexactDecimal, InexactQuotient, InexactSum, NegatedInexact, CastInexact, ConstInexact).contains(o)

  pure def isEquality(c: Context): bool =
    Set(Strict, NotStrict, Loose, SwitchCase, RangeSame, ExpectToBe).contains(c)

  pure def reports(o: Operand, c: Context): bool = isFloat(o) and isEquality(c)

  var operand: Operand
  var context: Context
  var verdict: bool

  action step = {
    nondet o = Set(Integer, ExactFraction, InexactDecimal, InexactQuotient, ExactQuotient, InexactSum, IntegerSum, NegatedInexact, CastInexact, ConstInexact, ConstInteger, LetInexact).oneOf()
    nondet c = Set(Strict, NotStrict, Loose, Less, SwitchCase, RangeSame, RangeDifferent, ExpectToBe, ExpectToBeCloseTo).oneOf()
    all { operand' = o, context' = c, verdict' = reports(o, c) }
  }

  action init = step
}
