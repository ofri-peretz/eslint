const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SPLICE = {
  NoSplice: [],
  Sibling: ['arr.splice(i, 1);'],
  InBranch: ['if (c) { arr.splice(i, 1); }'],
  OtherIndex: ['arr.splice(k, 1);'],
};

module.exports = {
  rule: 'no-loop-counter-reassignment',
  domain: 3 * 2 * 5 * 4,
  traces: 4000,
  key: keyOf('write', 'target', 'place', 'splice'),
  code: (s) => {
    const v = tag(s.target) === 'Counter' ? 'i' : 'j';
    const w = {
      Assign: `${v} = n`,
      Compound: `${v} += 2`,
      Increment: `${v}++`,
    }[tag(s.write)];
    const sp = SPLICE[tag(s.splice)].join(' ');
    const body = {
      Body: `${sp} ${w};`,
      InnerBody: `for (let m = 0; m < 3; m++) { ${sp} ${w}; }`,
      InnerUpdate: `${sp} for (let m = 0; m < 3; m++, ${w}) {}`,
      Closure: `const g = () => { ${sp} ${w}; }; g();`,
      After: sp,
    }[tag(s.place)];
    return [
      'declare const arr: number[], n: number, c: boolean, k: number;',
      'export function f() {',
      '  let i = 0, j = 0;',
      '  for (i = 0; i < n; i++) {',
      `    ${body}`,
      '  }',
      tag(s.place) === 'After' ? `  ${w};` : '',
      '  return j;',
      '}',
      '',
    ].join('\n');
  },
};
