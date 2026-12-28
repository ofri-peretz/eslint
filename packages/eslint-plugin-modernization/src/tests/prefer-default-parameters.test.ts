import { RuleTester } from '@typescript-eslint/rule-tester';
import * as espree from 'espree';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferDefaultParameters } from '../rules/prefer-default-parameters';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2025,
    sourceType: 'module',
  },
});

ruleTester.run('prefer-default-parameters', preferDefaultParameters, {
  valid: [
    {
      name: 'a destructured binding with a rest sibling is not a parameter',
      code: 'const { a = 1, ...rest } = options; use(rest ?? 2, a ?? 3);',
    },
    {
      name: 'a reassignment inside an object method that is not the first statement form stays',
      code: 'const o = { remove(state) { state = state || this.options.state; use(state); } };',
    },
    {
      name: 'a fallback after another statement is not a default',
      code: `function f(sdk, issuer) { prepare(); return issuer || sdk.issuer; }`,
    },
    {
      name: 'a constructor reassignment from instance state stays',
      code: `class C { constructor(state) { state = state || this.options.state; use(state); } }`,
    },
    {
      name: 'a class with fields does not take a parameter default',
      code: `class C { x = 1; constructor(cfg, a) { use(a || cfg.a); } }`,
    },
    {
      name: 'a computed member fallback is not a static default',
      code: `function f(cfg, a) { return a || cfg[key]; }`,
    },
    {
      name: 'a member of a call result is not a static default',
      code: `function f(cfg, a) { return a || make().x; }`,
    },
    {
      name: 'a parameter rewritten before the fallback cannot take a default',
      code: `function f(cfg, a) { cfg = other; return a || cfg.a; }`,
    },
    {
      name: 'an imported default read after a call is not immediate',
      code: `import c from 'c';\nconst f = (a) => ({ x: run(), y: a || c.a });`,
    },
    {
      name: 'an imported default read after a spread is not immediate',
      code: `import c from 'c';\nconst f = (a) => ({ ...rest, y: a || c.a });`,
    },
    {
      name: 'a module binding read inside a function is not a destructuring default',
      code: `const { a } = options; function g(fallback) { return a ?? fallback; }`,
    },
    {
      name: 'an exported destructuring is left alone',
      code: `export const { a } = options; use(a ?? 1);`,
    },
    {
      name: 'a var destructuring can be written again',
      code: `var { a } = options; use(a ?? 1);`,
    },
    { name: 'already a default', code: 'function f(a = 1) { return a; }' },
    {
      name: 'not the first statement',
      code: 'function f(a) { log(); a = a ?? 1; }',
    },
    {
      name: 'not the last parameter',
      code: 'function f(a, b) { a = a ?? 1; return [a, b]; }',
    },
    { name: 'dynamic default', code: 'function f(a) { a = a ?? make(); }' },
    { name: 'different variable', code: 'function f(a) { b = b ?? 1; }' },
    { name: 'different operator', code: 'function f(a) { a = a && 1; }' },
    { name: 'rest parameter', code: 'function f(...a) { a = a ?? []; }' },
    {
      name: 'rest property',
      code: 'function f({ a, ...rest }) { rest ??= {}; return rest; }',
    },
    {
      name: 'call before the reassignment',
      code: 'function f({ items }) { log(items); items ??= []; return items; }',
    },
    {
      name: 'default uses a later binding',
      code: 'function f({ a, b }) { a ??= b; return a; }',
    },
    {
      name: 'read elsewhere before',
      code: 'function f({ a }, copy = a) { a ??= 1; return copy; }',
    },
    {
      name: 'reassigned in an inner function',
      code: 'function f(a) { function reset() { a ??= 1; } return reset; }',
    },
    {
      name: 'read without the fallback too',
      code: 'function f(a) { log(a); return a ?? 1; }',
    },
    { name: 'discarded fallback', code: 'function f(a) { a ?? 1; }' },
    {
      name: 'spread fallback is useless',
      code: 'const copy = options => ({ ...(options || {}) });',
    },
    {
      name: 'different fallbacks',
      code: 'function f(a) { return [a ?? 1, a ?? 2]; }',
    },
    {
      name: 'followed by a required parameter',
      code: 'function f(a, b) { return [a ?? 1, b]; }',
    },
    {
      name: 'fallback check disabled',
      code: 'function f(a) { return a ?? 1; }',
      options: [{ checkFallbackExpressions: false }],
    },
    {
      name: 'assignment to another property',
      code: 'function f(a) { a.x = a.x ?? 1; }',
    },
    {
      name: 'imported default read after another local',
      code: 'import { MIN } from "m";\nfunction f(o) { const { version } = o; return run({ version: version ?? MIN }); }',
    },
    {
      name: 'imported default read after a call',
      code: 'import d from "d";\nfunction f(a) { return g(h(), a ?? d); }',
    },
    {
      name: 'imported default read second',
      code: 'import d from "d";\nfunction f(a) { const n = a.x, m = a ?? d; return m + n; }',
    },
    {
      name: 'imported default after a destructuring declaration',
      code: 'import d from "d";\nfunction f(a) { const { x } = g(); return a ?? d; }',
    },
    {
      name: 'imported default in a generator',
      code: 'import d from "d";\nfunction* f(a) { a ??= d; }',
    },
    {
      name: 'imported default before a parameter pattern',
      code: 'import d from "d";\nfunction f(a, { b } = {}) { a ??= d; return b; }',
    },
    {
      name: 'TypeScript: the parameter is written again later',
      code: 'function f(options) { options = options || {}; if (isString(options)) options = { url: options }; return options; }',
    },
  ],
  invalid: [
    {
      name: 'non-null assertion on the fallback root',
      code: 'function f(cfg, a) { return a || cfg!.a; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'trivial operands before the fallback in an object literal',
      code: "import c from 'c';\nconst f = (a) => ({ ['k']: 1, s: { q: c, r: () => 0 } as S, y: a || c.a });",
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'mixed declaration',
      code: 'function f(a) { const { b } = a, c = 1; return [b ?? 1, c]; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'destructuring declaration nested in a block, read in a callback',
      code: `function poll({ cursor }) { try { const { cursor: next } = response; later(() => next ?? cursor); } catch {} }`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of an earlier parameter',
      code: `function getWellKnown(sdk, issuer) { var uri = issuer || sdk.options.issuer; return get(uri); }`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of this, reassigned in a method',
      code: `class C { set(state) { state = state || this.options.state; return state; } }`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of this in a mixin class expression',
      code: `const mix = (Base) => class extends Base { get(state) { state = state || this.options.state; if (state) return state; } };`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of this in an untyped object method',
      languageOptions: { parser: espree },
      code: `const o = { remove(state) { state = state || this.options['state']; use(state); } };`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of an import read first inside an object literal',
      code: `import { STEP } from 'c';
const bag = (step, kind?) => ({ a: { submit: { step: step || STEP.ONE }, list: [] }, kind });`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'property of a default import in the first declaration',
      code: `import config from 'c';
function f(a, hosted) { const all = hosted || config.languages; return all; }`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'static property of the enclosing class',
      code: `class Token { toJwt(algorithm) { algorithm = algorithm || Token.DEFAULT; return algorithm; } }`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'module-level destructuring',
      code: `const fallback = 1;
const { a } = options;
use(a ?? fallback);`,
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'imported default read immediately',
      code: 'import d from "d";\nfunction f(a) { return a ?? d; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'imported default in the first declaration',
      code: 'import d from "d";\nfunction f({ a }) { const n = a ?? d; return n; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'nullish assignment',
      code: 'function f(a) { a = a ?? 1; return a; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'nullish assign operator',
      code: 'function f(a) { a ??= "x"; return a; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'arrow function',
      code: 'const f = (a) => { a = a ?? []; return a; };',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'object default',
      code: 'function f(opts) { opts = opts ?? {}; return opts; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'function expression',
      code: 'const f = function (a, b) { b = b ?? null; return b; };',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'untyped || is reported',
      code: 'function f(a) { a = a || 1; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'destructured parameter',
      code: 'function f({ a }) { a = a ?? 1; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'followed only by optional parameters',
      code: 'function f(a, b = 2) { a ??= 1; return [a, b]; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'if undefined',
      code: 'function f(a) { if (a === undefined) { a = 1; } return a; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'typeof conditional',
      code: 'function f(a) { a = typeof a === "undefined" ? 1 : a; return a; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'default from an earlier binding',
      code: 'function f({ name, label }) { label ??= name; return label; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'only read through a fallback',
      code: 'function f(a) { return a ?? 1; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'fallback before rest parameters',
      code: 'function f(a, ...items) { return a ?? 1; }',
      errors: [{ messageId: 'preferDefault' }],
    },
    {
      name: 'local destructured binding',
      code: 'function f(range) { const { min } = range; return use(min ?? 0); }',
      errors: [{ messageId: 'preferDefault' }],
    },
  ],
});

