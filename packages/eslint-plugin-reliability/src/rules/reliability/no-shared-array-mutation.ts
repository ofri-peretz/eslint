/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-shared-array-mutation
 * `return items.sort()` looks like it returns a sorted copy; it sorts the
 * caller's array in place and hands the same array back, so every other holder
 * of that array sees the order change. `reverse()` does the same. Reported: the
 * RESULT of `.sort()` / `.reverse()` on an array the file or the checker proves,
 * when that array is not one this function built itself. A bare statement
 * `items.sort();` states its in-place intent and is left alone, as is any array
 * created in the same function (a literal, `[...x]`, `x.slice()`, `x.map(...)`,
 * `Array.from(...)`, `Object.keys(...)`).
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
  variableOf,
} from '@interlace/eslint-devkit';
import { isProvenArray } from '../../lib/array-type';

type MessageIds = 'sharedMutation';
type RuleOptions = [];

const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-shared-array-mutation.md';

// @vocabulary the ECMAScript Array methods that return a new array
const FRESH_METHODS = new Set([
  'concat',
  'filter',
  'flat',
  'flatMap',
  'map',
  'slice',
  'split',
  'toReversed',
  'toSorted',
  'toSpliced',
  'with',
]);
// @vocabulary the ECMAScript statics that return a new array
const FRESH_STATICS: Record<string, ReadonlySet<string>> = {
  Array: new Set(['from', 'of']),
  Object: new Set(['entries', 'keys', 'values']),
};

const REPLACEMENT = new Map([
  ['sort', 'toSorted'],
  ['reverse', 'toReversed'],
]);

/** Wrappers that do not change what a value is: `(x)`, `x as T`, `x!`, `x?.()`. */
const TRANSPARENT = new Set<string>([
  AST_NODE_TYPES.ChainExpression,
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

export const noSharedArrayMutation = createRule<RuleOptions, MessageIds>({
  name: 'no-shared-array-mutation',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOC,
      description:
        'Disallow using the result of an in-place `sort()` or `reverse()` on an array this function did not create',
    },
    messages: {
      sharedMutation: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'In-place {{method}} on a shared array',
        description:
          '`{{method}}()` reorders this array in place and returns the same array, so its other holders see the change',
        severity: 'HIGH',
        fix: 'Use `{{replacement}}()`, or copy first: `[...x].{{method}}()`',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** An array this expression builds on the spot. */
    function isFresh(node: TSESTree.Node, depth = 0): boolean {
      const n = unwrapTypeSyntax(node);
      if (n.type === AST_NODE_TYPES.ArrayExpression) return true;
      // every `new` builds an object nobody else holds yet
      if (n.type === AST_NODE_TYPES.NewExpression) return true;
      if (
        n.type === AST_NODE_TYPES.Identifier &&
        depth < 4 &&
        isOwnedLocal(n, depth)
      )
        return true;
      if (
        n.type !== AST_NODE_TYPES.CallExpression ||
        n.callee.type !== AST_NODE_TYPES.MemberExpression
      )
        return false;
      const name = propertyName(n.callee);
      const obj = n.callee.object;
      if (name === null) return false;
      if (
        obj.type === AST_NODE_TYPES.Identifier &&
        FRESH_STATICS[obj.name]?.has(name) &&
        isGlobalReference(obj, context.sourceCode)
      )
        return true;
      return FRESH_METHODS.has(name);
    }

    /**
     * A local the function fills itself: every write is a fresh array or the
     * result of a call (`await load()`). A call result carries no evidence of
     * being shared, so sorting it is not reported.
     */
    function isOwnedLocal(id: TSESTree.Identifier, depth: number): boolean {
      const variable = variableOf(id, context.sourceCode);
      const def = variable?.defs[0];
      if (
        !variable ||
        variable.defs.length !== 1 ||
        def?.type !== 'Variable' ||
        def.node.id.type !== AST_NODE_TYPES.Identifier ||
        variable.scope.variableScope !==
          context.sourceCode.getScope(id).variableScope
      )
        return false;
      const writes = variable.references.filter((r) => r.isWrite());
      return (
        writes.length > 0 &&
        writes.every((r) => {
          // a write reference of a declared variable always has a value
          const source = unwrapTypeSyntax(r.writeExpr as TSESTree.Node);
          const value =
            source.type === AST_NODE_TYPES.AwaitExpression
              ? unwrapTypeSyntax(source.argument)
              : source;
          return (
            value.type === AST_NODE_TYPES.CallExpression ||
            isFresh(source, depth + 1)
          );
        })
      );
    }

    /** True when the call's value is thrown away: a statement, or `void`. */
    function resultIsDiscarded(call: TSESTree.CallExpression): boolean {
      // a call is never the root, so every `parent` here exists
      const up = (x: TSESTree.Node): TSESTree.Node => x.parent as TSESTree.Node;
      let n: TSESTree.Node = call;
      while (TRANSPARENT.has(up(n).type)) n = up(n);
      const parent = up(n);
      return (
        parent.type === AST_NODE_TYPES.ExpressionStatement ||
        (parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === 'void')
      );
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional
        )
          return;
        const method = propertyName(callee);
        const replacement =
          method === null ? undefined : REPLACEMENT.get(method);
        if (
          method === null ||
          replacement === undefined ||
          node.arguments.length > (method === 'sort' ? 1 : 0) ||
          resultIsDiscarded(node) ||
          isFresh(callee.object) ||
          !isProvenArray(callee.object, context)
        )
          return;
        context.report({
          node: callee.property,
          messageId: 'sharedMutation',
          data: { method, replacement },
        });
      },
    };
  },
});
