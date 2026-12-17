const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const FIRST = { Resolve: 'resolve(1)', Reject: "reject(new Error('x'))" };
const SECOND = {
  Resolve2: 'resolve(2)',
  Reject2: "reject(new Error('y'))",
  Other: 'note()',
};

const body = (layout, a, b) =>
  ({
    Seq: [`${a};`, `${b};`],
    ReturnBetween: [`${a};`, 'return;', `${b};`],
    IfThenFirst: [`if (c) ${a};`, `${b};`],
    IfElse: [`if (c) ${a}; else ${b};`],
    GuardReturn: [`if (c) { ${a}; return; }`, `${b};`],
    ThrowBetween: [`${a};`, "throw new Error('z');", `${b};`],
    LoopFirst: [`while (c) ${a};`, `${b};`],
    TryFinally: [`try { ${a}; } finally { ${b}; }`],
  })[layout];

module.exports = {
  rule: 'no-double-promise-settle',
  domain: 2 * 3 * 8 * 3,
  traces: 6000,
  key: keyOf('first', 'second', 'layout', 'executor'),
  code: (s) => {
    const executor = tag(s.executor);
    const lines = body(
      tag(s.layout),
      FIRST[tag(s.first)],
      SECOND[tag(s.second)],
    );
    if (executor === 'InlineReassigned') lines.unshift('resolve = reject;');
    const inner = lines.map((l) => `  ${l}`);
    return [
      'declare const c: boolean;',
      'declare function note(): void;',
      ...(executor === 'ByReference'
        ? [
            'function run(resolve: any, reject: any) {',
            ...inner,
            '}',
            'export const p = new Promise(run);',
          ]
        : [
            'export const p = new Promise((resolve, reject) => {',
            ...inner,
            '});',
          ]),
      '',
    ].join('\n');
  },
};
