const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  NoColon: "export const f = (u) => new URL(u).protocol === 'https';",
  Location: "export const x = location.protocol === 'http';",
  Bracket: "export const f = (u) => new URL(u)['protocol'] === 'https';",
  Colon: "export const f = (u) => new URL(u).protocol === 'https:';",
  UnknownObject: "export const f = (x) => x.protocol === 'https';",
};

module.exports = {
  rule: 'no-invalid-url-protocol-comparison',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
