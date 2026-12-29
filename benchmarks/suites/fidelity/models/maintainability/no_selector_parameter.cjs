const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

const BODY = {
  Branches: 'function save(draft: boolean) { if (draft) a(); else b(); }',
  Default: 'function save(draft = false) { if (draft) a(); else b(); }',
  Partial: 'function save(draft: boolean) { log(); if (draft) a(); }',
  Value: 'function save(draft: boolean) { send(draft); }',
  NotBoolean: 'function save(mode: string) { if (mode) a(); else b(); }',
  Callback: 'list.map((on: boolean) => { if (on) a(); else b(); });',
};

module.exports = {
  rule: 'no-selector-parameter',
  domain: 6,
  traces: 150,
  key: keyOf('shape'),
  code: (s) => src(BODY[tag(s.shape)]),
};
