const { tag } = require('../../lib.cjs');

const MOD = {
  PathMod: 'path',
  NodePath: 'node:path',
  Util: 'util',
  NodeUtil: 'node:util',
  Chalk: 'chalk',
  Other: 'lodash',
};
const FORM = {
  Default: (m) => `import x from '${m}';`,
  Namespace: (m) => `import * as x from '${m}';`,
  Named: (m) => `import { a } from '${m}';`,
  SideEffect: (m) => `import '${m}';`,
  TypeOnly: (m) => `import type { a } from '${m}';`,
  Require: (m) => `const x = require('${m}');`,
  Destructured: (m) => `const { a } = require('${m}');`,
  Dynamic: (m) => `export const load = () => import('${m}');`,
  ExportNamed: (m) => `export { a } from '${m}';`,
  ExportAll: (m) => `export * from '${m}';`,
};
const NONE = {
  unassigned: false,
  default: false,
  namespace: false,
  named: false,
};
const OPT = {
  Defaults: undefined,
  NoExtend: { extendDefaultStyles: false },
  Off: { styles: { path: false, util: false, chalk: false } },
  Ban: { styles: { path: NONE, util: NONE, chalk: NONE } },
  ExportFrom: { checkExportFrom: true },
  NoImport: { checkImport: false },
  NoRequire: { checkRequire: false },
  NoDynamic: { checkDynamicImport: false },
};
module.exports = {
  rule: 'import-style',
  domain: 480, // 6 x 10 x 8
  traces: 3840,
  key: (s) => ['mod', 'form', 'opt'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  config: (s) => OPT[tag(s.opt)],
  code: (s) => FORM[tag(s.form)](MOD[tag(s.mod)]) + '\n',
};
