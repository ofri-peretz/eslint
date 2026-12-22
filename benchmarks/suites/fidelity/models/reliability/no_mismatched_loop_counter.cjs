const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

module.exports = {
  rule: 'no-mismatched-loop-counter',
  domain: 2 * 3 * 3,
  traces: 300,
  key: keyOf('tested', 'update', 'step_kind'),
  code: (s) => {
    const t = tag(s.tested).toLowerCase();
    const u = tag(s.update);
    const target = u === 'UpdatesI' ? 'i' : 'j';
    const upd =
      u === 'NoUpdate'
        ? ''
        : {
            Increment: `${target}++`,
            AddAssign: `${target} += 1`,
            NestedInJ: `j = ${target}++`,
          }[tag(s.step_kind)];
    return [
      'declare let i: number, j: number;',
      'export function f() {',
      `  for (i = 0; ${t} < 3; ${upd}) {}`,
      '}',
      '',
    ].join('\n');
  },
};
