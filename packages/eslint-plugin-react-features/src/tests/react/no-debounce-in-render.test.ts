/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noDebounceInRender } from '../../rules/react/no-debounce-in-render';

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
  "import _ from 'lodash';\nimport React, { useRef, useMemo, useCallback, memo, forwardRef } from 'react';\n";
const lazy = (test: string) =>
  `function C() { const r = useRef(null); if (${test}) { r.current = _.debounce(f); } }`;

ruleTester.run('no-debounce-in-render', noDebounceInRender, {
  valid: [
    {
      name: 'accepts a module-level debounce',
      code: H + 'const d = _.debounce(f, 100);',
    },
    {
      name: 'accepts a debounce inside an event handler',
      code: H + 'function C() { const h = () => _.debounce(f); }',
    },
    {
      name: 'accepts a debounce in a plain helper',
      code: H + 'function make() { return _.debounce(f); }',
    },
    {
      name: 'accepts a debounce in an anonymous default export',
      code: H + 'export default () => _.debounce(f);',
    },
    {
      name: 'accepts a debounce in an object method',
      code: H + 'const o = { Make() { return _.debounce(f); } };',
    },
    {
      name: 'accepts a debounce passed to an unknown wrapper',
      code: H + 'const x = wrap(() => _.debounce(f));',
    },
    {
      name: 'accepts a debounce assigned to an unnamed pattern',
      code: H + 'const [X] = [() => _.debounce(f)];',
    },
    {
      name: 'accepts useMemo around the debounce',
      code: H + 'function C() { const d = useMemo(_.debounce(f), []); }',
    },
    {
      name: 'accepts useCallback around the debounce',
      code:
        H + 'function C() { const d = React.useCallback(_.debounce(f), []); }',
    },
    {
      name: 'accepts a useMemo factory',
      code: H + 'function C() { const d = useMemo(() => _.debounce(f), []); }',
    },
    {
      name: 'accepts a direct useRef initializer',
      code: H + 'function C() { const r = useRef(_.debounce(f)); }',
    },
    {
      name: 'accepts a typed useRef initializer',
      code: H + 'function C() { const r = useRef(_.debounce(f) as Fn); }',
    },
    {
      name: 'accepts lazy ref initialization with !',
      code: H + lazy('!r.current'),
    },
    {
      name: 'accepts lazy ref initialization with === null',
      code: H + lazy('r.current === null'),
    },
    {
      name: 'accepts lazy ref initialization with null ==',
      code: H + lazy('null == r.current'),
    },
    {
      name: 'accepts lazy ref initialization without braces',
      code:
        H +
        'function C() { const r = useRef(null); if (!r.current) r.current = _.debounce(f); }',
    },
    {
      name: 'accepts lazy ref initialization with ??=',
      code:
        H +
        'function C() { const r = useRef(null); r.current ??= _.debounce(f); }',
    },
    {
      name: 'ignores debounce from another library',
      code:
        H +
        "import { debounce } from 'ts-debounce';\nfunction C() { debounce(f); }",
    },
    {
      name: 'ignores a local debounce',
      code:
        H + 'function debounce(x) { return x; } function C() { debounce(f); }',
    },
    {
      name: 'ignores a debounce in a named non-component function expression',
      code: H + 'run(function helper() { _.debounce(f); });',
    },
    {
      name: 'ignores other lodash methods',
      code: H + 'function C() { _.once(f); }',
    },
    {
      name: 'ignores a static render',
      code:
        H +
        'class A extends React.Component { static render() { _.debounce(f); } }',
    },
    {
      name: 'ignores another class method',
      code:
        H + 'class A extends React.Component { onClick() { _.debounce(f); } }',
    },
    {
      name: 'ignores render in a class that is not a React component',
      code: H + 'class A extends Base { render() { _.debounce(f); } }',
    },
  ],
  invalid: [
    {
      name: 'reports a debounce in a component body',
      code: H + 'function C() { const d = _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a throttle in a custom hook',
      code: H + 'const useX = () => _.throttle(f);',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'throttle' },
        },
      ],
    },
    {
      name: 'reports a memo component',
      code: H + 'const C = memo(() => { _.debounce(f); });',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a forwardRef component written as a function expression',
      code:
        H + 'const C = React.forwardRef(function (p, ref) { _.debounce(f); });',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports memo around forwardRef',
      code: H + 'const C = memo(forwardRef((p, ref) => { _.debounce(f); }));',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a component written as an assigned function expression',
      code: H + 'const C = function () { _.debounce(f); };',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a named function expression by its own name when not assigned',
      code: H + 'export default wrap(function Widget() { _.debounce(f); });',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a named import',
      code:
        H +
        "import { debounce as d } from 'lodash-es';\nfunction C() { d(f); }",
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a per-method module',
      code:
        H +
        "import throttle from 'lodash/throttle';\nfunction C() { throttle(f); }",
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'throttle' },
        },
      ],
    },
    {
      name: 'reports useRef from elsewhere as not a ref initializer',
      code:
        H +
        "import { useRef as u } from './refs';\nfunction C() { u(_.debounce(f)); }",
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a debounce that is only part of the useRef argument',
      code: H + 'function C() { useRef(_.debounce(f).bind(null)); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a ref assignment with no guard',
      code:
        H +
        'function C() { const r = useRef(null); r.current = _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a guard on another ref',
      code:
        H +
        'function C() { const r = useRef(null), s = useRef(null); if (!s.current) r.current = _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports an inverted guard',
      code: H + lazy('r.current !== null'),
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a truthy guard',
      code: H + lazy('r.current'),
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a negated guard that is not !',
      code: H + lazy('-r.current'),
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports an assignment in the else branch',
      code:
        H +
        'function C() { const r = useRef(null); if (!r.current) {} else r.current = _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports an assignment used as a value',
      code:
        H +
        'function C() { const r = useRef(null); if (!r.current) g(r.current = _.debounce(f)); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a compound assignment to a ref',
      code:
        H +
        'function C() { const r = useRef(null); r.current ||= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a write to a plain variable',
      code: H + 'function C() { let d; d = _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a current property of an object that is not a ref',
      code: H + 'function C() { const r = {}; r.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a ref that was not made by useRef',
      code:
        H +
        'function C() { const r = useThing(); r.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a ref declared without a value',
      code: H + 'function C() { let r; r.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a ref received as a parameter',
      code: H + 'function C(r) { r.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a write to current on an undeclared object',
      code: H + 'function C() { w.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a write to another property of a ref',
      code:
        H +
        'function C() { const r = useRef(null); r.other ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a write to current on this',
      code: H + 'function C() { this.current ??= _.debounce(f); }',
      errors: [
        {
          messageId: 'recreatedInComponent' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a debounce in a class render method',
      code:
        H + 'class A extends React.Component { render() { _.debounce(f); } }',
      errors: [
        {
          messageId: 'recreatedInClassRender' as const,
          data: { method: 'debounce' },
        },
      ],
    },
    {
      name: 'reports a debounce in a render arrow property',
      code:
        H +
        'class A extends React.PureComponent { render = () => { _.debounce(f); }; }',
      errors: [
        {
          messageId: 'recreatedInClassRender' as const,
          data: { method: 'debounce' },
        },
      ],
    },
  ],
});
