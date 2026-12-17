const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const BODY = {
  Return: '{ return u; }',
  Throw: "{ throw new Error('no'); }",
  FallsOff: '{ log(u); }',
  IfNoElse: '{ if (u) { return 1; } }',
  IfElseBoth: '{ if (u) { return 1; } else { return 2; } }',
  Empty: '{}',
  ExprBody: null,
  ProcessExit: '{ process.exit(1); }',
  InfLoop: '{ while (true) { log(u); } }',
  BareReturn: '{ log(u); return; }',
  NamedRef: null,
};

module.exports = {
  rule: 'require-then-return',
  domain: 11 * 2 * 2,
  traces: 1500,
  key: keyOf('body', 'method', 'pos'),
  code: (s) => {
    const b = tag(s.body);
    const cb =
      b === 'ExprBody'
        ? '(u) => u'
        : b === 'NamedRef'
          ? 'handler'
          : `(u) => ${BODY[b]}`;
    const m = tag(s.method) === 'Then' ? 'then' : 'catch';
    const args = tag(s.pos) === 'First' ? cb : `null, ${cb}`;
    return [
      'declare const p: Promise<any>;',
      'declare function log(x: unknown): void;',
      'declare function handler(x: any): unknown;',
      `export const r = p.${m}(${args});`,
      '',
    ].join('\n');
  },
};
