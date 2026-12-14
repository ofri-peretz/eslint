const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = {
  ArrVar: 'list',
  ArrConst: 'arr',
  ObjLit: '({ push() {}, unshift() {} })',
  NewSet: 'new Set()',
  Router: 'router',
  This: 'this',
};
const METHOD = { Push: 'push', Unshift: 'unshift', Concat: 'concat' };

module.exports = {
  rule: 'no-array-push-result',
  domain: 3 * 5 * 6 * 2,
  traces: 4000,
  key: keyOf('method', 'use', 'recv', 'args'),
  code: (s) => {
    const call = `${RECV[tag(s.recv)]}.${METHOD[tag(s.method)]}(${tag(s.args) === 'OneArg' ? '1' : ''})`;
    const use = tag(s.use);
    const stmt =
      use === 'Returned'
        ? `return ${call};`
        : use === 'Assigned'
          ? `const n = ${call}; return n;`
          : use === 'Statement'
            ? `${call};`
            : use === 'Voided'
              ? `void ${call};`
              : `return ${call}.toString();`;
    return [
      'declare const list: any;',
      'declare const router: any;',
      'const arr = [0];',
      'export function f(this: any) {',
      `  ${stmt}`,
      '}',
      '',
    ].join('\n');
  },
};
