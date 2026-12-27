const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Over: 'function f() {\n  one();\n  two();\n}',
  Arrow: 'const g = () => {\n  one();\n  two();\n};',
  AtLimit: 'function f() {\n  one();\n}',
  Comments: 'function f() {\n  // why\n\n  one();\n}',
  Iife: '(function () {\n  one();\n  two();\n})();',
  Component: 'function App() {\n  one();\n  return <div />;\n}',
};

module.exports = {
  rule: 'max-lines-per-function',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  config: () => ({ maximum: 3 }),
  filename: 'src/app.tsx',
  code: (s) => src(BODY[tag(s.shape)]),
};
