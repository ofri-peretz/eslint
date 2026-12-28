/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';

import { noInvalidStyleSetProperty } from './no-invalid-style-set-property';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2024, sourceType: 'module' },
});

ruleTester.run('no-invalid-style-set-property', noInvalidStyleSetProperty, {
  valid: [
    {
      name: "allows: el.style.setProperty('--fooBar', 'x');",
      code: "el.style.setProperty('--fooBar', 'x');",
    },
    {
      name: "allows: el.style.setProperty('color', '\"!important\"');",
      code: "el.style.setProperty('color', '\"!important\"');",
    },
    {
      name: "allows: el.style.setProperty('color', '', 'x');",
      code: "el.style.setProperty('color', '', 'x');",
    },
    {
      name: "allows: el.style.setProperty('background-color', 'red');",
      code: "el.style.setProperty('background-color', 'red');",
    },
    {
      name: "allows: el.style.setProperty('--myColor', 'red');",
      code: "el.style.setProperty('--myColor', 'red');",
    },
    {
      name: "allows: el.style.setProperty('COLOR', 'red', 'IMPORTANT');",
      code: "el.style.setProperty('COLOR', 'red', 'IMPORTANT');",
    },
    {
      name: 'allows: el.style.setProperty(name, value, priority);',
      code: 'el.style.setProperty(name, value, priority);',
    },
    {
      name: "allows: el.style.setProperty('color', 'url(\"!important\")');",
      code: "el.style.setProperty('color', 'url(\"!important\")');",
    },
    {
      name: "allows: el.style.setProperty('color', 'f(!important)');",
      code: "el.style.setProperty('color', 'f(!important)');",
    },
    {
      name: "allows: el.style.setProperty('color', 'red /* !important */');",
      code: "el.style.setProperty('color', 'red /* !important */');",
    },
    {
      name: "allows: el.style.setProperty('color', '', 'high');",
      code: "el.style.setProperty('color', '', 'high');",
    },
    {
      name: "allows: el.style.setProperty('color', null, 'high');",
      code: "el.style.setProperty('color', null, 'high');",
    },
    {
      name: "allows: el.style.setProperty('color', v, 'high');",
      code: "el.style.setProperty('color', v, 'high');",
    },
    {
      name: "allows: el.style.setProperty('color', 'red', '');",
      code: "el.style.setProperty('color', 'red', '');",
    },
    {
      name: "allows: el.style.setProperty('color', 'red', undefined);",
      code: "el.style.setProperty('color', 'red', undefined);",
    },
    {
      name: "allows: store.setProperty('backgroundColor', 'red');",
      code: "store.setProperty('backgroundColor', 'red');",
    },
    {
      name: "allows: el.style.setProperty('backgroundColor');",
      code: "el.style.setProperty('backgroundColor');",
    },
    {
      name: "allows: el.style.setProperty(...a, 'x');",
      code: "el.style.setProperty(...a, 'x');",
    },
    {
      name: "allows: setProperty('aB', 'x');",
      code: "setProperty('aB', 'x');",
    },
    {
      name: "allows: el.style.getProperty('aB', 'x');",
      code: "el.style.getProperty('aB', 'x');",
    },
  ],
  invalid: [
    {
      name: "reports: el.style.setProperty('cssFloat', 'left');",
      code: "el.style.setProperty('cssFloat', 'left');",
      errors: [{ messageId: 'property' }],
    },
    {
      name: "reports: const p = 'fontSize'; el.style.setProperty(p, '1px');",
      code: "const p = 'fontSize'; el.style.setProperty(p, '1px');",
      errors: [{ messageId: 'property' }],
    },
    {
      name: "reports: el['style'].setProperty('color', 'red !\\\\69mportant');",
      code: "el['style'].setProperty('color', 'red !\\\\69mportant');",
      errors: [{ messageId: 'important' }],
    },
    {
      name: "reports: el.style.setProperty('backgroundColor', 'red');",
      code: "el.style.setProperty('backgroundColor', 'red');",
      errors: [{ messageId: 'property' }],
    },
    {
      name: "reports: style.setProperty('cssFloat', 'left');",
      code: "style.setProperty('cssFloat', 'left');",
      errors: [{ messageId: 'property' }],
    },
    {
      name: "reports: el?.['style'].setProperty('webkitTransform', 'none');",
      code: "el?.['style'].setProperty('webkitTransform', 'none');",
      errors: [{ messageId: 'property' }],
    },
    {
      name: "reports: el.style.setProperty('color', 'red !important');",
      code: "el.style.setProperty('color', 'red !important');",
      errors: [{ messageId: 'important' }],
    },
    {
      name: "reports: el.style.setProperty('color', 'red ! IMPORTANT');",
      code: "el.style.setProperty('color', 'red ! IMPORTANT');",
      errors: [{ messageId: 'important' }],
    },
    {
      name: "reports: el.style.setProperty('color', 'red', '!important');",
      code: "el.style.setProperty('color', 'red', '!important');",
      errors: [{ messageId: 'priority' }],
    },
    {
      name: "reports: el.style.setProperty('color', 'red', true);",
      code: "el.style.setProperty('color', 'red', true);",
      errors: [{ messageId: 'priority' }],
    },
  ],
});

