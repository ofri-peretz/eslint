const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Range: "export const x = new Response('x', { status: 600 });",
  Body: "export const x = new Response('x', { status: 204 });",
  Ok: "export const x = new Response('x', { status: 200 });",
  NullBody: 'export const x = new Response(null, { status: 204 });',
  Unknown: "export const f = (code) => new Response('x', { status: code });",
};

module.exports = {
  rule: 'no-invalid-response-options',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
