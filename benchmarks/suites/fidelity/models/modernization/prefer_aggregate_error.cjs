const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const E = 'const e: Error[] = [];\n';
const BODY = {
  Gt: E + 'if (e.length > 0) { throw new Error("x"); }',
  Neq: E + 'if (e.length !== 0) throw new Error("x");',
  Bare: E + 'if (e.length) { throw new Error("x"); }',
  Untyped: 'const e = [];\nif (e.length > 0) { throw new Error("x"); }',
  Strings:
    'const e: string[] = [];\nif (e.length > 0) { throw new Error("x"); }',
  Already: E + 'if (e.length > 0) { throw new AggregateError(e, "x"); }',
  EmptyCheck: E + 'if (e.length === 0) { throw new Error("x"); }',
  Else: E + 'if (e.length > 0) { throw new Error("x"); } else { go(); }',
  Extra: E + 'if (e.length > 0) { log(e); throw new Error("x"); }',
};

module.exports = {
  rule: 'prefer-aggregate-error',
  domain: 9,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
