const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');

const BODY = {
  Bare: '// TODO: fix',
  Lower: '// todo later',
  Block: '/* TODO */',
  Ticket: '// PROJ-1 TODO: fix',
  Embedded: '// mastodon',
  Plain: '// all good',
};

module.exports = {
  rule: 'no-todo-tag',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  code: (s) => BODY[tag(s.shape)],
};
