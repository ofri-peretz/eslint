const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const INIT = {
  ArrayLiteral: ['[]', 'x.push(1);', 'x[0]'],
  NewMap: ['new Map()', 'x.set(1, 2);', 'x.get(1)'],
  CallResult: ['make()', 'x.push(1);', 'x[0]'],
};

module.exports = {
  rule: 'no-write-only-collection',
  domain: 3 * 5,
  traces: 300,
  key: keyOf('made', 'use'),
  code: (s) => {
    const [ctor, fill, read] = INIT[tag(s.made)];
    const body = {
      FillOnly: [fill],
      FillThenReturn: [fill, 'return x;'],
      FillThenRead: [fill, `sink(${read});`],
      FillThenPass: [fill, 'sink(x);'],
      NeverFilled: [],
    }[tag(s.use)];
    return [
      'declare function make(): number[];',
      'declare function sink(v: unknown): void;',
      'export function f() {',
      `  const x = ${ctor};`,
      ...body.map((l) => `  ${l}`),
      '}',
      '',
    ].join('\n');
  },
};
