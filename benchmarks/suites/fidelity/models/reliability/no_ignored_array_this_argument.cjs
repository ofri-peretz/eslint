const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = {
  Literal: '[1, 2]',
  AnnotatedParam: 'list',
  SetParam: 'set',
  Unknown: 'stream',
};
const CB = {
  Arrow: '(x) => x',
  FunctionExpr: 'function (x) { return x; }',
  ConstArrow: 'fn',
};

module.exports = {
  rule: 'no-ignored-array-this-argument',
  domain: 4 * 3 * 2 * 2,
  traces: 1500,
  key: keyOf('recv', 'cb', 'withThis', 'method'),
  code: (s) => {
    const cb = CB[tag(s.cb)];
    const withThis = tag(s.withThis) === 'WithThis';
    const method = { MapCall: 'map', ReduceCall: 'reduce' }[tag(s.method)];
    const args = withThis ? `${cb}, ctx` : cb;
    return [
      'declare const list: number[];',
      'declare const set: Set<number>;',
      'declare const stream: any;',
      'declare const ctx: object;',
      'const fn = (x: number) => x;',
      `export const r = ${RECV[tag(s.recv)]}.${method}(${args});`,
      '',
    ].join('\n');
  },
};
