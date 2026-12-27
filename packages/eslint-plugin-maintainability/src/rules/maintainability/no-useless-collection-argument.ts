/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-collection-argument
 * `new Set([])`, `new Map(null)`, `new Set(undefined)`, `new Set('')` and
 * `new Map(x ?? [])` pass an empty iterable (or a fallback that only matters
 * for `null`/`undefined`, which the constructors already accept). Only the
 * global `Set`, `Map`, `WeakSet` and `WeakMap` are checked. Report-only.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  staticString,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessArgument';
type RuleOptions = [];

const COLLECTIONS = new Set<string>(['Set', 'Map', 'WeakSet', 'WeakMap']);

export const noUselessCollectionArgument = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-collection-argument',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-collection-argument.md',
      description:
        'Disallow empty values and nullish fallbacks as the argument of Set, Map, WeakSet and WeakMap',
    },
    messages: {
      uselessArgument: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless collection argument',
        description:
          'This empty value (or nullish fallback) does not change the collection that is created',
        severity: 'LOW',
        fix: 'Call the constructor without the argument, or pass the value without its `?? []` fallback',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-collection-argument.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `[]`, `''`, `null` and the global `undefined`. */
    function isEmptyValue(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      if (node.type === AST_NODE_TYPES.ArrayExpression)
        return node.elements.length === 0;
      if (staticString(node) === '') return true;
      if (node.type === AST_NODE_TYPES.Literal) return node.raw === 'null';
      return (
        node.type === AST_NODE_TYPES.Identifier &&
        node.name === 'undefined' &&
        isGlobalReference(node, context.sourceCode)
      );
    }

    return {
      NewExpression(node: TSESTree.NewExpression) {
        const { callee } = node;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          !COLLECTIONS.has(callee.name) ||
          node.arguments.length !== 1 ||
          !isGlobalReference(callee, context.sourceCode)
        )
          return;
        const [argument] = node.arguments;
        if (argument.type === AST_NODE_TYPES.SpreadElement) return;

        const value = unwrapTypeSyntax(argument);
        const subject =
          value.type === AST_NODE_TYPES.LogicalExpression &&
          value.operator === '??'
            ? value.right
            : value;
        // `new WeakSet(x ?? [])`: TypeScript's WeakSet only takes an array, so
        // the fallback can be what makes the call type-check.
        if (subject !== value && callee.name === 'WeakSet') return;
        if (isEmptyValue(subject))
          context.report({ node: subject, messageId: 'uselessArgument' });
      },
    };
  },
});
