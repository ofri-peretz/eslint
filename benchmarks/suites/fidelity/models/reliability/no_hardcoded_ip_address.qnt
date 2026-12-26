// Model of eslint-plugin-reliability/no-hardcoded-ip-address.
// A string whose WHOLE value is an IP address is a deployment detail baked into
// the code. Not reported: loopback, the unspecified address and the documentation
// ranges (their meaning is fixed by the IP standards), text that is more than an
// address (a port, a scheme, a version), a template with an interpolation, a
// tagged template, and test files.
module no_hardcoded_ip_address {
  type Value = Public4 | Private4 | OctalDotted | Cidr | Public6 | Loopback4 | Unspecified4 | Doc4 | Loopback6 | Version | WithPort | Hostname
  type Pos = StringLiteral | PlainTemplate | InterpolatedTemplate | TaggedTemplate
  type File = App | Test

  pure def isDeploymentAddress(v: Value): bool =
    Set(Public4, Private4, OctalDotted, Cidr, Public6).contains(v)

  pure def reports(v: Value, p: Pos, f: File): bool =
    isDeploymentAddress(v) and Set(StringLiteral, PlainTemplate).contains(p) and f == App

  var value: Value
  var pos: Pos
  var file: File
  var verdict: bool

  action step = {
    nondet v = Set(Public4, Private4, OctalDotted, Cidr, Public6, Loopback4, Unspecified4, Doc4, Loopback6, Version, WithPort, Hostname).oneOf()
    nondet p = Set(StringLiteral, PlainTemplate, InterpolatedTemplate, TaggedTemplate).oneOf()
    nondet f = Set(App, Test).oneOf()
    all { value' = v, pos' = p, file' = f, verdict' = reports(v, p, f) }
  }

  action init = step
}
