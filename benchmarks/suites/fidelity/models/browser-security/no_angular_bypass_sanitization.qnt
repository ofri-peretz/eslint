// Model of eslint-plugin-browser-security/no-angular-bypass-sanitization (CWE-79).
// Contract (Rule Details): bypassSecurityTrust* called on a DomSanitizer from
// @angular/platform-browser with anything but a string constant is reported. A
// string literal argument, a receiver typed as something other than that
// DomSanitizer, or one imported from another module is not.
module no_angular_bypass_sanitization {
  type Method = Html | Url
  type Arg = Dynamic | Literal
  type Recv = Typed | Untyped
  type Src = Angular | Local

  pure def reports(a: Arg, r: Recv, s: Src): bool = a == Dynamic and r == Typed and s == Angular

  var method: Method
  var arg: Arg
  var recv: Recv
  var src: Src
  var verdict: bool

  action step = {
    nondet m = Set(Html, Url).oneOf()
    nondet a = Set(Dynamic, Literal).oneOf()
    nondet r = Set(Typed, Untyped).oneOf()
    nondet s = Set(Angular, Local).oneOf()
    all { method' = m, arg' = a, recv' = r, src' = s, verdict' = reports(a, r, s) }
  }

  action init = step
}
