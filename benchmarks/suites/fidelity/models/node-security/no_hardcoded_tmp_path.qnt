// Model of eslint-plugin-node-security/no-hardcoded-tmp-path (CWE-377).
// An fs call that creates, opens or writes a fully constant path under /tmp,
// /var/tmp or /dev/shm is reported. mkdtemp (the fix) and reads are not, nor
// are other directories or names that merely share a prefix (/tmpfs). A binding
// that is not fs is silent.
module no_hardcoded_tmp_path {
  type Binding = Named | Renamed | Namespace | RequireWhole | Local
  type Fn = Write | Open | Mkdir | Mkdtemp | Read
  type Dir = Tmp | VarTmp | DevShm | App | Sibling

  pure def shared(d: Dir): bool = d == Tmp or d == VarTmp or d == DevShm
  pure def creates(f: Fn): bool = f == Write or f == Open or f == Mkdir
  pure def reports(b: Binding, f: Fn, d: Dir): bool =
    b != Local and creates(f) and shared(d)

  var binding: Binding
  var fn: Fn
  var dir: Dir
  var verdict: bool

  action step = {
    nondet b = Set(Named, Renamed, Namespace, RequireWhole, Local).oneOf()
    nondet f = Set(Write, Open, Mkdir, Mkdtemp, Read).oneOf()
    nondet d = Set(Tmp, VarTmp, DevShm, App, Sibling).oneOf()
    all { binding' = b, fn' = f, dir' = d, verdict' = reports(b, f, d) }
  }

  action init = step
}
