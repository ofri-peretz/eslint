const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Forward: 'class B extends A { run(...args) { return super.run(...args); } }',
  Named: 'class B extends A { run(a) { return super.run(a); } }',
  Ctor: 'class B extends A { constructor(a) { super(a); } }',
  Extra: 'class B extends A { run(a) { log(); return super.run(a); } }',
  Reordered: 'class B extends A { run(a, b) { return super.run(b, a); } }',
  Async: 'class B extends A { async run(a) { return super.run(a); } }',
  Documented:
    'class B extends A {\n  /** Why. */\n  run(a) { return super.run(a); }\n}',
};

module.exports = {
  rule: 'no-useless-override',
  domain: 7,
  traces: 250,
  key: keyOf('shape'),
  filename: 'src/app.js',
  code: (s) => src(BODY[tag(s.shape)]),
};
