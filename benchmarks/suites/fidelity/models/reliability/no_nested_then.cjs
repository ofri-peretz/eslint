const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OUTER = {
  OThen: 'then',
  OCatch: 'catch',
  OFinally: 'finally',
  OMap: 'map',
};
const INNER = { IThen: 'then', ICatch: 'catch', IFinally: 'finally' };
const ARG = {
  UNone: '() => 1',
  UParam: '() => u',
  ULocal: '() => loc',
  UOutside: '() => ext',
};

module.exports = {
  rule: 'no-nested-then',
  domain: 4 * 3 * 4,
  traces: 1500,
  key: keyOf('outer', 'inner', 'uses'),
  code: (s) =>
    [
      'declare const p: any;',
      'declare const q: any;',
      'declare const ext: number;',
      `export const r = p.${OUTER[tag(s.outer)]}((u: number) => {`,
      '  const loc = u + 1;',
      `  return q.${INNER[tag(s.inner)]}(${ARG[tag(s.uses)]});`,
      '});',
      '',
    ].join('\n'),
};
