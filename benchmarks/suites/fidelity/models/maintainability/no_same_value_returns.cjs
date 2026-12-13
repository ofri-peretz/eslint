const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-same-value-returns',
  domain: 4 * 3,
  traces: 200,
  key: keyOf('value', 'end'),
  code: (s) => {
    const v = tag(s.value);
    const e = tag(s.end);
    const first = {
      SameLiteral: 'false',
      DiffLiteral: 'false',
      SameLocal: 'x',
      ChangedLocal: 'x',
    }[v];
    const second = {
      SameLiteral: 'false',
      DiffLiteral: 'true',
      SameLocal: 'x',
      ChangedLocal: 'x',
    }[v];
    const decl =
      v === 'SameLocal' || v === 'ChangedLocal' ? '  let x = compute();' : '';
    const change = v === 'ChangedLocal' ? '  x = 2;' : '';
    const last = {
      AllReturn: `  return ${second};`,
      FallOff: '  work();',
      BareReturn: '  return;',
    }[e];
    // FallOff and BareReturn need two returns of a value, so the second sits behind a test.
    const body =
      e === 'AllReturn'
        ? [decl, '  if (a < 0) {', `    return ${first};`, '  }', change, last]
        : e === 'FallOff'
          ? [
              decl,
              '  if (a < 0) {',
              `    return ${first};`,
              '  }',
              '  if (a > 9) {',
              `    return ${second};`,
              '  }',
              last,
            ]
          : [decl, '  if (a < 0) {', `    return ${first};`, '  }', last];
    return src(
      'declare function compute(): number;',
      'declare function work(): void;',
      'export function f(a: number) {',
      body.filter(Boolean),
      '}',
    );
  },
};
