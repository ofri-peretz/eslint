// Model of eslint-plugin-import-next/prefer-module.
// In a file that should be an ES module (not .cjs / .cts): a "use strict"
// directive, a return outside a function, and the declared CommonJS globals are
// reported. Names the file binds itself, and type positions, are not globals.
module prefer_module {
  type Use = Strict | InnerStrict | TopReturn | FnReturn | ArrowReturn | MethodReturn | Require | ModuleExports | Exports | Filename | Dirname | TypeofModule | OwnRequire | ImportMeta | ObjectKey
  type Ext = Js | Mjs | Ts | Cjs | Cts
  type Globals = Declared | Undeclared

  pure def reports(use: Use, ext: Ext, globals: Globals): bool =
    and {
      not(Set(Cjs, Cts).contains(ext)),
      or {
        Set(Strict, InnerStrict, TopReturn).contains(use),
        globals == Declared and Set(Require, ModuleExports, Exports, Filename, Dirname, TypeofModule).contains(use),
      },
    }

  var use: Use
  var ext: Ext
  var globals: Globals
  var verdict: bool

  action step = {
    nondet use0 = Set(Strict, InnerStrict, TopReturn, FnReturn, ArrowReturn, MethodReturn, Require, ModuleExports, Exports, Filename, Dirname, TypeofModule, OwnRequire, ImportMeta, ObjectKey).oneOf()
    nondet ext0 = Set(Js, Mjs, Ts, Cjs, Cts).oneOf()
    nondet globals0 = Set(Declared, Undeclared).oneOf()
    all { use' = use0, ext' = ext0, globals' = globals0, verdict' = reports(use0, ext0, globals0) }
  }

  action init = step
}
