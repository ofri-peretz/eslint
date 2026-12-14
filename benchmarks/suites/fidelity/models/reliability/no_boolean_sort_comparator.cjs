const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const METHOD = { Sort: 'sort', ToSorted: 'toSorted', MapMethod: 'map' };
const FORM = {
  Comparison: '(a, b) => a > b',
  Subtraction: '(a, b) => a - b',
  Negation: '(a, b) => !a',
  Ternary: '(a, b) => (a === b ? 0 : a < b ? -1 : 1)',
  BooleanCall: '(a, b) => Boolean(a - b)',
  StaticNaN: 'Number.isNaN',
  GlobalIsFinite: 'isFinite',
  TypedBoolean: '(a: number, b: number): boolean => check(a, b)',
  NamedBoolean: 'gt',
  NamedNumber: 'sub',
  BlockReturn: '(a, b) => { return a < b; }',
  AsyncComparison: 'async (a, b) => a > b',
};
const RECEIVER = {
  ArrayLiteral: '[3, 1, 2]',
  Untyped: 'items',
  ObjectLiteral: 'obj',
  NewSet: 'made',
  TypedSet: 'typedSet',
  TypedArray: 'bytes',
};

module.exports = {
  rule: 'no-boolean-sort-comparator',
  domain: 3 * 12 * 6,
  traces: 6000,
  key: keyOf('method', 'form', 'receiver'),
  code: (s) =>
    [
      'declare const items: any, typedSet: Set<number>, bytes: Int8Array;',
      'declare function check(a: number, b: number): boolean;',
      'const obj = { sort(f: unknown) {}, toSorted(f: unknown) {}, map(f: unknown) {} };',
      'const made = new Set<number>();',
      'const gt = (a: number, b: number) => a > b;',
      'const sub = (a: number, b: number) => a - b;',
      `export const out = ${RECEIVER[tag(s.receiver)]}.${METHOD[tag(s.method)]}(${FORM[tag(s.form)]});`,
      '',
    ].join('\n'),
};
