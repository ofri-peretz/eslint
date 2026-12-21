const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-global-this',
  domain: 7,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      ReadCall: src('declare const s: string;', 'globalThis.JSON.parse(s);'),
      ReadValue: src('x = globalThis.Math;'),
      ExistenceCheck: src('if (globalThis.JSON) {}'),
      WriteTarget: src('globalThis.JSON = null;'),
      OptionalChain: src('x = globalThis.JSON?.parse;'),
      UnknownName: src('x = globalThis.undeclaredThing;'),
      ShadowedGlobalThis: src(
        'declare const globalThis: { JSON: unknown };',
        'x = globalThis.JSON;',
      ),
    }[tag(s.scenario)];
    return code;
  },
};
