// Model of eslint-plugin-reliability/no-unthrown-error.
// `new ValidationError('bad')` as a statement builds the error and drops it; the
// code goes on as if the check passed. Reported: an expression statement that is a
// `new` of a name ending in Error or Exception (`errors.NotFoundException` too).
// Not reported: a thrown, returned, assigned or passed error, and `new` of any other
// name.
module no_unthrown_error {
  type Shape = NewError | NewException | MemberError | Thrown | Assigned | Passed | OtherClass

  pure def reports(s: Shape): bool = Set(NewError, NewException, MemberError).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(NewError, NewException, MemberError, Thrown, Assigned, Passed, OtherClass).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
