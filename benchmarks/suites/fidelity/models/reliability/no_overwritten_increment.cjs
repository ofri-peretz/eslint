const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const LINE = {
  SameIdInc: 'n = n++;',
  SameIdDec: 'n = n--;',
  SameMember: 'o.n = o.n++;',
  ComputedMember: "o['n'] = o.n++;",
  OtherTarget: 'm = n++;',
  PlainIncrement: 'n++;',
  CallRooted: 'make().n = make().n++;',
};

module.exports = {
  rule: 'no-overwritten-increment',
  domain: 7,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `declare function make(): { n: number };\nexport function count(o: { n: number }) {\n  let n = 0;\n  let m = 0;\n  ${LINE[tag(s.shape)]}\n  return n + m + o.n;\n}\n`,
};
