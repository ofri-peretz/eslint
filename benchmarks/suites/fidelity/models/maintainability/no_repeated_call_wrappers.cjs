const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-repeated-call-wrappers',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      StringTwice: src(
        'function f() { return 1; }',
        'String(f());',
        'String(f());',
      ),
      NewTwice: src(
        'function f() { return 1; }',
        'new Box(f());',
        'new Box(f());',
      ),
      SingleCall: src('function f() { return 1; }', 'String(f());'),
      MixedWrappers: src(
        'function f() { return 1; }',
        'String(f());',
        'Number(f());',
      ),
      Shadowed: src(
        'function f() { return 1; }',
        'function g() { const String = (x: unknown) => x; String(f()); String(f()); }',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