const typedTester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: {
      projectService: { allowDefaultProject: ['*.ts'] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
});

typedTester.run(
  'no-invalid-style-set-property (typed)',
  noInvalidStyleSetProperty,
  {
    valid: [
      {
        name: "allows: declare const style: Map<string, string>; style.setProperty('aB', 'x');",
        code: "declare const style: Map<string, string>; style.setProperty('aB', 'x');",
        filename: 'file.ts',
      },
    ],
    invalid: [
      {
        name: "reports: declare const s: CSSStyleDeclaration; s.setProperty('backgroundColor', 'x');",
        code: "declare const s: CSSStyleDeclaration; s.setProperty('backgroundColor', 'x');",
        filename: 'file.ts',
        errors: [{ messageId: 'property' }],
      },
    ],
  },
);

ruleTester.run(
  'no-invalid-style-set-property (edges)',
  noInvalidStyleSetProperty,
  {
    valid: [
      {
        name: 'does not add a boolean and null',
        code: "el.style.setProperty('color', 'red', true + null);",
      },
      {
        name: 'does not fold a sum with an unknown right side',
        code: "el.style.setProperty('color', 'red', 'a' + x);",
      },
      {
        name: 'does not fold a sum with an unknown left side',
        code: "el.style.setProperty('color', 'red', x + 'a');",
      },
      {
        name: 'does not fold unary plus on a bigint',
        code: "el.style.setProperty('color', 'red', +1n);",
      },
      {
        name: 'does not fold bitwise not',
        code: "el.style.setProperty('color', 'red', ~1);",
      },
      {
        name: 'does not fold unary minus on an unknown',
        code: "el.style.setProperty('color', 'red', -x);",
      },
      {
        name: 'ignores a regex priority',
        code: "el.style.setProperty('color', 'red', /a/);",
      },
      {
        name: 'leaves an unknown condition',
        code: "el.style.setProperty('color', 'red', x ? 'high' : 'low');",
      },
      {
        name: 'leaves an unknown logical left side',
        code: "el.style.setProperty('color', 'red', x || 'high');",
      },
      {
        name: 'leaves another call',
        code: "el.style.setProperty('color', 'red', foo('high'));",
      },
      {
        name: 'leaves Object.freeze without arguments',
        code: "el.style.setProperty('color', 'red', Object.freeze());",
      },
      {
        name: 'leaves a freeze that is not on Object',
        code: "el.style.setProperty('color', 'red', other.freeze('high'));",
      },
      {
        name: 'gives up past the folding budget',
        code: "el.style.setProperty('color', 'red', 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h' + 'h');",
      },
      {
        name: 'leaves a computed non-string method name',
        code: "el.style[0]('backgroundColor', 'x');",
      },
      {
        name: 'leaves a private method named setProperty',
        code: "class A { #setProperty; m() { el.style.#setProperty('backgroundColor', 'x'); } }",
      },
      {
        name: 'allows a camelCase name that is no CSS property',
        code: "el.style.setProperty('fooBar', 'x');",
      },
      {
        name: 'reads a non-hex CSS escape inside !important',
        code: "el.style.setProperty('color', 'red !im\\\\portant_');",
      },
      {
        name: 'skips an escaped exclamation mark',
        code: "el.style.setProperty('color', 'a\\\\!important');",
      },
      {
        name: 'trusts an assertion to another type over the name',
        code: "(el.style as Map<string, string>).setProperty('backgroundColor', 'y');",
      },
      {
        name: 'leaves a call receiver',
        code: "getStyle().setProperty('backgroundColor', 'y');",
      },
      {
        name: 'trusts another annotation over the name',
        code: "declare const style: Theme; style.setProperty('backgroundColor', 'y');",
      },
      {
        name: 'leaves a style bound to undefined',
        code: "const style = undefined; style.setProperty('backgroundColor', 'y');",
      },
    ],
    invalid: [
      {
        name: 'adds two numbers into a priority',
        code: "el.style.setProperty('color', 'red', 1 + 2);",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'joins a string and a number',
        code: "el.style.setProperty('color', 'red', 'high' + 1);",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'joins a number and a string',
        code: "el.style.setProperty('color', 'red', 1 + 'high');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'folds a negation',
        code: "el.style.setProperty('color', 'red', !0);",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'folds a negated bigint',
        code: "el.style.setProperty('color', 'red', -1n);",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'folds unary plus',
        code: "el.style.setProperty('color', 'red', +'1');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'folds unary minus on a string',
        code: "el.style.setProperty('color', 'red', -'1');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'takes the alternate of a false condition',
        code: "el.style.setProperty('color', 'red', 0 ? 'important' : 'high');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'takes the consequent of a true condition',
        code: "el.style.setProperty('color', 'red', 1 ? 'high' : 'important');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'takes the right side of a falsy ||',
        code: "el.style.setProperty('color', 'red', '' || 'high');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'takes the right side of a nullish ??',
        code: "el.style.setProperty('color', 'red', null ?? 'high');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'takes the right side of a truthy &&',
        code: "el.style.setProperty('color', 'red', 1 && 'high');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'keeps the left side of a truthy ||',
        code: "el.style.setProperty('color', 'red', 'high' || 'important');",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'sees through Object.freeze',
        code: "el.style.setProperty('color', 'red', Object.freeze('high'));",
        errors: [{ messageId: 'priority' }],
      },
      {
        name: 'reports a capitalised vendor property',
        code: "el.style.setProperty('WebkitTransform', 'x');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reports a prefixed property of another vendor',
        code: "el.style.setProperty('mozAppearance', 'x');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reports !important spelled with a non-hex escape',
        code: "el.style.setProperty('color', 'red !im\\\\portant');",
        errors: [{ messageId: 'important' }],
      },
      {
        name: 'trusts an assertion to a style type',
        code: "(x as CSSStyleDeclaration).setProperty('backgroundColor', 'y');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reads a parenthesised optional chain',
        code: "(a?.style).setProperty('backgroundColor', 'y');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reads a non-null optional chain',
        code: "(a?.style)!.setProperty('backgroundColor', 'y');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'trusts a style annotation',
        code: "declare const s: CSSStyleDeclaration; s.setProperty('backgroundColor', 'y');",
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reports a style bound to an unknown value',
        code: "const style = other; style.setProperty('backgroundColor', 'y');",
        errors: [{ messageId: 'property' }],
      },
    ],
  },
);

