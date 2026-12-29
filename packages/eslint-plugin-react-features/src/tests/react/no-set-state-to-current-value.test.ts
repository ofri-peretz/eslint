/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noSetStateToCurrentValue } from '../../rules/react/no-set-state-to-current-value';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: {
    parser,
    ecmaVersion: 2022,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const H =
  "import React, { useState } from 'react';\nconst [a, setA] = useState(0);\nconst [b, setB] = useState(0);\n";

ruleTester.run('no-set-state-to-current-value', noSetStateToCurrentValue, {
  valid: [
    { name: 'accepts another state variable', code: H + 'setA(b);' },
    { name: 'accepts a derived value', code: H + 'setA(a + 1);' },
    { name: 'accepts an updater function', code: H + 'setA((a) => a);' },
    {
      name: 'accepts a shadowing parameter',
      code: H + 'function f(a) { setA(a); }',
    },
    {
      name: 'accepts a non-null assertion, a different expression',
      code: H + 'setA(a!);',
    },
    { name: 'ignores two arguments', code: H + 'setA(a, 1);' },
    { name: 'ignores a member call', code: H + 'api.setA(a);' },
    { name: 'ignores an undeclared setter', code: H + 'setC(a);' },
    { name: 'ignores an undeclared value', code: H + 'setA(zzz);' },
    {
      name: 'ignores a setter that is a parameter',
      code: H + 'function f(set, v) { set(v); }',
    },
    {
      name: 'ignores an object pair',
      code: H + 'const { x, setX } = useState(0); setX(x);',
    },
    {
      name: 'ignores a pattern of three',
      code: H + 'const [x, setX, z] = useState(0); setX(x);',
    },
    {
      name: 'ignores a pattern with a hole',
      code: H + 'const [, setX] = useState(0); setX(a);',
    },
    {
      name: 'ignores a pattern without an initializer call',
      code: H + 'const [x, setX] = pair; setX(x);',
    },
    { name: 'ignores calling the state element', code: H + 'a(a);' },
    {
      name: 'ignores a custom hook',
      code: H + 'const [x, setX] = useThing(); setX(x);',
    },
    {
      name: 'ignores a call written before the declaration',
      code: H + 'function f() { setX(x); const [x, setX] = useState(0); }',
    },
    {
      name: 'ignores a useState that is not from React',
      code: "import { useState } from './s'; const [x, setX] = useState(0); setX(x);",
    },
  ],
  invalid: [
    {
      name: 'reports a state passed to its own setter',
      code: `${H}setA(a);`,
      errors: [{ messageId: 'sameValue' as const }],
    },
    {
      name: 'reports it inside a handler',
      code: `${H}const f = () => setB(b);`,
      errors: [{ messageId: 'sameValue' as const }],
    },
    {
      name: 'reports React.useState',
      code: "const React = require('react'); const [x, setX] = React.useState(0); setX(x);",
      errors: [{ messageId: 'sameValue' as const }],
    },
    {
      name: 'reports when a later component reuses the setter name',
      code: "import { useState } from 'react';\nfunction A() { const [x, set] = useState(0); set(x); }\nfunction B() { const [y, set] = useState(0); }",
      errors: [{ messageId: 'sameValue' as const }],
    },
  ],
});
