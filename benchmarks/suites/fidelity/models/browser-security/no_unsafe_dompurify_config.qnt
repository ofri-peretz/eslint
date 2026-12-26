// Model of eslint-plugin-browser-security/no-unsafe-dompurify-config (CWE-79).
// Contract (Rule Details): an option that gives back what DOMPurify removes
// (ALLOW_UNKNOWN_PROTOCOLS true, SANITIZE_DOM false, script-like tags, event
// handler attributes, a URI regexp that accepts javascript:) in the config of a
// sanitize() call on a value that comes from the dompurify package is reported.
// The same option on a value that does not come from the package, or a safe
// value of the option, is not.
module no_unsafe_dompurify_config {
  type Opt = AllowUnknown | SanitizeDom | AddTags | AddAttr | UriRegexp
  type Setting = Unsafe | Safe
  type Src = Package | Local

  pure def reports(o: Opt, v: Setting, s: Src): bool = s == Package and v == Unsafe

  var opt: Opt
  var setting: Setting
  var src: Src
  var verdict: bool

  action step = {
    nondet o = Set(AllowUnknown, SanitizeDom, AddTags, AddAttr, UriRegexp).oneOf()
    nondet v = Set(Unsafe, Safe).oneOf()
    nondet s = Set(Package, Local).oneOf()
    all { opt' = o, setting' = v, src' = s, verdict' = reports(o, v, s) }
  }

  action init = step
}
