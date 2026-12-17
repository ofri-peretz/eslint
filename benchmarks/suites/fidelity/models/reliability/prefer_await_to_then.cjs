const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const METHOD = {
  MThen: 'then',
  MCatch: 'catch',
  MFinally: 'finally',
  MOther: 'map',
};

module.exports = {
  rule: 'prefer-await-to-then',
  domain: 4 * 5,
  traces: 800,
  key: keyOf('method', 'ctx'),
  code: (s) => {
    const m = METHOD[tag(s.method)];
    const call = `p.${m}(g)`;
    const body = {
      InFunction: `export function f() { return ${call}; }`,
      TopLevel: `export const r = ${call};`,
      InAwait: `export async function f() { return await ${call}; }`,
      InConstructor: `export class A { constructor() { ${call}; } }`,
      CyChain: `export function f() { return cy.get('a').${m}(g); }`,
    }[tag(s.ctx)];
    return [
      'declare const p: any;',
      'declare const cy: any;',
      'declare function g(x: any): any;',
      body,
      '',
    ].join('\n');
  },
};
