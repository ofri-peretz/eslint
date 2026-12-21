/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'enforceNew' | 'disallowNew' | 'dateString';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/new-for-builtins.md';

const ENFORCE_NEW = new Set([
  'Object',
  'Array',
  'ArrayBuffer',
  'SharedArrayBuffer',
  'DataView',
  'Error',
  'AggregateError',
  'EvalError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'TypeError',
  'URIError',
  'Map',
  'WeakMap',
  'Set',
  'WeakSet',
  'WeakRef',
  'Promise',
  'RegExp',
  'Int8Array',
  'Uint8Array',
  'Uint8ClampedArray',
  'Int16Array',
  'Uint16Array',
  'Int32Array',
  'Uint32Array',
  'Float32Array',
  'Float64Array',
  'BigInt64Array',
  'BigUint64Array',
]);
const DISALLOW_NEW = new Set([
  'String',
  'Number',
  'Boolean',
  'Symbol',
  'BigInt',
]);

export const newForBuiltins = createRule<RuleOptions, MessageIds>({
  name: 'new-for-builtins',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Require `new` for object-like built-ins and forbid it for primitive wrappers',
    },
    messages: {
      enforceNew: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'built-in constructor called without new',
        description:
          '`{{name}}(…)` is a constructor and reads wrongly, or behaves differently, without `new`',
        severity: 'LOW',
        fix: 'Write `new {{name}}(…)`',
        documentationLink: DOCS,
      }),
      disallowNew: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'primitive wrapper created with new',
        description:
          '`new {{name}}(…)` makes a wrapper object, not a primitive; wrapper objects are truthy and compare by identity',
        severity: 'MEDIUM',
        fix: 'Call `{{name}}(…)` without `new`',
        documentationLink: DOCS,
      }),
      dateString: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Date() returns a string',
        description:
          '`Date()` ignores its arguments and returns the current time as a string, which is rarely what the call means',
        severity: 'LOW',
        fix: 'Write `String(new Date())` to say so',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (callee.type !== AST_NODE_TYPES.Identifier || node.optional) return;
        const name = callee.name;
        if (name === 'Date') {
          context.report({
            node,
            messageId: 'dateString',
            fix:
              node.arguments.length === 0
                ? (fixer) => fixer.replaceText(node, 'String(new Date())')
                : null,
          });
          return;
        }
        if (!ENFORCE_NEW.has(name)) return;
        context.report({
          node,
          messageId: 'enforceNew',
          data: { name },
          fix: (fixer) => fixer.insertTextBefore(node, 'new '),
        });
      },
      NewExpression(node: TSESTree.NewExpression) {
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          !DISALLOW_NEW.has(callee.name)
        )
          return;
        context.report({
          node,
          messageId: 'disallowNew',
          data: { name: callee.name },
          fix: (fixer) => fixer.removeRange([node.range[0], callee.range[0]]),
        });
      },
    };
  },
});
