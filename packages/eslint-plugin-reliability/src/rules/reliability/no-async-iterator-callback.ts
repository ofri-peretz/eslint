/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-async-iterator-callback
 * Synchronous iterator helpers do not await: an async predicate returns a
 * promise, which is always truthy, and `forEach` drops its rejections.
 * The receiver must be proved an iterator, by type or by construction.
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
import { knownArray } from '../../lib/array-receiver';
import { typeSymbolNames } from '../../lib/receiver-types';
import {
  followDeclaredConst,
  isGlobalName,
  isGlobalNamed,
  message,
  primitiveOf,
} from '../../lib/static-values';

type MessageIds = 'asyncCallback';
type RuleOptions = [];

// @vocabulary Iterator.prototype helpers that consume the callback's result synchronously
const SYNC_HELPERS: ReadonlySet<string> = new Set([
  'filter',
  'forEach',
  'some',
  'every',
  'find',
  'flatMap',
]);
// @vocabulary Iterator.prototype helpers that return another iterator
const LAZY_HELPERS: ReadonlySet<string> = new Set([
  'drop',
  'filter',
  'flatMap',
  'map',
  'take',
]);
// @vocabulary Iterator static constructors
const STATIC_METHODS: ReadonlySet<string> = new Set([
  'concat',
  'from',
  'zip',
  'zipKeyed',
]);
// @vocabulary TypeScript lib names of synchronous iterator types
const ITERATOR_TYPES: ReadonlySet<string> = new Set([
  'ArrayIterator',
  'Generator',
  'IterableIterator',
  'Iterator',
  'IteratorObject',
  'MapIterator',
  'RegExpStringIterator',
  'SetIterator',
  'StringIterator',
]);

