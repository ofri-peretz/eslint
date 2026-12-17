const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const CB = {
  AsyncArrow: 'async () => {}',
  AsyncFnExpr: 'async function () {}',
  AsyncGen: 'async function* () {}',
  SyncArrow: '() => {}',
  AsyncDecl: 'asyncDecl',
  SyncDecl: 'syncDecl',
  ConstAsync: 'constAsync',
  Param: 'cb',
};

module.exports = {
  rule: 'no-async-finally-callback',
  domain: 8 * 2 * 2,
  traces: 1500,
  key: keyOf('cb', 'method', 'call'),
  code: (s) => {
    const m = tag(s.method) === 'Finally' ? 'finally' : 'then';
    const opt = tag(s.call) === 'OptCall' ? '?.' : '';
    return [
      'declare const p: Promise<number>;',
      'async function asyncDecl() {}',
      'function syncDecl() {}',
      'const constAsync = async () => {};',
      'export function f(cb: () => void) {',
      `  return p.${m}${opt}(${CB[tag(s.cb)]});`,
      '}',
      '',
    ].join('\n');
  },
};
