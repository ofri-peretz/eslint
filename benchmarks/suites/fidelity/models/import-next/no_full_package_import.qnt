// Model of eslint-plugin-import-next/no-full-package-import.
// For a package the user lists in `blockedPackages`, binding the whole
// package object defeats tree-shaking. The rule reports a binding of the
// whole listed package (its exact name, not a subpath): a default import,
// a namespace import, `const x = require('pkg')` and `import x = require('pkg')`.
//
// Not a finding: named imports, type-only imports (erased: they bundle
// nothing), side-effect imports, re-exports by name or `export *`, a subpath
// (`pkg/sub`, the recommended form), a different package sharing a prefix.
//
// `blockedPackages[].imports` narrows an entry to 'default' or 'namespace'
// (which includes require()); both when omitted. With no options, `rambda` and
// `validator` are listed for the default import only.
//
// Left out: candidate for change (fires on a guess). The rest of the default
// `blockedPackages` is a built-in list of packages the rule judges large
// (lodash, moment, rxjs, aws-sdk, ...): an opinion list, not something the
// code proves.
// Left out (judgment): `import('pkg')`, `export * as ns from 'pkg'` and
// `const { a } = require('pkg')` - whether the bundler keeps the whole
// package depends on how the binding is used later.
module no_full_package_import {
  type Form = Default | Namespace | Named | Renamed | TypeOnly | TypeDefault | DefaultAndNamed
    | SideEffect | ExportNamed | ExportAll | Require | ImportEquals
  type Spec = Exact | Subpath | PrefixTwin | ScopedExact | Rambda | Validator
  // blockedPackages: [big, @big/icons] / [].
  type Config = Configured | Empty | Builtin | DefaultOnly | NamespaceOnly | BothForms

  pure def reports(f: Form, s: Spec, c: Config): bool =
    {
      pure val asDefault = Set(Default, DefaultAndNamed).contains(f)
      pure val asNamespace = Set(Namespace, Require, ImportEquals).contains(f)
      pure val listed = Set(Exact, ScopedExact).contains(s)
      if (c == Builtin) asDefault and Set(Rambda, Validator).contains(s)
      else if (c == DefaultOnly) listed and asDefault
      else if (c == NamespaceOnly) listed and asNamespace
      else (c == Configured or c == BothForms) and listed and (asDefault or asNamespace)
    }

  var form: Form
  var spec: Spec
  var config: Config
  var verdict: bool

  action step = {
    nondet f = Set(Default, Namespace, Named, Renamed, TypeOnly, TypeDefault, DefaultAndNamed,
      SideEffect, ExportNamed, ExportAll, Require, ImportEquals).oneOf()
    nondet s = Set(Exact, Subpath, PrefixTwin, ScopedExact, Rambda, Validator).oneOf()
    nondet c = Set(Configured, Empty, Builtin, DefaultOnly, NamespaceOnly, BothForms).oneOf()
    all { form' = f, spec' = s, config' = c, verdict' = reports(f, s, c) }
  }

  action init = step
}
