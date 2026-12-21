const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const DECL = {
  Function: ['function target() {}', 'target'],
  Class: ['class target {}', 'target'],
  Import: ["import target from './target';", 'target'],
  Const: ['const target = () => 1;', 'target'],
  Global: ['', 'Date'],
  Member: ['declare const ns: any;', 'ns.target'],
  Unresolved: ['declare const keep: any;', 'target'],
};

const call = (use, name) => (use === 'New' ? `new ${name}();` : `${name}();`);

module.exports = {
  rule: 'consistent-new-call',
  domain: 84,
  traces: 1200,
  key: keyOf('callee', 'first', 'second', 'where'),
  code: (s) => {
    const [decl, name] = DECL[tag(s.callee)];
    const first = call(tag(s.first), name);
    const second = call(tag(s.second), name);
    const where = tag(s.where);
    const rest =
      where === 'SameScope'
        ? [second]
        : where === 'NestedFunction'
          ? ['function inner() {', `  ${second}`, '}']
          : // The parameter shadows the callee, so the second call is a
            // different binding. A member callee has no name to shadow.
            [`function inner(${name.split('.')[0]}) {`, `  ${second}`, '}'];
    return [decl, first, ...rest, ''].join('\n');
  },
};
