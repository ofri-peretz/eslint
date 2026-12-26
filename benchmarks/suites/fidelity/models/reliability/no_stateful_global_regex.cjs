const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const FLAGS = { Plain: '', G: 'g', Y: 'y', GY: 'gy' };

module.exports = {
  rule: 'no-stateful-global-regex',
  domain: 4 * 2 * 2 * 6,
  traces: 2500,
  key: keyOf('flags', 'form', 'holder', 'use'),
  code: (s) => {
    const f = FLAGS[tag(s.flags)];
    const make =
      tag(s.form) === 'Literal'
        ? `/re/${f}`
        : `new RegExp('re'${f ? `, '${f}'` : ''})`;
    const h = tag(s.holder);
    const u = tag(s.use);
    const lines = ['declare const a: string, b: string;'];
    const re = h === 'Variable' ? 're' : make;
    if (h === 'Variable') lines.push(`const re = ${make};`);
    else if (u === 'Unused') lines.push(`${make};`);
    switch (u) {
      case 'LoopCondition':
        lines.push(`while (${re}.exec(a)) {}`);
        break;
      case 'TwoInputs':
        lines.push(`${re}.test(a);`, `${re}.test(b);`);
        break;
      case 'SameInputTwice':
        lines.push(`${re}.test(a);`, `${re}.test(a);`);
        break;
      case 'TwoInputsWithReset':
        lines.push(`${re}.test(a);`, `${re}.lastIndex = 0;`, `${re}.test(b);`);
        break;
      case 'TwoInputsWithEmptyReset':
        lines.push(`${re}.test(a);`, `${re}.test('');`, `${re}.test(b);`);
        break;
      default:
    }
    return lines.join('\n') + '\n';
  },
};
