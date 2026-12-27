const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SOURCE = {
  First: 'export const x = document.querySelectorAll(".a")[0];',
  Bracket: 'export const x = document["querySelectorAll"](".a")[0];',
  Second: 'export const x = document.querySelectorAll(".a")[1];',
  Array: 'export const x = [].querySelectorAll(".a")[0];',
  Single: 'export const x = document.querySelector(".a");',
};

module.exports = {
  rule: 'no-incorrect-query-selector',
  domain: 5,
  traces: 300,
  key: keyOf('input'),
  code: (s) => SOURCE[tag(s.input)] + '\n',
};
