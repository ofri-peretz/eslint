/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { afterAll, describe, it } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSameLineIf } from '../../rules/maintainability/no-same-line-if';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

ruleTester.run('no-same-line-if', noSameLineIf, {
  valid: [
    {
      name: 'a braceless first branch that returns',
      code: 'function f(a, b) {\n  if (a)\n    return 1; if (b) {\n    return 2;\n  }\n  return 3;\n}',
    },
    {
      name: 'the first if always returns, so the second is an else if in all but spelling',
      code: 'function f(a, b) {\n  if (a) {\n    return 1;\n  } if (b) {\n    return 2;\n  }\n  return 3;\n}',
    },
    {
      name: 'an if on its own line',
      code: 'if (a) {\n  go();\n}\nif (b) {\n  stop();\n}',
    },
    {
      name: 'an else if is one statement',
      code: 'if (a) {\n  go();\n} else if (b) {\n  stop();\n}',
    },
    {
      name: 'two one-line ifs on one line',
      code: 'if (a) go(); if (b) stop();',
    },
    {
      name: 'an if after a non-if statement',
      code: 'go(); if (a) stop();',
    },
    {
      name: 'a multi-line statement that is not an if',
      code: 'for (const x of xs) {\n  go(x);\n} if (a) stop();',
    },
  ],
  invalid: [
    {
      name: 'an empty first branch exits nothing',
      code: 'if (a) {\n} if (b) {\n  stop();\n}',
      errors: [{ messageId: 'sameLineIf', line: 2 }],
    },
    {
      name: 'an if opened on the closing brace of the previous if',
      code: 'if (a) {\n  go();\n} if (b) {\n  stop();\n}',
      errors: [{ messageId: 'sameLineIf', line: 3 }],
    },
    {
      name: 'after an else if chain',
      code: 'if (a) {\n} else if (b) {\n} if (c) {\n}',
      errors: [{ messageId: 'sameLineIf', line: 3 }],
    },
    {
      name: 'inside a function body',
      code: 'function f() {\n  if (a) {\n    go();\n  } if (b) {\n    stop();\n  }\n}',
      errors: [{ messageId: 'sameLineIf', line: 4 }],
    },
    {
      name: 'inside a switch case',
      code: 'switch (k) {\n  case 1:\n    if (a) {\n    } if (b) {\n    }\n}',
      errors: [{ messageId: 'sameLineIf', line: 4 }],
    },
    {
      name: 'inside a class static block',
      code: 'class A {\n  static {\n    if (a) {\n    } if (b) {\n    }\n  }\n}',
      errors: [{ messageId: 'sameLineIf', line: 4 }],
    },
    {
      name: 'inside a namespace',
      code: 'namespace N {\n  if (a) {\n  } if (b) {\n  }\n}',
      errors: [{ messageId: 'sameLineIf', line: 3 }],
    },
  ],
});
