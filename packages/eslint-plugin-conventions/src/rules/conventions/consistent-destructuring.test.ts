import { RuleTester } from '@typescript-eslint/rule-tester';
import parser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { consistentDestructuring } from './consistent-destructuring';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2025, sourceType: 'module' },
});

ruleTester.run('consistent-destructuring', consistentDestructuring, {
  valid: [
    {
      name: 'accepts: uses the binding',
      code: 'const { a } = o;\na;',
    },
    {
      name: 'accepts: property not destructured',
      code: 'const { a } = o;\no.b;',
    },
    {
      name: 'accepts: read before the destructuring',
      code: 'o.a;\nconst { a } = o;\n',
    },
    {
      name: 'accepts: let destructuring',
      code: 'let { a } = o;\no.a;',
    },
    {
      name: 'accepts: call as source',
      code: 'const { a } = f();\nf().a;',
    },
    {
      name: 'accepts: no pattern',
      code: 'const a = o.a;\no.a;',
    },
    {
      name: 'accepts: array pattern',
      code: 'const [a] = o;\no.a;',
    },
    {
      name: 'accepts: method call keeps this',
      code: 'const { a } = o;\no.a();',
    },
    {
      name: 'accepts: constructor',
      code: 'const { a } = o;\nnew o.a();',
    },
    {
      name: 'accepts: tag',
      code: 'const { a } = o;\no.a`x`;',
    },
    {
      name: 'accepts: property assigned',
      code: 'const { a } = o;\no.a = 1;\no.a;',
    },
    {
      name: 'accepts: update',
      code: 'const { a } = o;\no.a++;',
    },
    {
      name: 'accepts: delete',
      code: 'const { a } = o;\ndelete o.a;',
    },
    {
      name: 'accepts: array target',
      code: 'const { a } = o;\n[o.a] = b;',
    },
    {
      name: 'accepts: object target',
      code: 'const { a } = o;\n({ x: o.a } = b);',
    },
    {
      name: 'accepts: rest target',
      code: 'const { a } = o;\n[...o.a] = b;',
    },
    {
      name: 'accepts: defaulted target',
      code: 'const { a } = o;\n[o.a = 1] = b;',
    },
    {
      name: 'accepts: for-of target',
      code: 'const { a } = o;\nfor (o.a of b) {}',
    },
    {
      name: 'accepts: for-in target',
      code: 'const { a } = o;\nfor (o.a in b) {}',
    },
    {
      name: 'accepts: call in between',
      code: 'const { a } = o;\nchange(o);\no.a;',
    },
    {
      name: 'accepts: constructor in between',
      code: 'const { a } = o;\nnew C(o);\no.a;',
    },
    {
      name: 'accepts: tag call in between',
      code: 'const { a } = o;\nt`${o}`;\no.a;',
    },
    {
      name: 'accepts: await in between',
      code: 'async function f(o) { const { a } = o; await p; return o.a; }',
    },
    {
      name: 'accepts: yield in between',
      code: 'function* f(o) { const { a } = o; yield; return o.a; }',
    },
    {
      name: 'accepts: inside a nested function',
      code: 'const { a } = o;\n() => o.a;',
    },
    {
      name: 'accepts: other this in a class field',
      code: 'const { a } = this;\nclass B { p = this.a; }',
    },
    {
      name: 'accepts: outside the block',
      code: '{ const { a } = o; }\no.a;',
    },
    {
      name: 'accepts: object reassigned',
      code: 'let o = {};\nconst { a } = o;\no = {};\no.a;',
    },
    {
      name: 'accepts: object shadowed',
      code: 'const { a } = o;\n{ const o = {}; o.a; }',
    },
    {
      name: 'accepts: binding shadowed',
      code: 'const { a } = o;\n{ const a = 1; o.a; }',
    },
    {
      name: 'accepts: default value differs',
      code: 'const { a = 1 } = o;\no.a;',
    },
    {
      name: 'accepts: rest element',
      code: 'const { ...a } = o;\no.a;',
    },
    {
      name: 'accepts: computed variable key',
      code: 'const { [k]: a } = o;\no.k;',
    },
    {
      name: 'accepts: computed variable read',
      code: 'const { a } = o;\no[a];',
    },
    {
      name: 'accepts: nested pattern',
      code: 'const { a: { b } } = o;\no.a;',
    },
    {
      name: 'accepts: this inside a static block',
      code: 'const { a } = this;\nclass B { static { this.a; } }',
    },
  ],
  invalid: [
    {
      name: 'reports: read again',
      code: 'const { a } = o;\no.a;',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: computed string read',
      code: "const { a } = o;\no['a'];",
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: computed string pattern key',
      code: "const { ['a']: a } = o;\no.a;",
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: renamed binding',
      code: 'const { a: b } = o;\no.a;',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: method on the property',
      code: 'const { a } = o;\no.a.c();',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: call argument',
      code: 'const { a } = o;\nuse(o.a);',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: object literal value',
      code: 'const { a } = o;\nconst x = { y: o.a };',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: right side of an assignment',
      code: 'const { a } = o;\nz = o.a;',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: nested block',
      code: 'const { a } = o;\nif (b) { o.a; }',
      errors: [{ messageId: 'useBinding' }],
    },
    {
      name: 'reports: this source',
      code: 'class B { m() { const { a } = this; return this.a; } }',
      errors: [{ messageId: 'useBinding' }],
    },
  ],
});
