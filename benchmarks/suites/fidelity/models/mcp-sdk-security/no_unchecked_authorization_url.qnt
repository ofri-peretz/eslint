// Model of eslint-plugin-mcp-sdk-security/no-unchecked-authorization-url (CWE-78,
// CVE-2025-6514). An OAuthClientProvider's `redirectToAuthorization(url)` is
// reported when the URL parameter, or a string/URL made only from it (`.href`,
// `.toString()`, a template, `String()`, `new URL()`), reaches a sink: the
// `open` package, a `child_process` call (an array element counts), or
// electron's `shell.openExternal`. A scheme allowlist anywhere in the method
// (`.protocol` compared with a string, `startsWith(literal)`, a regex
// literal's `.test`, `SET.has(url.protocol)`) silences it; a hostname check
// does not. An opaque call (a sanitizer) and a literal URL are not the URL.
// A non-sink electron call, an `open` from a relative module, and a file with
// no MCP package are not judged.
module no_unchecked_authorization_url {
  type Part = Flows | Guards | Wiring
  type Form = Param | Href | ToString | Template | Str | NewUrl | Sanitized | Literal
  type Sink = Open | Exec | SpawnArray | OpenExternal | NonSink | LocalOpen
  type Guard = NoGuard | ProtocolCheck | StartsWith | RegexTest | HasProtocol | HostnameOnly
  type File = Sdk | NoMcp

  pure def derived(f: Form): bool = f != Sanitized and f != Literal
  pure def sink(s: Sink): bool = s != NonSink and s != LocalOpen
  pure def checks(g: Guard): bool = g != NoGuard and g != HostnameOnly

  pure def reports(f: Form, s: Sink, g: Guard, fl: File): bool =
    fl == Sdk and derived(f) and sink(s) and not(checks(g))

  var part: Part
  var form: Form
  var snk: Sink
  var guard: Guard
  var file: File
  var verdict: bool

  action step = {
    nondet pt = Set(Flows, Guards, Wiring).oneOf()
    nondet f = (if (pt == Flows) Set(Param, Href, ToString, Template, Str, NewUrl, Sanitized, Literal) else Set(Href, ToString)).oneOf()
    nondet s = (if (pt == Flows) Set(Open, Exec, SpawnArray, OpenExternal, NonSink, LocalOpen) else Set(Open)).oneOf()
    nondet g = (if (pt == Guards) Set(NoGuard, ProtocolCheck, StartsWith, RegexTest, HasProtocol, HostnameOnly) else Set(NoGuard)).oneOf()
    nondet fl = (if (pt == Wiring) Set(Sdk, NoMcp) else Set(Sdk)).oneOf()
    all {
      part' = pt,
      form' = f,
      snk' = s,
      guard' = g,
      file' = fl,
      verdict' = reports(f, s, g, fl),
    }
  }

  action init = step
}
