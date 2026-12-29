const { tag } = require('../../lib.cjs');

const REF = {
  SameColumn: '"b"',
  SameRow: '"r"',
  Both: '"b r"',
  OtherHeader: '"a"',
  Below: '"z"',
  Unknown: '"nope"',
  OneUnknown: '"b nope"',
  TdId: '"q"',
  Outside: '"out"',
  DynHeaders: '{h}',
};
const TH = {
  Static: '',
  DynamicId: '<th id={h}>D</th>',
  Spread: '<th {...p}>D</th>',
};
module.exports = {
  rule: 'no-broken-header-reference',
  domain: 30, // 10 x 3
  traces: 300,
  filename: 'src/app.tsx',
  key: (s) => ['ref', 'th'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) =>
    `export const x = (h, p) => (<><table><tbody><tr><th id="a">A</th><th id="b">B</th>${TH[tag(s.th)]}</tr><tr><th id="r">R</th><td headers=${REF[tag(s.ref)]}>1</td></tr><tr><th id="z">Z</th><td id="q">2</td></tr></tbody></table><table><tbody><tr><th id="out">O</th></tr></tbody></table></>);\n`,
};
