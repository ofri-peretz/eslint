// Model of eslint-plugin-conventions/no-non-function-verb-prefix.
// A name that starts with a verb (getUser, createId) must hold a function, not data.
// Without type information only a literal, array or object initializer proves a non-function;
// the typed half is covered by no-non-function-verb-prefix.typed.test.ts.
module no_non_function_verb_prefix {
  type Name = Verbed | VerbOnly | Lookalike | Plain
  type Init = Str | Num | Arr | Obj | Arrow | Call

  pure def reports(name: Name, initializer: Init): bool =
    name == Verbed and Set(Str, Num, Arr, Obj).contains(initializer)

  var name: Name
  var initializer: Init
  var verdict: bool

  action step = {
    nondet x_name = Set(Verbed, VerbOnly, Lookalike, Plain).oneOf()
    nondet x_initializer = Set(Str, Num, Arr, Obj, Arrow, Call).oneOf()
    all { name' = x_name, initializer' = x_initializer, verdict' = reports(x_name, x_initializer) }
  }

  action init = step
}
