import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { preferBooleanReturn } from '../rules/prefer-boolean-return';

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

ruleTester.run('prefer-boolean-return', preferBooleanReturn, {
  valid: [
    { name: 'already direct', code: 'return a > b;' },
    {
      name: 'same value in both branches',
      code: 'function f() { if (a) { return true; } else { return true; } }',
    },
    {
      name: 'non-boolean return',
      code: 'function f() { if (a) { return x; } return false; }',
    },
    {
      name: 'extra statement in the branch',
      code: 'function f() { if (a) { log(a); return true; } return false; }',
    },
    {
      name: 'no following return',
      code: 'function f() { if (a) return true; log(); }',
    },
    {
      name: 'following return is not a boolean literal',
      code: 'function f() { if (a) return true; return b; }',
    },
    {
      name: 'truthy number literal',
      code: 'function f() { if (a) return 1; return 0; }',
    },
    {
      name: 'else-if chain keeps both',
      code: 'function f() { if (a) return true; else if (b) return false; }',
    },
    {
      name: 'flat if returning the same value before',
      code: 'function f() { if (a) return true; if (b) return true; return false; }',
    },
    {
      name: 'different value in a nested block',
      code: 'function f() { if (a) { if (b) return true; } return false; }',
    },
    {
      name: 'return without argument',
      code: 'function f() { if (a) return; return false; }',
    },
    {
      name: 'else with a statement',
      code: 'function f() { if (a) { return true; } else { log(); } }',
    },
    {
      name: 'next return in a different block',
      code: 'function f() { if (a) { if (b) return true; } else { return false; } }',
    },
    {
      name: 'ternary test',
      code: 'function f() { if (a ? b : c) return true; return false; }',
    },
  ],
  invalid: [
    {
      name: 'if/else with a comparison',
      code: 'function f() { if (a > b) { return true; } else { return false; } }',
      output: 'function f() { return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'if/else without braces',
      code: 'function f() { if (a > b) return true; else return false; }',
      output: 'function f() { return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'false then true negates',
      code: 'function f() { if (isReady(x)) return false; return true; }',
      output: 'function f() { return !isReady(x); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'negated comparison gets parentheses',
      code: 'function f() { if (a > b) return false; return true; }',
      output: 'function f() { return !(a > b); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'non-boolean test is wrapped',
      code: 'function f() { if (value) { return true; } return false; }',
      output: 'function f() { return Boolean(value); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'boolean logical test is not wrapped',
      code: 'function f() { if (a > 1 && b < 2) return true; return false; }',
      output: 'function f() { return a > 1 && b < 2; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'negation test is not wrapped',
      code: 'function f() { if (!a) return true; return false; }',
      output: 'function f() { return !a; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'shadowed Boolean reports without a fix',
      code: 'function f(Boolean) { if (value) return true; return false; }',
      output: null,
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'comment blocks the fix',
      code: 'function f() { if (a > b) { /* c */ return true; } return false; }',
      output: null,
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'inside an else branch',
      code: 'function f() { if (x) { return 1; } else if (a > b) { return true; } else { return false; } }',
      output: 'function f() { if (x) { return 1; } else return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'asserted boolean literal',
      code: 'function f() { if (a > b) return true as const; return false; }',
      output: 'function f() { return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'Array.isArray is boolean',
      code: 'function f() { if (Array.isArray(a)) return true; return false; }',
      output: 'function f() { return Array.isArray(a); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'negated boolean test is unwrapped',
      code: 'function f() { if (!(a > b)) return false; return true; }',
      output: 'function f() { return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'nested blocks',
      code: 'function f() { if (a > b) { { return true; } } return false; }',
      output: 'function f() { return a > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'switch case',
      code: 'function f() { switch (k) { case 1: if (a > b) return true; return false; } }',
      output: 'function f() { switch (k) { case 1: return a > b; } }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'comment inside the test is kept',
      code: 'function f() { if (a /* c */ > b) return true; return false; }',
      output: 'function f() { return a /* c */ > b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'trailing comment blocks the fix',
      code: 'function f() { if (a > b) return true; return false; // keep\n}',
      output: null,
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
  ],
});

ruleTester.run('prefer-boolean-return (branches)', preferBooleanReturn, {
  valid: [],
  invalid: [
    {
      name: 'a boolean literal operand needs no coercion',
      code: 'function f(a, b, x) { if (a === b && true) return true; return false; }',
      output: 'function f(a, b, x) { return a === b && true; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'delete is boolean',
      code: 'function f(a, b, x) { if (delete a.b) return true; return false; }',
      output: 'function f(a, b, x) { return delete a.b; }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'Boolean() is boolean',
      code: 'function f(a, b, x) { if (Boolean(x)) return true; return false; }',
      output: 'function f(a, b, x) { return Boolean(x); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'another call is coerced',
      code: 'function f(a, b, x) { if (g(x)) return true; return false; }',
      output: 'function f(a, b, x) { return Boolean(g(x)); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'a sequence keeps its parentheses',
      code: 'function f(a, b, x) { if (a, b) return true; return false; }',
      output: 'function f(a, b, x) { return Boolean((a, b)); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
    {
      name: 'string-subscript Array.isArray is boolean',
      code: 'function f(a, b, x) { if (Array["isArray"](x)) return true; return false; }',
      output: 'function f(a, b, x) { return Array["isArray"](x); }',
      errors: [{ messageId: 'preferBooleanReturn' }],
    },
  ],
});
