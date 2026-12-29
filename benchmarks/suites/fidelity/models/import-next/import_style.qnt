// Model of eslint-plugin-import-next/import-style.
// Each configured module has allowed styles (path, chalk: default; util: named),
// node: spellings included. require() / import() are checked, export-from only on
// request. require() allows binding the whole value when default is allowed.
// false stops checking a module; all four styles false bans every import,
// type-only ones included.
module import_style {
  type Mod = PathMod | NodePath | Util | NodeUtil | Chalk | Other
  type Form = Default | Namespace | Named | SideEffect | TypeOnly | Require | Destructured | Dynamic | ExportNamed | ExportAll
  type Opt = Defaults | NoExtend | Off | Ban | ExportFrom | NoImport | NoRequire | NoDynamic

  pure def reports(mod: Mod, form: Form, opt: Opt): bool =
    {
    pure val named = Set(Util, NodeUtil).contains(mod)
    pure val isExport = Set(ExportNamed, ExportAll).contains(form)
    pure val checked = and {
      mod != Other, opt != NoExtend, opt != Off,
      isExport implies opt == ExportFrom,
      Set(Default, Namespace, Named, SideEffect, TypeOnly).contains(form) implies opt != NoImport,
      Set(Require, Destructured).contains(form) implies opt != NoRequire,
      form == Dynamic implies opt != NoDynamic,
    }
    pure val fits =
      if (named) Set(Named, Destructured, ExportNamed, TypeOnly).contains(form)
      else Set(Default, Require, TypeOnly).contains(form)
    checked and (if (opt == Ban) true else not(fits))
  }

  var mod: Mod
  var form: Form
  var opt: Opt
  var verdict: bool

  action step = {
    nondet mod0 = Set(PathMod, NodePath, Util, NodeUtil, Chalk, Other).oneOf()
    nondet form0 = Set(Default, Namespace, Named, SideEffect, TypeOnly, Require, Destructured, Dynamic, ExportNamed, ExportAll).oneOf()
    nondet opt0 = Set(Defaults, NoExtend, Off, Ban, ExportFrom, NoImport, NoRequire, NoDynamic).oneOf()
    all { mod' = mod0, form' = form0, opt' = opt0, verdict' = reports(mod0, form0, opt0) }
  }

  action init = step
}
