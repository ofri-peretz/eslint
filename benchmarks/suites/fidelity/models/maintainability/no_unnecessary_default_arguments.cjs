const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-default-arguments',
  domain: 6,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      AllDefaults: src("function f(a = 1, b = 'x') {}", "f(1, 'x');"),
      TrailingDefault: src("function f(a = 1, b = 'x') {}", "f(2, 'x');"),
      DiffersLast: src("function f(a = 1, b = 'x') {}", "f(1, 'y');"),
      NoArgs: src("function f(a = 1, b = 'x') {}", 'f();'),
      SpreadArg: src(
        'declare const xs: number[];',
        "function f(a = 1, b = 'x') {}",
        'f(...xs);',
      ),
      ReassignedCallee: src('function f(a = 1) {}', 'f = () => {};', 'f(1);'),
    }[tag(s.scenario)];
    return code;
  },
};
