// Model of eslint-plugin-reliability/no-unclosed-spawn-log-fd (CWE-775).
// Written from docs/rules/no-unclosed-spawn-log-fd.md: an fd from fs `openSync` placed in the
// `stdio` array of a child_process `spawn`, `spawnSync` or `fork` is the parent's to close.
// Reported: such an fd whose every other use in the function is a comparison or test.
// Not reported: an openSync that is not fs's, a spawner that is not child_process's, an fd
// handed anywhere but stdio, or an fd the parent closes or lets escape (returns).
module no_unclosed_spawn_log_fd {
  type FsImport = NamedNode | Namespace | Require | NotFs
  type Spawner = Spawn | SpawnSync | Fork | NotCp
  type Placement = Stdio | OtherKey | NoUse
  type After = Nothing | Close | Return | Inert

  pure def reports(f: FsImport, s: Spawner, p: Placement, a: After): bool =
    f != NotFs and s != NotCp and p == Stdio and (a == Nothing or a == Inert)

  var fsImport: FsImport
  var spawner: Spawner
  var placement: Placement
  var after: After
  var verdict: bool

  action step = {
    nondet f = Set(NamedNode, Namespace, Require, NotFs).oneOf()
    nondet s = Set(Spawn, SpawnSync, Fork, NotCp).oneOf()
    nondet p = Set(Stdio, OtherKey, NoUse).oneOf()
    nondet a = Set(Nothing, Close, Return, Inert).oneOf()
    all { fsImport' = f, spawner' = s, placement' = p, after' = a, verdict' = reports(f, s, p, a) }
  }

  action init = step
}
