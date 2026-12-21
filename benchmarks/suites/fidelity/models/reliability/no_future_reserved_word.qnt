// Model of eslint-plugin-reliability/no-future-reserved-word.
// A word the language reserves (`package`, `interface`, `let`, `static`,
// `yield`, `await`, ...) must not be the NAME OF A BINDING: a variable, a
// parameter, a function, a catch parameter or a destructuring alias. The same
// word as a property key, a member access or a method name is not a binding
// and is fine, and so is a name that merely contains a reserved word.
module no_future_reserved_word {
  type Word = Package | Interface | Let | Static | Yield | Await | PackageName | Awaiting
  type Pos = VarName | Param | FunctionName | CatchParam | DestructAlias | PropertyKey | MemberAccess | MethodName

  pure def reservedWord(w: Word): bool = not(Set(PackageName, Awaiting).contains(w))
  pure def isBinding(p: Pos): bool =
    Set(VarName, Param, FunctionName, CatchParam, DestructAlias).contains(p)

  pure def reports(w: Word, p: Pos): bool = reservedWord(w) and isBinding(p)

  var word: Word
  var pos: Pos
  var verdict: bool

  action step = {
    nondet w = Set(Package, Interface, Let, Static, Yield, Await, PackageName, Awaiting).oneOf()
    nondet p = Set(VarName, Param, FunctionName, CatchParam, DestructAlias, PropertyKey, MemberAccess, MethodName).oneOf()
    all { word' = w, pos' = p, verdict' = reports(w, p) }
  }

  action init = step
}
