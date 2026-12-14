// Model of eslint-plugin-browser-security/no-javascript-url (CWE-79).
// A static string whose URL-parsed form starts with `javascript:` (leading C0
// control or space stripped, tab/newline removed, any case) is reported when
// it flows into a navigation sink: a JSX href/action, an href/src assignment,
// location.assign, window.open or setAttribute('href'). The same string in a
// non-URL attribute, a sanitizer's replace call or a startsWith guard is not a
// sink, and a safe scheme or a dynamic value is never reported.
module no_javascript_url {
  type Scheme = Plain | Upper | LeadingSpace | LeadingControl | InnerTab | InnerNewline | Https | Mailto | Dynamic | Prefixed
  type Sink = JsxHref | JsxAction | AssignHref | AssignSrc | LocationAssign | WindowOpen | SetAttrHref | JsxTitle | ReplaceCall | StartsWithGuard | SetAttrTitle

  pure def isJs(s: Scheme): bool =
    s == Plain or s == Upper or s == LeadingSpace or s == LeadingControl or s == InnerTab or s == InnerNewline

  pure def isSink(k: Sink): bool =
    k == JsxHref or k == JsxAction or k == AssignHref or k == AssignSrc
    or k == LocationAssign or k == WindowOpen or k == SetAttrHref

  var s: Scheme
  var k: Sink
  var verdict: bool

  action step = {
    nondet ss = Set(Plain, Upper, LeadingSpace, LeadingControl, InnerTab, InnerNewline, Https, Mailto, Dynamic, Prefixed).oneOf()
    nondet kk = Set(JsxHref, JsxAction, AssignHref, AssignSrc, LocationAssign, WindowOpen, SetAttrHref, JsxTitle, ReplaceCall, StartsWithGuard, SetAttrTitle).oneOf()
    all { s' = ss, k' = kk, verdict' = (isJs(ss) and isSink(kk)) }
  }

  action init = step
}
