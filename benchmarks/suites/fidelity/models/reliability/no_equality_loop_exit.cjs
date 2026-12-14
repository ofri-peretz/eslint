const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OP = { Eq: '==', StrictEq: '===', Ne: '!=', StrictNe: '!==', Lt: '<' };
const STEP = {
  Inc: 'i++',
  Dec: 'i--',
  AddOne: 'i += 1',
  SubOne: 'i -= 1',
  AddThree: 'i += 3',
};
const START = { StartLow: '0', StartHigh: '10', StartVar: 'start' };
const END = { EndLow: '0', EndHigh: '10', EndVar: 'end' };

module.exports = {
  rule: 'no-equality-loop-exit',
  domain: 5 * 5 * 3 * 3 * 2 * 2 * 2,
  traces: 20000,
  key: keyOf('op', 'stepKind', 'start', 'end', 'use', 'tested', 'side'),
  code: (s) => {
    const counter = tag(s.tested) === 'Counter' ? 'i' : 'j';
    const op = OP[tag(s.op)];
    const end = END[tag(s.end)];
    const cmp =
      tag(s.side) === 'CounterLeft'
        ? `${counter} ${op} ${end}`
        : `${end} ${op} ${counter}`;
    return [
      'declare const start: number, end: number;',
      'declare function use(x: number): void;',
      'export function f() {',
      '  const j = 0;',
      `  for (let i = ${START[tag(s.start)]}; ${cmp}; ${STEP[tag(s.stepKind)]}) {`,
      `    use(${tag(s.use) === 'Touched' ? 'i' : 'j'});`,
      '  }',
      '}',
      '',
    ].join('\n');
  },
};
