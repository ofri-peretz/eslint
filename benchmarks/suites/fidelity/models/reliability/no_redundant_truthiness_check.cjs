const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const OUTER = {
  OuterIf: 'x',
  IfNotX: '!x',
  IfXAndY: 'x && y',
  IfXOrY: 'x || y',
  IfY: 'y',
};

const INNER = {
  IfX: 'if (x) { run(); }',
  NotXArgument: 'run(!x);',
  OrLeft: 'x || run();',
  ValueRight: 'run(z && x);',
  MemberAccess: 'run(x.a);',
};

module.exports = {
  rule: 'no-redundant-truthiness-check',
  domain: 5 * 2 * 5 * 3,
  traces: 3000,
  key: keyOf('outer', 'branch', 'inner', 'write'),
  code: (s) => {
    const write = tag(s.write);
    const inner = [
      ...(write === 'InBranch' ? ['x = next();'] : []),
      INNER[tag(s.inner)],
    ].join(' ');
    const branches =
      tag(s.branch) === 'Then'
        ? `{ ${inner} } else { other(); }`
        : `{ other(); } else { ${inner} }`;
    return [
      'declare function run(...a: any[]): void;',
      'declare function other(): void;',
      'declare function next(): any;',
      'export function f(x: any, y: any, z: any) {',
      `  if (${OUTER[tag(s.outer)]}) ${branches}`,
      ...(write === 'AfterBranch' ? ['  x = next();'] : []),
      '}',
      '',
    ].join('\n');
  },
};
