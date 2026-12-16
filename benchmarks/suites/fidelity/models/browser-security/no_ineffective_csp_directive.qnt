// Model of eslint-plugin-browser-security/no-ineffective-csp-directive (CWE-693).
// frame-ancestors, report-uri, report-to and sandbox are ignored when the
// policy is delivered in a <meta http-equiv> tag, so the protection the
// author wrote is not applied. Reported for a static policy in a CSP meta
// (JSX or DOM). Any other directive, another element, a meta that is not a CSP
// and a dynamic policy are not.
module no_ineffective_csp_directive {
  type Directive = None | FrameAncestors | ReportUri | ReportTo | Sandbox | ScriptSrc | SandboxLookalike | Dynamic
  type Host = MetaJsx | MetaJsxReportOnly | MetaDom | MetaSetAttribute | MetaNoEquiv | DivJsx

  pure def ineffective(d: Directive): bool =
    d == FrameAncestors or d == ReportUri or d == ReportTo or d == Sandbox

  pure def isCsp(h: Host): bool =
    h == MetaJsx or h == MetaJsxReportOnly or h == MetaDom or h == MetaSetAttribute

  var d: Directive
  var h: Host
  var verdict: bool

  action step = {
    nondet dd = Set(None, FrameAncestors, ReportUri, ReportTo, Sandbox, ScriptSrc, SandboxLookalike, Dynamic).oneOf()
    nondet hh = Set(MetaJsx, MetaJsxReportOnly, MetaDom, MetaSetAttribute, MetaNoEquiv, DivJsx).oneOf()
    all { d' = dd, h' = hh, verdict' = (ineffective(dd) and isCsp(hh)) }
  }

  action init = step
}
