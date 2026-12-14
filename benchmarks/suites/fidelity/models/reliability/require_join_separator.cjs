const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = {
  ArrVar: 'list',
  ArrLit: '[1, 2]',
  ObjLit: '({ join() {} })',
  StrLit: "'ab'",
};
const ARGS = { NoArgs: '', Sep: "', '", SpreadArg: '...seps' };

module.exports = {
  rule: 'require-join-separator',
  domain: 3 * 4 * 3 * 2,
  traces: 1500,
  key: keyOf('form', 'recv', 'args', 'call'),
  code: (s) => {
    const r = RECV[tag(s.recv)];
    const opt = tag(s.call) === 'OptCall' ? '?.' : '';
    const argsTag = tag(s.args);
    const form = tag(s.form);
    let expr;
    if (form === 'Direct') expr = `${r}.join${opt}(${ARGS[argsTag]})`;
    else {
      const fn =
        form === 'ProtoCall' ? 'Array.prototype.join.call' : '[].join.call';
      const rest =
        argsTag === 'NoArgs'
          ? ''
          : argsTag === 'Sep'
            ? `, ${ARGS.Sep}`
            : ', ...seps';
      expr = `${fn}${opt}(${r}${rest})`;
    }
    return [
      'declare const list: string[];',
      'declare const seps: string[];',
      `export const r = ${expr};`,
      '',
    ].join('\n');
  },
};
