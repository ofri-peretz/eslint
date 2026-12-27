/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-useless-iterator-to-array
 * `new Set(it.toArray())`, `[...it.toArray()]`, `for (const x of it.toArray())`
 * and `yield* it.toArray()` copy an iterator into an array only to iterate the
 * array again.
 *
 * `toArray()` is a common method name, so the receiver must be provably an
 * iterator: `[…].values()`, `new Set/Map(…).keys()`, `Iterator.from(…)`, or one
 * of the iterator helpers (`map`, `filter`, `take`, `drop`, `flatMap`) chained
 * on such a receiver. Anything else (a variable, a call, a member) is not
 * reported. Report-only: iterating the iterator directly runs lazily, so the
 * edit is for the author to make.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'uselessToArray';
type RuleOptions = [];

/** Methods that return an iterator on an array, Map or Set. */
const ITERATOR_SOURCES = new Set<string>(['values', 'keys', 'entries']);

/** Iterator helpers that return another iterator. */
const ITERATOR_HELPERS = new Set<string>([
  'map',
  'filter',
  'take',
  'drop',
  'flatMap',
]);

/** Receivers that have `values()`, `keys()` and `entries()`. */
const ITERABLE_COLLECTIONS = new Set<string>(['Set', 'Map']);

/** Constructors that take an iterable. */
const CONSUMERS = new Set<string>(['Set', 'Map', 'WeakSet', 'WeakMap']);

const SPREAD_PARENTS = new Set<string>([
  AST_NODE_TYPES.ArrayExpression,
  AST_NODE_TYPES.CallExpression,
  AST_NODE_TYPES.NewExpression,
]);

/** `object.name(…)` with a statically known method name (else `''`). */
function methodCall(node: TSESTree.Node):
  | {
      call: TSESTree.CallExpression;
      callee: TSESTree.MemberExpression;
      name: string;
    }
  | undefined {
  if (
    node.type !== AST_NODE_TYPES.CallExpression ||
    node.callee.type !== AST_NODE_TYPES.MemberExpression
  )
    return undefined;
  return {
    call: node,
    callee: node.callee,
    name: propertyName(node.callee) ?? '',
  };
}

export const noUselessIteratorToArray = createRule<RuleOptions, MessageIds>({
  name: 'no-useless-iterator-to-array',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-iterator-to-array.md',
      description:
        'Disallow .toArray() on an iterator where an iterable is accepted',
    },
    messages: {
      uselessToArray: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Useless iterator toArray',
        description:
          'This consumer already accepts an iterable, so copying the iterator into an array first is unnecessary',
        severity: 'LOW',
        fix: 'Pass the iterator directly and drop .toArray()',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-useless-iterator-to-array.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `[…]`, `new Set(…)` and `new Map(…)` have values/keys/entries. */
    function isCollection(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      if (node.type === AST_NODE_TYPES.ArrayExpression) return true;
      return (
        node.type === AST_NODE_TYPES.NewExpression &&
        node.callee.type === AST_NODE_TYPES.Identifier &&
        ITERABLE_COLLECTIONS.has(node.callee.name) &&
        isGlobalReference(node.callee, context.sourceCode)
      );
    }

    function isIterator(raw: TSESTree.Node): boolean {
      const node = unwrapTypeSyntax(raw);
      const method = methodCall(node);
      if (!method) return false;
      if (ITERATOR_HELPERS.has(method.name))
        return isIterator(method.callee.object);
      if (ITERATOR_SOURCES.has(method.name))
        return isCollection(method.callee.object);
      return (
        method.name === 'from' &&
        method.callee.object.type === AST_NODE_TYPES.Identifier &&
        method.callee.object.name === 'Iterator' &&
        isGlobalReference(method.callee.object, context.sourceCode)
      );
    }

    /** Report `iterator.toArray()` when it feeds an iterable consumer. */
    function check(raw: TSESTree.Node): void {
      const node = unwrapTypeSyntax(raw);
      const method = methodCall(node);
      if (
        method?.name !== 'toArray' ||
        method.call.arguments.length !== 0 ||
        !isIterator(method.callee.object)
      )
        return;
      context.report({
        node: method.callee.property,
        messageId: 'uselessToArray',
      });
    }

    return {
      NewExpression(node: TSESTree.NewExpression) {
        const { callee } = node;
        if (
          callee.type !== AST_NODE_TYPES.Identifier ||
          !CONSUMERS.has(callee.name) ||
          node.arguments.length !== 1 ||
          !isGlobalReference(callee, context.sourceCode)
        )
          return;
        check(node.arguments[0]);
      },
      SpreadElement(node: TSESTree.SpreadElement) {
        if (SPREAD_PARENTS.has(node.parent.type)) check(node.argument);
      },
      ForOfStatement(node: TSESTree.ForOfStatement) {
        check(node.right);
      },
      YieldExpression(node: TSESTree.YieldExpression) {
        if (node.delegate) check(node.argument as TSESTree.Expression);
      },
    };
  },
});
