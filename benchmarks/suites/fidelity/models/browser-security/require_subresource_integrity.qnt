// Model of eslint-plugin-browser-security/require-subresource-integrity (CWE-353).
// Contract (Rule Details): a script or stylesheet whose static URL is on another
// origin (https:// or //, host not loopback) and that never gets an integrity
// is reported, in JSX or built with document.createElement. A same-origin or
// loopback URL, a link that is not a stylesheet, and an element with integrity
// are not. An http:// URL belongs to the cleartext-transport rules.
module require_subresource_integrity {
  type Pos = JsxScript | JsxStylesheet | JsxIcon | ImperativeScript
  type Url = CrossOrigin | ProtoRel | SameOrigin | Loopback | Cleartext
  type Sri = Present | Absent

  pure def loads(p: Pos): bool = p != JsxIcon
  pure def foreign(u: Url): bool = u == CrossOrigin or u == ProtoRel

  pure def reports(p: Pos, u: Url, s: Sri): bool = loads(p) and foreign(u) and s == Absent

  var pos: Pos
  var url: Url
  var sri: Sri
  var verdict: bool

  action step = {
    nondet p = Set(JsxScript, JsxStylesheet, JsxIcon, ImperativeScript).oneOf()
    nondet u = Set(CrossOrigin, ProtoRel, SameOrigin, Loopback, Cleartext).oneOf()
    nondet s = Set(Present, Absent).oneOf()
    all { pos' = p, url' = u, sri' = s, verdict' = reports(p, u, s) }
  }

  action init = step
}
