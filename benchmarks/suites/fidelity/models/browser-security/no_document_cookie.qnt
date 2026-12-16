// Model of eslint-plugin-browser-security/no-document-cookie (CWE-1004).
// Writing document.cookie (plain, compound, through window/globalThis, or by a
// string key) is reported: use the Cookie Store API. Reading it, writing the
// cookie property of another object, and cookieStore.set are not.
module no_document_cookie {
  type Form = Assign | WindowAssign | Compound | Bracket | Read | OtherObject | CookieStore | OtherKey

  pure def writes(f: Form): bool =
    f == Assign or f == WindowAssign or f == Compound or f == Bracket

  var f: Form
  var verdict: bool

  action step = {
    nondet ff = Set(Assign, WindowAssign, Compound, Bracket, Read, OtherObject, CookieStore, OtherKey).oneOf()
    all { f' = ff, verdict' = writes(ff) }
  }

  action init = step
}
