// Model of eslint-plugin-browser-security/no-unsafe-dompurify-config (CWE-79).
// Contract (Rule Details): an option that gives back what DOMPurify removes, in
// the config of a sanitize() call on a purifier that comes from the dompurify
// package (import, require, an instance made with a window), is reported. A
// local purifier or a safe value is not. `strict` (default false) adds form /
// style tags, WHOLE_DOCUMENT true and RETURN_TRUSTED_TYPE false.
module no_unsafe_dompurify_config {
  type Opt = AllowUnknown | SanitizeDom | SafeForXml | AddTags | AllowedTags | AddAttr
           | AllowedAttr | Srcdoc | UriSafeAttr | UriRegexp | UriUnanchored | UriAlternation
           | StrictTags | WholeDocument | TrustedType
  type Setting = Unsafe | Safe
  type Src = Package | Required | Instance | Direct | ConstConfig | Local

  pure def reports(o: Opt, v: Setting, s: Src, strict: bool): bool = and {
    s != Local,
    v == Unsafe,
    Set(StrictTags, WholeDocument, TrustedType).contains(o) implies strict,
  }

  var opt: Opt
  var setting: Setting
  var src: Src
  var strict: bool
  var verdict: bool

  action step = {
    nondet o = Set(AllowUnknown, SanitizeDom, SafeForXml, AddTags, AllowedTags, AddAttr, AllowedAttr,
                   Srcdoc, UriSafeAttr, UriRegexp, UriUnanchored, UriAlternation, StrictTags,
                   WholeDocument, TrustedType).oneOf()
    nondet v = Set(Unsafe, Safe).oneOf()
    nondet s = Set(Package, Required, Instance, Direct, ConstConfig, Local).oneOf()
    nondet st = Set(true, false).oneOf()
    all { opt' = o, setting' = v, src' = s, strict' = st, verdict' = reports(o, v, s, st) }
  }

  action init = step
}
