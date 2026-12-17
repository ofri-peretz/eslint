const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Twice: 'f("some long text"); f("some long text");',
  Thrice: 'f("some long text"); f("some long text"); f("some long text");',
  Short: 'f("a b c"); f("a b c"); f("a b c");',
  ImportSource:
    'import a from "./some-path"; import b from "./some-path"; import c from "./some-path";',
  ObjectKey:
    'x = { "some-long-key": 1 }; y = { "some-long-key": 1 }; z = { "some-long-key": 1 };',
};

module.exports = {
  rule: 'no-duplicate-string',
  domain: 5,
  traces: 100,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
