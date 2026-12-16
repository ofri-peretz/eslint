const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const METHOD = { Splice: 'splice', ToSpliced: 'toSpliced', Slice: 'slice' };
const START = { StartNegOne: '-1', StartZero: '0', StartVar: 'i' };
const COUNT = { CountOne: '1', CountZero: '0', CountTwo: '2', CountVar: 'k' };
const RECV = {
  ArrVar: 'list',
  ObjLit: '({ splice() {}, toSpliced() {}, slice() {} })',
};

module.exports = {
  rule: 'no-confusing-array-splice',
  domain: 3 * 3 * 4 * 4 * 2 * 3,
  traces: 6000,
  key: keyOf('method', 'start', 'count', 'arity', 'recv', 'call'),
  code: (s) => {
    const r = RECV[tag(s.recv)];
    const m = METHOD[tag(s.method)];
    const head = [START[tag(s.start)], COUNT[tag(s.count)]];
    const arity = tag(s.arity);
    const args =
      arity === 'Two'
        ? head
        : arity === 'Four'
          ? [...head, 'v', 'v']
          : arity === 'WithSpread'
            ? [...head, '...vs']
            : [...head, 'v'];
    const call = tag(s.call);
    const a = args.join(', ');
    const expr =
      call === 'OptCall'
        ? `${r}.${m}?.(${a})`
        : call === 'OptMember'
          ? `${r}?.${m}(${a})`
          : `${r}.${m}(${a})`;
    return [
      'declare const list: number[];',
      'declare const vs: number[];',
      'declare const i: number;',
      'declare const k: number;',
      'declare const v: number;',
      `export const r = ${expr};`,
      '',
    ].join('\n');
  },
};
