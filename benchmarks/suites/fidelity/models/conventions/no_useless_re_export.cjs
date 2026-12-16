const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Dup: "export * from 'x'; export { a } from 'x';",
  DupFirst: "export { a } from 'x'; export * from 'x';",
  Default: "export * from 'x'; export { default } from 'x';",
  Renamed: "export * from 'x'; export { a as b } from 'x';",
  OtherSource: "export * from 'x'; export { a } from 'y';",
  NoWildcard: "export { a } from 'x';",
};

module.exports = {
  rule: 'no-useless-re-export',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
