const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const INDEX = {
  NegOne: '-1',
  NegZero: '-0',
  Zero: '0',
  SameLen: '@.length',
  OtherLen: 'other.length',
  SameLenMinus: '@.length - 1',
  Var: 'i',
};
const RECV = { ArrVar: 'list', ObjLit: '({ with() {}, length: 1 })' };

module.exports = {
  rule: 'no-confusing-array-with',
  domain: 7 * 2 * 3,
  traces: 1500,
  key: keyOf('index', 'recv', 'call'),
  code: (s) => {
    const r = RECV[tag(s.recv)];
    const i = INDEX[tag(s.index)].replace('@', r);
    const call = tag(s.call);
    const expr =
      call === 'OptCall'
        ? `${r}.with?.(${i}, v)`
        : call === 'OptMember'
          ? `${r}?.with(${i}, v)`
          : `${r}.with(${i}, v)`;
    return [
      'declare const list: number[];',
      'declare const other: number[];',
      'declare const i: number;',
      'declare const v: number;',
      `export const r = ${expr};`,
      '',
    ].join('\n');
  },
};
