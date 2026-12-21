const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

// Two distinct members of each kind, and a respelling of the first that
// differs only in whitespace.
const MEMBER = {
  Keyword: ['string', 'number', 'string'],
  Ref: ['Foo', 'Bar', 'Foo'],
  Generic: ['Promise<string>', 'Promise<number>', 'Promise< string >'],
  ObjectLit: ['{ a: string }', '{ a: number }', '{  a:  string  }'],
  Literal: ["'x'", "'y'", "'x'"],
  ArrayOf: ['string[]', 'number[]', 'string [ ]'],
};

// The composite's member list for a shape, `op` joining them.
function members(shape, [a, b, spaced]) {
  switch (shape) {
    case 'Distinct':
      return [a, b, 'Other'];
    case 'DupAdjacent':
      return [a, a, b];
    case 'DupFar':
      return [a, b, 'Other', a];
    case 'DupTriple':
      return [a, b, a, a];
    case 'DupSpaced':
      return [a, b, spaced];
    default:
      return [a, b];
  }
}

module.exports = {
  rule: 'no-duplicate-type-constituent',
  domain: 252,
  traces: 3500,
  key: keyOf('composite', 'member', 'shape', 'place'),
  code: (s) => {
    const op = tag(s.composite) === 'Union' ? ' | ' : ' & ';
    const shape = tag(s.shape);
    const kind = MEMBER[tag(s.member)];
    let type = members(shape, kind).join(op);
    let extra = '';
    if (shape === 'AcrossComposites') {
      // The same member in a second composite: separate types, no repeat.
      extra = `type U = ${[kind[0], 'Other'].join(op)};\n`;
    } else if (shape === 'NestedShared') {
      // `A & (A | B)`: the nested composite is a different list.
      type = `${kind[0]}${op}(${[kind[0], kind[1]].join(op === ' | ' ? ' & ' : ' | ')})`;
    }
    switch (tag(s.place)) {
      case 'Alias':
        return `type T = ${type};\n${extra}`;
      case 'Param':
        return `declare function f(x: ${type}): void;\n${extra}`;
      default:
        return `type T = Array<${type}>;\n${extra}`;
    }
  },
};