export const noAsyncIteratorCallback = createRule<RuleOptions, MessageIds>({
  name: 'no-async-iterator-callback',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-async-iterator-callback.md',
      description: 'Disallow async callbacks in synchronous iterator helpers',
    },
    messages: {
      asyncCallback: message(
        'no-async-iterator-callback',
        'Async iterator callback',
        '`Iterator#{{method}}()` does not await the promise the callback returns',
        'Collect with `.toArray()` and await, or use a `for…of` loop',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    /** `new Set()` / `new Map()` of the global constructors. */
    function isSetOrMap(node: TSESTree.Node): boolean {
      const n = followDeclaredConst(node, context.sourceCode);
      return (
        n.type === AST_NODE_TYPES.NewExpression &&
        (isGlobalNamed(n.callee, 'Set', context.sourceCode) ||
          isGlobalNamed(n.callee, 'Map', context.sourceCode))
      );
    }

    function isGeneratorCall(callee: TSESTree.Node): boolean {
      if (callee.type !== AST_NODE_TYPES.Identifier) return false;
      const variable = variableOf(callee, context.sourceCode);
      if (variable?.defs.length !== 1) return false;
      const def = variable.defs[0];
      return (
        def.type === 'FunctionName' &&
        def.node.type === AST_NODE_TYPES.FunctionDeclaration &&
        def.node.generator &&
        !def.node.async
      );
    }

    /** A written type that names a lib iterator, apart from `undefined`/`null`. */
    function namesIterator(type: TSESTree.TypeNode): boolean {
      const parts =
        type.type === AST_NODE_TYPES.TSUnionType
          ? type.types.filter(
              (t) =>
                t.type !== AST_NODE_TYPES.TSUndefinedKeyword &&
                t.type !== AST_NODE_TYPES.TSNullKeyword,
            )
          : [type];
      return parts.every(
        (part) =>
          part.type === AST_NODE_TYPES.TSTypeReference &&
          part.typeName.type === AST_NODE_TYPES.Identifier &&
          ITERATOR_TYPES.has(part.typeName.name) &&
          // a local `type Iterator<T> = T[]` is not the lib one
          isGlobalName(part.typeName, context.sourceCode),
      );
    }

    /** `x as IteratorObject<T>`, or a binding annotated as one. */
    function isDeclaredIterator(node: TSESTree.Node): boolean {
      if (
        node.type === AST_NODE_TYPES.TSAsExpression ||
        node.type === AST_NODE_TYPES.TSTypeAssertion
      )
        return namesIterator(node.typeAnnotation);
      const inner = unwrapTypeSyntax(node);
      if (inner !== node) return isDeclaredIterator(inner);
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      const def = variableOf(node, context.sourceCode)?.defs[0];
      const declared = (def?.name as TSESTree.Identifier | undefined)
        ?.typeAnnotation?.typeAnnotation;
      return !!declared && namesIterator(declared);
    }

    function isIterator(node: TSESTree.Node): boolean {
      const names = typeSymbolNames(context, node);
      if (names) return names.every((name) => ITERATOR_TYPES.has(name));
      if (isDeclaredIterator(node)) return true;
      const n = followDeclaredConst(unwrapTypeSyntax(node), context.sourceCode);
      if (n.type === AST_NODE_TYPES.ChainExpression)
        return isIterator(n.expression);
      if (n.type !== AST_NODE_TYPES.CallExpression) return false;
      const callee = n.callee;
      if (callee.type !== AST_NODE_TYPES.MemberExpression)
        return isGeneratorCall(callee);
      const object = callee.object;
      if (
        callee.computed &&
        callee.property.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(callee.property) === 'iterator' &&
        isGlobalNamed(callee.property.object, 'Symbol', context.sourceCode)
      )
        return knownArray(object, context.sourceCode) || isSetOrMap(object);
      const method = propertyName(callee) ?? '';
      if (method === 'values' || method === 'keys' || method === 'entries')
        return knownArray(object, context.sourceCode) || isSetOrMap(object);
      if (
        STATIC_METHODS.has(method) &&
        isGlobalNamed(object, 'Iterator', context.sourceCode)
      )
        return true;
      return LAZY_HELPERS.has(method) && isIterator(object);
    }

    /**
     * The function a name stands for: a `const`, a `let`/`var` nothing
     * reassigns, or the one implementation of a function declaration.
     */
    function functionBehind(node: TSESTree.Node): TSESTree.Node {
      const value = unwrapTypeSyntax(
        followDeclaredConst(node, context.sourceCode),
      );
      if (value.type !== AST_NODE_TYPES.Identifier) return value;
      const variable = variableOf(value, context.sourceCode);
      if (!variable || variable.references.some((r) => r.isWrite() && !r.init))
        return value;
      const bodies = variable.defs.filter(
        (d) => (d.node.type as string) !== AST_NODE_TYPES.TSDeclareFunction,
      );
      const [def] = bodies;
      if (bodies.length !== 1) return value;
      if (def.type === 'FunctionName') return def.node as TSESTree.Node;
      return def.type === 'Variable' &&
        def.node.id.type === AST_NODE_TYPES.Identifier &&
        def.node.init &&
        def.node.range[1] < value.range[0]
        ? unwrapTypeSyntax(def.node.init)
        : value;
    }

    /** `Promise`, `PromiseLike`, any thenable, or a union or bound that holds one. */
    function mayBeThenable(node: TSESTree.Node): boolean {
      const services = getParserServices(context);
      const checker = (services.program as ts.Program).getTypeChecker();
      return checker
        .getNonNullableType(getTypeOfNode(node, services))
        .getCallSignatures()
        .some((signature) => {
          const returned = signature.getReturnType();
          const type = checker.getBaseConstraintOfType(returned) ?? returned;
          return (type.isUnion() ? type.types : [type]).some(
            (part) => !!part.getProperty('then'),
          );
        });
    }

    function isAsyncCallback(node: TSESTree.Node): boolean {
      const fn = functionBehind(node);
      if (
        (fn.type === AST_NODE_TYPES.ArrowFunctionExpression ||
          fn.type === AST_NODE_TYPES.FunctionExpression ||
          fn.type === AST_NODE_TYPES.FunctionDeclaration) &&
        fn.async &&
        !fn.generator
      )
        return true;
      return hasParserServices(context) && mayBeThenable(node);
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        const [callback] = node.arguments;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          !callback ||
          callback.type === AST_NODE_TYPES.SpreadElement
        )
          return;
        const name =
          propertyName(callee) ??
          primitiveOf(callee.property, context.sourceCode)?.value;
        const method = typeof name === 'string' ? name : undefined;
        if (
          !method ||
          !SYNC_HELPERS.has(method) ||
          !isIterator(callee.object) ||
          !isAsyncCallback(callback)
        )
          return;
        context.report({
          node: callback,
          messageId: 'asyncCallback',
          data: { method },
        });
      },
    };
  },
});
