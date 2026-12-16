const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const NAME = {
  NCb: 'cb',
  NCallback: 'callback',
  NNext: 'next',
  NDone: 'done',
  NOther: 'handler',
};

module.exports = {
  rule: 'no-callback-in-promise',
  domain: 9 * 5,
  traces: 1500,
  key: keyOf('form', 'name'),
  code: (s) => {
    const n = NAME[tag(s.name)];
    const f = tag(s.form);
    const body = {
      ThenArg: `p.then(${n});`,
      CatchArg: `p.catch(${n});`,
      FinallyArg: `p.finally(${n});`,
      CallInThen: `p.then((d) => ${n}(null, d));`,
      CallInCatch: `p.catch((e) => ${n}(e));`,
      CallInFinally: `p.finally(() => ${n}());`,
      CallOutside: `${n}(null, 1);`,
      CallInTimeout: `p.then((d) => setTimeout(() => ${n}(null, d), 0));`,
      CallInNextTick: `p.then((d) => process.nextTick(() => ${n}(null, d)));`,
    }[f];
    return [
      'declare const p: Promise<any>;',
      `declare function ${n}(...args: any[]): void;`,
      `export function f() {`,
      `  ${body}`,
      '}',
      '',
    ].join('\n');
  },
};
