const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Interface: 'interface A { a?: string | undefined }',
  ClassField: 'class A { a?: string | undefined; }',
  Plain: 'interface A { a?: string }',
  Required: 'interface A { a: string | undefined }',
  Nullable: 'interface A { a?: string | null }',
};

module.exports = {
  rule: 'no-redundant-optional',
  domain: 5,
  traces: 125,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
