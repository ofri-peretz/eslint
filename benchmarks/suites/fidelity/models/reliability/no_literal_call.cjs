const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const CALLEE = {
  NumLit: '5',
  StrLit: "'a'",
  TplLit: '`a`',
  RegexLit: '/a/',
  NullLit: 'null',
  BoolLit: 'true',
  Ident: 'fn',
  Member: 'obj.run',
  Iife: '(function () {})',
  Tagged: 'tpl`a`',
};

module.exports = {
  rule: 'no-literal-call',
  domain: 10 * 3,
  traces: 1500,
  key: keyOf('callee', 'form'),
  code: (s) => {
    const c = CALLEE[tag(s.callee)];
    const form = tag(s.form);
    const call =
      form === 'Constructed'
        ? `new ${c}()`
        : form === 'Optional'
          ? `${c}?.()`
          : `${c}()`;
    return [
      'declare const fn: any;',
      'declare const obj: any;',
      'declare const tpl: any;',
      `export const r = ${call};`,
      '',
    ].join('\n');
  },
};
