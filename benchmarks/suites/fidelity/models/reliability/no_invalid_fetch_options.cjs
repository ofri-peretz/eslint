const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  Get: 'export const x = fetch("/a", { method: "GET", body: "b" });',
  Default: 'export const x = fetch("/a", { body: "b" });',
  Bracket:
    'export const x = fetch("/a", { ["method"]: "HEAD", ["body"]: "b" });',
  Post: 'export const x = fetch("/a", { method: "POST", body: "b" });',
  NullBody: 'export const x = fetch("/a", { method: "GET", body: null });',
  Unknown: 'export const x = (o) => fetch("/a", { ...o, body: "b" });',
};

module.exports = {
  rule: 'no-invalid-fetch-options',
  domain: 6,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
