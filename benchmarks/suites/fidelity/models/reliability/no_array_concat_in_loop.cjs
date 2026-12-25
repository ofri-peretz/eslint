const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const INIT = { Empty: '[]', NonEmpty: '[1]', Call: 'make()' };
const LOOP = {
  ForOf: ['for (const x of xs) {', '}'],
  While: ['while (more()) {', '}'],
  NoLoop: ['{', '}'],
};
const STMT = {
  Accumulate: 'a = a.concat(x);',
  OtherTarget: 'b = a.concat(x);',
  Push: 'a.push(x);',
};

module.exports = {
  rule: 'no-array-concat-in-loop',
  domain: 3 * 3 * 2 * 3,
  traces: 1500,
  key: keyOf('start', 'loop', 'place', 'stmt'),
  code: (s) => {
    const decl = `let a = ${INIT[tag(s.start)]};`;
    const [open, close] = LOOP[tag(s.loop)];
    const inside = tag(s.place) === 'InBody';
    return [
      'declare function make(): number[];',
      'declare function more(): boolean;',
      'declare const xs: number[];',
      'export function f() {',
      '  let b: number[] = [];',
      ...(inside ? [] : [`  ${decl}`]),
      `  ${open}`,
      ...(inside ? [`    ${decl}`] : []),
      `    ${STMT[tag(s.stmt)]}`,
      `  ${close}`,
      '  return [a, b];',
      '}',
      '',
    ].join('\n');
  },
};
