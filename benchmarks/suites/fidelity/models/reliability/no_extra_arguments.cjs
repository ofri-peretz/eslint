const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const PARAMS = {
  EmptyStub: { list: '', n: 0, body: '' },
  Zero: { list: '', n: 0, body: 'return 0;' },
  Two: { list: 'a, b', n: 2, body: '' },
  RestAfterOne: { list: 'a, ...r', n: 1, body: '' },
  ReadsArguments: { list: 'a', n: 1, body: 'return arguments.length;' },
};

const define = (kind, list, body) => {
  switch (kind) {
    case 'Decl':
      return [`function f(${list}) { ${body} }`];
    case 'ReassignedDecl':
      return [`function f(${list}) { ${body} }`, 'f = () => undefined;'];
    case 'ConstFnExpr':
      return [`const f = function (${list}) { ${body} };`];
    case 'LetArrow':
      return [`let f = (${list}) => { ${body} };`];
    default:
      return [`const f = (${list}) => { ${body} };`];
  }
};

module.exports = {
  rule: 'no-extra-arguments',
  domain: 5 * 5 * 3 * 2,
  traces: 6000,
  key: keyOf('kind', 'params', 'args', 'call'),
  code: (s) => {
    const p = PARAMS[tag(s.params)];
    const args = Array.from({ length: p.n }, (_, i) => String(i + 1));
    const a = tag(s.args);
    if (a === 'Extra') args.push('9');
    if (a === 'Spread') args.push('...xs');
    const call = tag(s.call) === 'Optional' ? 'f?.' : 'f';
    return [
      'declare const xs: number[];',
      ...define(tag(s.kind), p.list, p.body),
      `${call}(${args.join(', ')});`,
      '',
    ].join('\n');
  },
};
