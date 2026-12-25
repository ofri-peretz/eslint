const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

/** What the accessor body does with `this`, per accessor kind. */
const GETTER = {
  ReadSame: 'return this.x;',
  ReadBracket: "return this['x'];",
  WriteSame: 'this.x = 1; return 1;',
  CompoundSame: 'this.x += 1; return 1;',
  ReadOther: 'return this.y;',
  WriteOther: 'this.y = 1; return 1;',
};
const SETTER = {
  ReadSame: 'void this.x;',
  ReadBracket: "void this['x'];",
  WriteSame: 'this.x = v;',
  CompoundSame: 'this.x += v;',
  ReadOther: 'void this.y;',
  WriteOther: 'this.y = v;',
};

module.exports = {
  rule: 'no-accessor-recursion',
  domain: 2 * 2 * 6,
  traces: 1500,
  key: keyOf('kind', 'host', 'access'),
  code: (s) => {
    const kind = tag(s.kind);
    const body = (kind === 'Getter' ? GETTER : SETTER)[tag(s.access)];
    const head = kind === 'Getter' ? 'get x()' : 'set x(v)';
    const accessor = `${head} { ${body} }`;
    return tag(s.host) === 'Class'
      ? `export class A { ${accessor} }\n`
      : `export const o = { ${accessor} };\n`;
  },
};