typedTester.run(
  'no-invalid-style-set-property (typed edges)',
  noInvalidStyleSetProperty,
  {
    valid: [
      {
        name: 'allows: a receiver annotated as an array is not a style declaration',
        code: "export const g = (s: string[]) => s.setProperty('backgroundColor', 'red');",
        filename: 'file.ts',
      },
      {
        name: 'leaves a union with a type that is no style declaration',
        code: "declare const s: CSSStyleDeclaration | Map<string, string>; s.setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
      },
      {
        name: "leaves a class of the program's own",
        code: "export {}; class CSSStyleDeclaration { setProperty(a: string, b: string) {} } declare const s: CSSStyleDeclaration; s.setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
      },
      {
        name: 'believes a cast to a type that is not a style',
        code: "(el.style as () => void).setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
      },
    ],
    invalid: [
      {
        name: 'falls back to the name for an any receiver',
        code: "let style = JSON.parse('x'); style.setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'reads every member of a union type',
        code: "declare const s: CSSStyleDeclaration | undefined; s!.setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'is not silenced by a cast to any',
        code: "(el.style as any).setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
        errors: [{ messageId: 'property' }],
      },
      {
        name: 'is not silenced by an unknown annotation',
        code: "declare const style: unknown; style.setProperty('backgroundColor', 'y');",
        filename: 'file.ts',
        errors: [{ messageId: 'property' }],
      },
    ],
  },
);
