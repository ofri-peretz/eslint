const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  ReadAsText: 'reader.readAsText(blob);',
  ReadAsArrayBuffer: 'reader.readAsArrayBuffer(blob);',
  ReadAsTextEncoding: 'reader.readAsText(blob, "utf-8");',
  ReadAsDataURL: 'reader.readAsDataURL(blob);',
  BlobText: 'const t = blob.text();',
  OptionalMember: 'reader?.readAsText(blob);',
};

module.exports = {
  rule: 'prefer-blob-reading-methods',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
