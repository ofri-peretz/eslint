const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'max-nested-calls',
  domain: 5,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      ThreeDeep: src('declare function a(x?: unknown): unknown;', 'a(a(a()));'),
      FourDeep: src(
        'declare function a(x?: unknown): unknown;',
        'a(a(a(a())));',
      ),
      Chain: src(
        'declare const a: { b(): typeof a };',
        'a.b().b().b().b().b();',
      ),
      CallbackResets: src(
        'declare function a(x?: unknown): unknown;',
        'a(a(() => a(a(a()))));',
      ),
      NewCounts: src(
        'declare function a(x?: unknown): unknown;',
        'declare class B { constructor(x?: unknown); }',
        'a(new B(a(a())));',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
