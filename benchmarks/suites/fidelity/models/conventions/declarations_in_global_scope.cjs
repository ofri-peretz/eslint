const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const tsParser = require('@typescript-eslint/parser');
const CODE = {
  Func: 'function f() {}',
  Var: 'var v = 1;',
  Let: 'let v = 1;',
  Const: 'const v = 1;',
  Klass: 'class K {}',
  InnerVar: '(function () { var v = 1; return v; })();',
};
// A script has a global scope; the default parser would lint it as a module.
const script = {
  ...tsParser,
  parseForESLint: (code, o) =>
    tsParser.parseForESLint(code, { ...o, sourceType: 'script' }),
};

module.exports = {
  rule: 'declarations-in-global-scope',
  domain: 6,
  traces: 300,
  key: keyOf('decl'),
  parser: script,
  code: (s) => CODE[tag(s.decl)] + '\n',
};
