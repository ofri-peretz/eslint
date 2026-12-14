const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

// ctor, read, fill, store
const INIT = {
  EmptyArray: ['[]', 'x.forEach(sink);', 'x.push(1);', 'x[0] = 1;'],
  FilledArray: ['[1]', 'x.forEach(sink);', 'x.push(1);', 'x[0] = 1;'],
  EmptyMap: ['new Map()', 'x.get(1);', 'x.set(1, 2);', 'x[0] = 1;'],
  CallResult: ['make()', 'x.forEach(sink);', 'x.push(1);', 'x[0] = 1;'],
};

module.exports = {
  rule: 'no-empty-collection-read',
  domain: 4 * 4,
  traces: 300,
  key: keyOf('made', 'use'),
  code: (s) => {
    const [ctor, read, fill, store] = INIT[tag(s.made)];
    const body = {
      ReadOnly: [read],
      FillThenRead: [fill, read],
      PassThenRead: ['hand(x);', read],
      IndexStoreThenRead: [store, read],
    }[tag(s.use)];
    return [
      'declare function make(): number[];',
      'declare function sink(v: unknown): void;',
      'declare function hand(v: unknown): void;',
      'export function f() {',
      `  const x: any = ${ctor};`,
      ...body.map((l) => `  ${l}`),
      '}',
      '',
    ].join('\n');
  },
};
