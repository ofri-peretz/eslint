// Model of eslint-plugin-node-security/no-path-resolved-command (CWE-426).
// A child_process call whose program is a literal bare name (no path separator)
// is reported, because PATH picks the executable. A path (absolute or relative
// with a directory), an unresolved variable, and fork (its argument is a module
// path) are not. A binding that is not child_process is silent.
module no_path_resolved_command {
  type Binding = Named | Renamed | Namespace | RequireWhole | Local
  type Fn = Spawn | ExecFile | Exec | Fork
  type Command = Bare | Absolute | Relative | Variable

  pure def reports(b: Binding, f: Fn, c: Command): bool =
    b != Local and f != Fork and c == Bare

  var binding: Binding
  var fn: Fn
  var command: Command
  var verdict: bool

  action step = {
    nondet b = Set(Named, Renamed, Namespace, RequireWhole, Local).oneOf()
    nondet f = Set(Spawn, ExecFile, Exec, Fork).oneOf()
    nondet c = Set(Bare, Absolute, Relative, Variable).oneOf()
    all { binding' = b, fn' = f, command' = c, verdict' = reports(b, f, c) }
  }

  action init = step
}