ruleTester.run(
  'prefer-default-parameters (branches)',
  preferDefaultParameters,
  {
    valid: [
      {
        name: 'a parameter declared twice',
        code: 'function f(a) { var a; return a ?? 1; }',
      },
      {
        name: 'interpolated template default',
        code: 'function f(a) { a ??= `x${y}`; }',
      },
      {
        name: 'delete expression default',
        code: 'function f(a) { a ??= delete b.c; }',
      },
      { name: 'array with a hole', code: 'function f(a) { a ??= [,]; }' },
      { name: 'array with a spread', code: 'function f(a) { a ??= [...b]; }' },
      {
        name: 'object with a spread',
        code: 'function f(a) { a ??= { ...b }; }',
      },
      {
        name: 'object with a computed key',
        code: 'function f(a) { a ??= { [k]: 1 }; }',
      },
      {
        name: 'object with a method',
        code: 'function f(a) { a ??= { m() {} }; }',
      },
      {
        name: 'undeclared identifier default',
        code: 'function f(a) { a ??= later; }',
      },
      {
        name: 'builtin without a definition',
        code: 'function f(a) { a ??= Infinity; }',
      },
      {
        name: 'module binding declared afterwards',
        code: 'function f(a) { a ??= d; return a; }\nconst d = 1;',
      },
      {
        name: 'function declared inside',
        code: 'function f(a) { a ??= g; function g() {} }',
      },
      {
        name: 'let of an enclosing function',
        code: 'function o() { let d = 1; function f(a) { a ??= d; } }',
      },
      {
        name: 'earlier closure sees the binding',
        code: 'function f(a) { let n = 0; a ??= 1; return () => a; }',
      },
      {
        name: 'a test that is not a comparison',
        code: 'function f(a) { a = a ? 1 : a; }',
      },
      {
        name: 'a null comparison',
        code: 'function f(a) { a = a === null ? 1 : a; }',
      },
      {
        name: 'a comparison with another string',
        code: 'function f(a) { a = typeof a === "string" ? 1 : a; }',
      },
      {
        name: 'a loose operator',
        code: 'function f(a) { a = a > undefined ? 1 : a; }',
      },
      {
        name: 'the conditional keeps another value',
        code: 'function f(a) { a = a === undefined ? 1 : b; }',
      },
      {
        name: 'if with else',
        code: 'function f(a) { if (a === undefined) a = 1; else log(a); }',
      },
      {
        name: 'if not undefined',
        code: 'function f(a) { if (a !== undefined) a = 1; }',
      },
      {
        name: 'if with two statements',
        code: 'function f(a) { if (a === undefined) { a = 1; log(); } }',
      },
      {
        name: 'if without an assignment statement',
        code: 'function f(a) { if (a === undefined) return; }',
      },
      {
        name: 'if calling something',
        code: 'function f(a) { if (a === undefined) log(); }',
      },
      {
        name: 'if with a compound assignment',
        code: 'function f(a) { if (a === undefined) a += 1; }',
      },
      {
        name: 'if assigning another name',
        code: 'function f(a) { if (a === undefined) b = 1; }',
      },
      { name: 'arithmetic reassignment', code: 'function f(a) { a += 1; }' },
      { name: 'unused parameter', code: 'function f(a) { return 1; }' },
      {
        name: 'read through arithmetic',
        code: 'function f(a) { return a + 1; }',
      },
      { name: 'voided fallback', code: 'function f(a) { void (a ?? 1); }' },
      {
        name: 'fallback in a for update',
        code: 'function f(a) { for (; x; a ?? 1) {} }',
      },
      {
        name: 'fallback in a for init',
        code: 'function f(a) { for (a ?? 1; x;) {} }',
      },
      {
        name: 'fallback before a comma',
        code: 'function f(a) { return (a ?? 1, 2); }',
      },
      {
        name: 'fallback in a discarded conditional',
        code: 'function f(a) { x ? (a ?? 1) : 2; }',
      },
      {
        name: 'fallback in a discarded logical',
        code: 'function f(a) { x && (a ?? 1); }',
      },
      {
        name: 'fallback cast and discarded',
        code: 'function f(a) { (a ?? 1) as number; }',
      },
      {
        name: 'fallback satisfies and discarded',
        code: 'function f(a) { (a ?? 1) satisfies number; }',
      },
      {
        name: 'fallback asserted non-null and discarded',
        code: 'function f(a) { (a ?? 1)!; }',
      },
      {
        name: 'dynamic read fallback',
        code: 'function f(a) { return a ?? make(); }',
      },
      {
        name: 'empty list into a constructor',
        code: 'function f(a) { return new Set(a ?? []); }',
      },
      { name: 'setter', code: 'class A { set x(a) { a ??= 1; } }' },
      { name: 'object setter', code: 'const o = { set x(a) { a ??= 1; } };' },
      { name: 'use strict', code: 'function f(a) { "use strict"; a ??= 1; }' },
      {
        name: 'parameter property',
        code: 'class A { constructor(private a?: number) { use(a ?? 1); } }',
      },
      {
        name: 'local var destructuring',
        code: 'function f(a) { var { b } = a; return b ?? 1; }',
      },
    ],
    invalid: [
      {
        name: 'static template',
        code: 'function f(a) { a ??= `x`; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'negative number',
        code: 'function f(a) { a ??= -1; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'literal array',
        code: 'function f(a) { a ??= [1]; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'literal object',
        code: 'function f(a) { a ??= { k: 1, ["j"]: 2 }; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'imported default',
        code: 'import d from "d";\nfunction f(a) { a ??= d; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'earlier parameter as default',
        code: 'function f(d, a) { a ??= d; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'module const',
        code: 'const d = 1;\nfunction f(a) { a ??= d; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'module let',
        code: 'let d = 1;\nfunction f(a) { a ??= d; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'module function',
        code: 'function f(a) { a ??= g; }\nfunction g() {}',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'script global',
        code: 'var d = 1;\nfunction f(a) { a ??= d; }',
        languageOptions: {
          sourceType: 'script',
          parserOptions: { sourceType: 'script' },
        },
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'const of an enclosing function',
        code: 'function o() { const d = 1; function f(a) { a ??= d; } }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'harmless statement before',
        code: 'function f(a) { let n = 0; a ??= 1; return n; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'undefined on the left',
        code: 'function f(a) { a = undefined === a ? 1 : a; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'not-undefined conditional',
        code: 'function f(a) { a = a !== undefined ? a : 1; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'if without a block',
        code: 'function f(a) { if (a === undefined) a = 1; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'conditional read',
        code: 'function f(a) { return a === undefined ? 1 : a; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'typeof conditional read',
        code: 'function f(a) { return typeof a === "undefined" ? 1 : a; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'typeof is not a discard',
        code: 'function f(a) { return typeof (a ?? 1); }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'for test uses the value',
        code: 'function f(a) { for (; a ?? 1;) {} }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'last of a used sequence',
        code: 'function f(a) { return (0, a ?? 1); }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'used conditional',
        code: 'function f(a) { return x ? (a ?? 1) : 2; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'used logical',
        code: 'function f(a) { return x && (a ?? 1); }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'spread of a non-empty fallback',
        code: 'function f(a) { return [...(a ?? [1])]; }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'empty list into a call',
        code: 'function f(a) { return g(a ?? []); }',
        errors: [{ messageId: 'preferDefault' }],
      },
      {
        name: 'array destructured local',
        code: 'function f(a) { const [b] = a; return b ?? 1; }',
        errors: [{ messageId: 'preferDefault' }],
      },
    ],
  },
);
