const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  NoName: 'class FooError extends Error {}',
  BadClass: "class Foo extends Error { name = 'Foo'; }",
  WrongName: "class FooError extends Error { name = 'Bar'; }",
  NoSuper:
    "class FooError extends Error { constructor() { this.name = 'FooError'; } }",
  Field: "class FooError extends Error { name = 'FooError'; }",
  Ctor: "class FooError extends Error { constructor(m) { super(m); this.name = 'FooError'; } }",
  NotError: 'class Foo extends Bar {}',
};

module.exports = {
  rule: 'custom-error-definition',
  domain: 7,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
