/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noStateSetDuringRender } from '../../rules/react/no-state-set-during-render';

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

const H = "import React, { useState } from 'react';\n";
const C = (body: string) =>
  `function C() { const [a, setA] = useState(0); ${body} }`;

ruleTester.run('no-state-set-during-render', noStateSetDuringRender, {
  valid: [
    {
      name: 'accepts a setter in an event handler',
      code: H + C('return <b onClick={() => setA(1)} />;'),
    },
    {
      name: 'accepts a setter in an effect',
      code: H + C('useEffect(() => { setA(1); });'),
    },
    {
      name: 'accepts a setter under an if',
      code: H + C('if (a !== 1) { setA(1); }'),
    },
    {
      name: 'ignores a setter called with no argument',
      code: H + C('setA();'),
    },
    { name: 'ignores a member call', code: H + C('api.setA(1);') },
    {
      name: 'ignores a call at module level',
      code: H + 'const [a, setA] = useState(0); setA(1);',
    },
    {
      name: 'ignores a lowercase function',
      code: H + 'function helper() { const [a, setA] = useState(0); setA(1); }',
    },
    {
      name: 'ignores an anonymous default export',
      code:
        H + 'export default () => { const [a, setA] = useState(0); setA(1); };',
    },
    {
      name: 'ignores an anonymous default function declaration',
      code:
        H +
        'export default function () { const [a, setA] = useState(0); setA(1); }',
    },
    {
      name: 'ignores a function assigned to a pattern',
      code: H + '[X] = () => { const [a, setA] = useState(0); setA(1); };',
    },
    {
      name: 'ignores useState without an initial value, as the original does',
      code: H + 'function C() { const [a, setA] = useState(); setA(1); }',
    },
    {
      name: 'ignores a useState that is not from React',
      code:
        H +
        "import { useState as u } from './s';\nfunction C() { const [a, setA] = u(0); setA(1); }",
    },
    {
      name: 'ignores a setter declared outside the component',
      code: H + 'const [a, setA] = useState(0); function C() { setA(1); }',
    },
    {
      name: 'ignores a call written before the declaration',
      code: H + 'function C() { setA(1); const [a, setA] = useState(0); }',
    },
    {
      name: 'ignores a setter from a custom hook',
      code: H + 'function C() { const [a, setA] = useThing(0); setA(1); }',
    },
    {
      name: 'ignores a setter received as a parameter',
      code: H + 'function C(setA) { setA(1); }',
    },
  ],
  invalid: [
    {
      name: 'reports a setter in the component body',
      code: H + C('setA(1);'),
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports a setter in a loop',
      code: H + C('for (;;) { setA(1); }'),
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports a setter behind &&, which is not an if',
      code: H + C('a && setA(1);'),
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports an aliased useState',
      code:
        H +
        "import { useState as useS } from 'react';\nfunction C() { const [a, setA] = useS(0); setA(1); }",
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports React.useState in an arrow component',
      code:
        H +
        'const C = () => { const [a, setA] = React.useState(0); setA(1); };',
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports a component assigned to a variable later',
      code:
        H +
        'let C; C = function () { const [a, setA] = useState(0); setA(1); };',
      errors: [{ messageId: 'setDuringRender' as const }],
    },
    {
      name: 'reports a component assigned to a member',
      code:
        H + 'ns.Widget = () => { const [a, setA] = useState(0); setA(1); };',
      errors: [{ messageId: 'setDuringRender' as const }],
    },
  ],
});
