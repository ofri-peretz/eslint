/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-collection-bracket-access
 * `map['key']` reads an object property of the `Map`, not an entry: reads give
 * `undefined` and writes are invisible to `get`, `has` and iteration.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  getParserServices,
  getTypeOfNode,
  hasParserServices,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import type ts from 'typescript';
import { typeSymbolNames } from '../../lib/receiver-types';
import {
  isGlobalNamed,
  message,
  primitiveOf,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'bracketAccess';
type RuleOptions = [];

// @vocabulary ECMAScript keyed collections and their prototypes
const COLLECTIONS = new Map<string, object>([
  ['Map', Map.prototype],
  ['Set', Set.prototype],
  ['WeakMap', WeakMap.prototype],
  ['WeakSet', WeakSet.prototype],
  ['ReadonlyMap', Map.prototype],
  ['ReadonlySet', Set.prototype],
]);

export const noCollectionBracketAccess = createRule<RuleOptions, MessageIds>({
  name: 'no-collection-bracket-access',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-collection-bracket-access.md',
      description:
        'Disallow bracket access to `Map`, `Set`, `WeakMap` and `WeakSet` entries',
    },
    messages: {
      bracketAccess: message(
        'no-collection-bracket-access',
        'Bracket access on a {{type}}',
        'Brackets reach an object property of the `{{type}}`, not an entry',
        'Use `get`, `set`, `has`, `add` or `delete`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `(c ? a : b)[k]` when both sides are the same kind of collection. */
    function receiverType(node: TSESTree.Node): string | undefined {
      if (node.type !== AST_NODE_TYPES.ConditionalExpression)
        return collectionOf(node);
      const type = collectionOf(node.consequent);
      return type === collectionOf(node.alternate) ? type : undefined;
    }

    function collectionOf(node: TSESTree.Node): string | undefined {
      const names = typeSymbolNames(context, node);
      if (names)
        return names.every((n) => n === names[0]) && COLLECTIONS.has(names[0])
          ? names[0]
          : undefined;
      let made: TSESTree.Node = followDeclaredConst(
        unwrapTypeSyntax(node),
        context.sourceCode,
      );
      if (made.type === AST_NODE_TYPES.Identifier) {
        const variable = variableOf(made, context.sourceCode);
        const def = variable?.defs.length === 1 ? variable.defs[0] : undefined;
        const annotation = (def?.name as TSESTree.Identifier | undefined)
          ?.typeAnnotation?.typeAnnotation;
        if (
          annotation?.type === AST_NODE_TYPES.TSTypeReference &&
          annotation.typeName.type === AST_NODE_TYPES.Identifier &&
          COLLECTIONS.has(annotation.typeName.name)
        )
          return annotation.typeName.name;
        // a `let` written only by its own initializer holds that value
        if (
          def?.type === 'Variable' &&
          def.node.init &&
          !variable!.references.some((r) => r.isWrite() && !r.init)
        )
          made = def.node.init;
      }
      if (made.type !== AST_NODE_TYPES.NewExpression) return undefined;
      return [...COLLECTIONS.keys()].find((name) =>
        isGlobalNamed(
          (made as TSESTree.NewExpression).callee,
          name,
          context.sourceCode,
        ),
      );
    }

    /** A key that names a real member of the collection, whichever branch runs. */
    function namesMember(key: TSESTree.Node, prototype: object): boolean {
      let node = followDeclaredConst(unwrapTypeSyntax(key), context.sourceCode);
      // `(0, k)` and `[a, b]` evaluate to the last one. Anything that runs code
      // first may change what that is, so it is left alone.
      while (node.type === AST_NODE_TYPES.SequenceExpression) {
        const runsNothing = node.expressions
          .slice(0, -1)
          .every(
            (e) =>
              e.type === AST_NODE_TYPES.Literal ||
              e.type === AST_NODE_TYPES.Identifier,
          );
        if (!runsNothing) return true;
        node = followDeclaredConst(
          unwrapTypeSyntax(node.expressions.at(-1)!),
          context.sourceCode,
        );
      }
      // Only a key that names no member on any branch is provably an entry read.
      if (node.type === AST_NODE_TYPES.ConditionalExpression)
        return (
          namesMember(node.consequent, prototype) ||
          namesMember(node.alternate, prototype)
        );
      if (node.type === AST_NODE_TYPES.LogicalExpression)
        return (
          namesMember(node.left, prototype) ||
          namesMember(node.right, prototype)
        );
      if (node.type === AST_NODE_TYPES.MemberExpression) {
        if (!isGlobalNamed(node.object, 'Symbol', context.sourceCode))
          return false;
        const name = node.computed
          ? primitiveOf(node.property, context.sourceCode)?.value
          : propertyName(node);
        const symbol = Reflect.get(Symbol, String(name));
        return typeof symbol === 'symbol' && Reflect.has(prototype, symbol);
      }
      const known = primitiveOf(node, context.sourceCode)?.value;
      if (typeof known === 'string') return Reflect.has(prototype, known);
      if (!hasParserServices(context)) return false;
      const services = getParserServices(context);
      const type: ts.Type = getTypeOfNode(node, services);
      const parts = type.isUnion() ? type.types : [type];
      return parts.every(
        (part) =>
          (part.isStringLiteral() && Reflect.has(prototype, part.value)) ||
          (services.program as ts.Program)
            .getTypeChecker()
            .typeToString(part)
            .endsWith('symbol'),
      );
    }

    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        if (!node.computed) return;
        const type = receiverType(node.object);
        if (!type || namesMember(node.property, COLLECTIONS.get(type)!)) return;
        context.report({ node, messageId: 'bracketAccess', data: { type } });
      },
    };
  },
});
