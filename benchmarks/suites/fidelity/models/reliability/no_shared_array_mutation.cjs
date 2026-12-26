const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const RECV = {
  Param: 'items',
  ModuleConst: 'SHARED',
  Spread: '[...items]',
  Slice: 'items.slice()',
  Local: 'local',
  Unknown: 'unknown',
};

module.exports = {
  rule: 'no-shared-array-mutation',
  domain: 6 * 2 * 3,
  traces: 1500,
  key: keyOf('recv', 'method', 'use'),
  code: (s) => {
    const call = `${RECV[tag(s.recv)]}.${tag(s.method)}()`;
    const use = tag(s.use);
    const stmt =
      use === 'Result'
        ? `return ${call};`
        : use === 'Void'
          ? `void ${call};`
          : `${call};`;
    return [
      'const SHARED: number[] = [3, 1];',
      'export function f(items: number[], unknown: any) {',
      '  const local: number[] = [];',
      '  local.push(1);',
      `  ${stmt}`,
      '  return SHARED;',
      '}',
      '',
    ].join('\n');
  },
};
