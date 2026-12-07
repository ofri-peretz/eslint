const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'prefer-merged-if',
  domain: 2 * 3 * 2 * 2 * 2,
  traces: 600,
  key: keyOf('outerElse', 'outerBody', 'innerElse', 'innerBody', 'context'),
  code: (s) => {
    const innerThen =
      tag(s.innerBody) === 'InnerBraced' ? '{ save(); }' : 'save();';
    const innerElse =
      tag(s.innerElse) === 'InnerWithElse' ? ' else { drop(); }' : '';
    const inner = `if (b) ${innerThen}${innerElse}`;
    const outerThen = {
      Braced: `{ ${inner} }`,
      Bare: inner,
      BracedWithExtra: `{ log(); ${inner} }`,
    }[tag(s.outerBody)];
    // A braced `else` keeps a dangling-else from changing which `if` owns it.
    const wrapped =
      tag(s.outerBody) === 'Bare' ? `{ ${outerThen} }` : outerThen;
    const outerElse =
      tag(s.outerElse) === 'WithElse' ? ' else { drop(); }' : '';
    const then = outerElse ? wrapped : outerThen;
    const outer = `if (a) ${then}${outerElse}`;
    const stmt =
      tag(s.context) === 'ElseIf' ? `if (z) { log(); } else ${outer}` : outer;
    return src(
      'declare const a: boolean;',
      'declare const b: boolean;',
      'declare const z: boolean;',
      'declare function save(): void;',
      'declare function drop(): void;',
      'declare function log(): void;',
      'export function f() {',
      `  ${stmt}`,
      '}',
    );
  },
};
