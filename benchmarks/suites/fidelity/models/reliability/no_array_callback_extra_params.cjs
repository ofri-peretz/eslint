const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = { Literal: "['1', '2']", Param: 'list', Unknown: 'stream' };
const CB = {
  ParseInt: 'parseInt',
  NumberParseInt: 'Number.parseInt',
  NumberCtor: 'Number',
  ArrowWrap: '(s) => parseInt(s)',
  OptionalString: 'label',
  OptionalNumber: 'idx',
  Required: 'req',
};

module.exports = {
  rule: 'no-array-callback-extra-params',
  domain: 3 * 7 * 2,
  traces: 1500,
  key: keyOf('recv', 'cb', 'method'),
  code: (s) =>
    [
      'declare const list: string[];',
      'declare const stream: any;',
      "function label(x: string, p = '') { return p + x; }",
      'function idx(x: string, i = 0) { return i; }',
      'function req(x: string, i: number) { return i; }',
      `export const r = ${RECV[tag(s.recv)]}.${{ MapCall: 'map', SomeCall: 'some' }[tag(s.method)]}(${CB[tag(s.cb)]});`,
      '',
    ].join('\n'),
};
