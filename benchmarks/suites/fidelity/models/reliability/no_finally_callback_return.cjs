const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const STMT = {
  VNum: 'return 2;',
  VObj: 'return { ok: true };',
  VStr: "return 'done';",
  VBare: 'return;',
  VCall: 'return cleanup();',
  VIdent: 'return x;',
  VNone: 'cleanup();',
  VNested: 'const inner = () => { return 2; }; inner();',
};

module.exports = {
  rule: 'no-finally-callback-return',
  domain: 8 * 4 * 2,
  traces: 1500,
  key: keyOf('value', 'form', 'method'),
  code: (s) => {
    const st = STMT[tag(s.value)];
    const cb = {
      ArrowBlock: `() => { ${st} }`,
      FnExpr: `function () { ${st} }`,
      ArrowExpr: '() => 2',
      NamedRef: 'handler',
    }[tag(s.form)];
    const m = tag(s.method) === 'Finally' ? 'finally' : 'then';
    return [
      'declare const p: Promise<number>;',
      'declare const x: number;',
      'declare function cleanup(): any;',
      'declare function handler(): unknown;',
      `export const r = p.${m}(${cb});`,
      '',
    ].join('\n');
  },
};
