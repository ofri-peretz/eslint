const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = {
  NumVar: 'n',
  ParenLit: '(1.5)',
  NewBig: 'new Big(n)',
  CallRes: 'get()',
};
const ARGS = { NoArgs: '', Digits: '2', Spread: '...xs' };

module.exports = {
  rule: 'require-to-fixed-digits',
  domain: 4 * 3 * 3 * 2,
  traces: 1500,
  key: keyOf('recv', 'args', 'call', 'method'),
  code: (s) => {
    const r = RECV[tag(s.recv)];
    const m = tag(s.method) === 'ToFixed' ? 'toFixed' : 'toPrecision';
    const call = tag(s.call);
    const member = call === 'OptMember' ? `${r}?.${m}` : `${r}.${m}`;
    const args = ARGS[tag(s.args)];
    const expr =
      call === 'OptCall' ? `${member}?.(${args})` : `${member}(${args})`;
    return [
      'declare const n: number;',
      'declare const xs: any[];',
      'declare const Big: any;',
      'declare function get(): any;',
      `export const r = ${expr};`,
      '',
    ].join('\n');
  },
};
