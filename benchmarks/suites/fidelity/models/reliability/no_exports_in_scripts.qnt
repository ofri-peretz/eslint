// Model of eslint-plugin-reliability/no-exports-in-scripts.
// A file with a shebang is run, not imported.
module no_exports_in_scripts {
  type Input = Named | Default | Module | Script

  pure def reports(i: Input): bool = Set(Named, Default).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(Named, Default, Module, Script).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
