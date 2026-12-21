const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const WORD = {
  Package: 'package',
  Interface: 'interface',
  Let: 'let',
  Static: 'static',
  Yield: 'yield',
  Await: 'await',
  PackageName: 'packageName',
  Awaiting: 'awaiting',
};

const POS = {
  VarName: (w) => `var ${w} = 1;`,
  Param: (w) => `function f(${w}) { return 1; }`,
  FunctionName: (w) => `function ${w}() {}`,
  CatchParam: (w) => `try { f(); } catch (${w}) {}`,
  DestructAlias: (w) => `var { a: ${w} } = obj;`,
  PropertyKey: (w) => `var o = { ${w}: 1 };`,
  MemberAccess: (w) => `o.${w} = 1;`,
  MethodName: (w) => `class A { ${w}() {} }`,
};

module.exports = {
  rule: 'no-future-reserved-word',
  domain: 64,
  traces: 600,
  key: keyOf('word', 'pos'),
  code: (s) =>
    [
      'declare const obj: any, o: any;',
      'declare function f(): void;',
      POS[tag(s.pos)](WORD[tag(s.word)]),
      '',
    ].join('\n'),
};
