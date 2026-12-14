// Model of eslint-plugin-node-security/no-permissive-file-mode (CWE-732).
// A literal mode is reported when it has the group-write or other-write bit
// (mode & 0o022). Read and execute bits are not tested. The mode is read from the
// position each fs call defines (chmod arg 2, mkdir/writeFile {mode}, open arg 3).
// A binding that is not the fs module (a local object) is silent.
module no_permissive_file_mode {
  type Binding = Named | Renamed | Namespace | RequireWhole | Local
  type Fn = Chmod | Mkdir | WriteFile | Open
  // Owner 0o600, Read 0o644, Exec 0o755, GroupW 0o664, OtherW 0o606, All 0o777
  type Mode = Owner | Read | Exec | GroupW | OtherW | All

  pure def writable(m: Mode): bool = m == GroupW or m == OtherW or m == All
  pure def reports(b: Binding, f: Fn, m: Mode): bool = b != Local and writable(m)

  var binding: Binding
  var fn: Fn
  var mode: Mode
  var verdict: bool

  action step = {
    nondet b = Set(Named, Renamed, Namespace, RequireWhole, Local).oneOf()
    nondet f = Set(Chmod, Mkdir, WriteFile, Open).oneOf()
    nondet m = Set(Owner, Read, Exec, GroupW, OtherW, All).oneOf()
    all { binding' = b, fn' = f, mode' = m, verdict' = reports(b, f, m) }
  }

  action init = step
}
