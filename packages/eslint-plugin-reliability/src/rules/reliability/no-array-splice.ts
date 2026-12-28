/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-array-splice
 * A discarded `splice()` on a fresh, never-aliased local array, where
 * `x = x.toSpliced(…)` is observably the same. Anything that could hold a
 * second reference to the array keeps the rule silent.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';
import { containsMatch, typeSymbolNames } from '../../lib/receiver-types';
import { isGlobalName, message, primitiveOf } from '../../lib/static-values';

type MessageIds = 'mutatingSplice';
type RuleOptions = [];

// @vocabulary Array.prototype methods that return a new array
const NEW_ARRAY_METHODS: ReadonlySet<string> = new Set([
  'filter',
  'flat',
  'flatMap',
  'map',
  'toReversed',
  'toSorted',
  'toSpliced',
  'with',
]);
// @vocabulary Array.prototype methods that mutate without handing out elements' container
const LOCAL_MUTATORS: ReadonlySet<string> = new Set([
  'copyWithin',
  'fill',
  'pop',
  'push',
  'reverse',
  'shift',
  'sort',
  'splice',
  'unshift',
]);

export const noArraySplice = createRule<RuleOptions, MessageIds>({
  name: 'no-array-splice',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-array-splice.md',
      description:
        'Prefer `toSpliced()` to `splice()` on a local array nothing else holds',
    },
    messages: {
      mutatingSplice: message(
        'no-array-splice',
        'Mutating splice()',
        '`splice()` changes the array in place',
        'Assign the copy instead: `{{name}} = {{name}}.toSpliced(…)`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    function isFreshArray(init: TSESTree.Expression | null): boolean {
      if (init?.type === AST_NODE_TYPES.ArrayExpression) return true;
      if (
        init?.type !== AST_NODE_TYPES.CallExpression &&
        init?.type !== AST_NODE_TYPES.NewExpression
      )
        return false;
      const callee = init.callee;
      if (callee.type === AST_NODE_TYPES.Identifier)
        return (
          callee.name === 'Array' && isGlobalName(callee, context.sourceCode)
        );
      if (
        init.type !== AST_NODE_TYPES.CallExpression ||
        callee.type !== AST_NODE_TYPES.MemberExpression
      )
        return false;
      const method = propertyName(callee) ?? '';
      return (
        NEW_ARRAY_METHODS.has(method) ||
        ((method === 'from' || method === 'of') &&
          callee.object.type === AST_NODE_TYPES.Identifier &&
          callee.object.name === 'Array')
      );
    }

    /** A tuple or a custom annotation may not accept the copy. */
    function plainAnnotation(node: TSESTree.TypeNode | undefined): boolean {
      return (
        !node ||
        node.type === AST_NODE_TYPES.TSArrayType ||
        (node.type === AST_NODE_TYPES.TSTypeReference &&
          node.typeName.type === AST_NODE_TYPES.Identifier &&
          node.typeName.name === 'Array')
      );
    }

    /** `[] as T`: the variable is typed `T`, which has to accept the copy. */
    function plainAssertion(init: TSESTree.Expression | null): boolean {
      if (
        init?.type !== AST_NODE_TYPES.TSAsExpression &&
        init?.type !== AST_NODE_TYPES.TSTypeAssertion
      )
        return true;
      const type = init.typeAnnotation;
      if (type.type !== AST_NODE_TYPES.TSIntersectionType)
        return plainAnnotation(type);
      // `string[] & {extra?: number}`: an array satisfies the optional members
      return type.types.every(
        (part) =>
          plainAnnotation(part) ||
          (part.type === AST_NODE_TYPES.TSTypeLiteral &&
            part.members.every(
              (m) =>
                m.type === AST_NODE_TYPES.TSPropertySignature && !!m.optional,
            )),
      );
    }

    /** Side effects in an argument could hand the array to someone else. */
    function isInert(node: TSESTree.Node): boolean {
      return !containsMatch(
        node,
        context.sourceCode,
        (n) =>
          n.type === AST_NODE_TYPES.CallExpression ||
          n.type === AST_NODE_TYPES.NewExpression ||
          n.type === AST_NODE_TYPES.AssignmentExpression ||
          n.type === AST_NODE_TYPES.UpdateExpression ||
          n.type === AST_NODE_TYPES.AwaitExpression ||
          n.type === AST_NODE_TYPES.YieldExpression ||
          n.type === AST_NODE_TYPES.TaggedTemplateExpression,
      );
    }

    function isLocalUse(member: TSESTree.MemberExpression): boolean {
      const key = member.computed
        ? primitiveOf(member.property, context.sourceCode)?.value
        : propertyName(member);
      const name = String(key);
      const parent = member.parent!;
      if (
        parent.type === AST_NODE_TYPES.CallExpression &&
        parent.callee === member
      )
        return (
          LOCAL_MUTATORS.has(name) &&
          (name !== 'sort' || parent.arguments.length === 0) &&
          parent.arguments.every(isInert) &&
          parent.parent.type === AST_NODE_TYPES.ExpressionStatement
        );
      const written =
        (parent.type === AST_NODE_TYPES.AssignmentExpression &&
          parent.left === member) ||
        parent.type === AST_NODE_TYPES.UpdateExpression ||
        parent.type === AST_NODE_TYPES.UnaryExpression;
      return !written && /^(length|0|[1-9]\d*)$/.test(name);
    }

    function ownsArray(
      receiver: TSESTree.Identifier,
    ): TSESTree.VariableDeclarator | undefined {
      const variable = variableOf(receiver, context.sourceCode);
      if (variable?.defs.length !== 1 || variable.scope.type === 'global')
        return undefined;
      const def = variable.defs[0];
      if (def.type !== 'Variable') return undefined;
      const declarator = def.node as TSESTree.VariableDeclarator;
      const declaration = def.parent as TSESTree.VariableDeclaration;
      if (
        declarator.id.type !== AST_NODE_TYPES.Identifier ||
        (declaration.kind !== 'let' && declaration.kind !== 'var') ||
        declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
        !plainAnnotation(declarator.id.typeAnnotation?.typeAnnotation) ||
        !plainAssertion(declarator.init) ||
        !isFreshArray(
          unwrapTypeSyntax(declarator.init) as TSESTree.Expression | null,
        )
      )
        return undefined;
      const owned = variable.references.every((reference) => {
        const id = reference.identifier as TSESTree.Identifier;
        if (reference.init || id === receiver) return true;
        if (reference.isWrite()) return false;
        const parent = id.parent;
        if (parent.type === AST_NODE_TYPES.SpreadElement) return true;
        return (
          parent.type === AST_NODE_TYPES.MemberExpression &&
          parent.object === id &&
          isLocalUse(parent)
        );
      });
      return owned ? declarator : undefined;
    }

    /** The checker names some other type than `Array` for the variable. */
    function typedOtherwise(
      receiver: TSESTree.Identifier,
      { init }: TSESTree.VariableDeclarator,
    ): boolean {
      // an assertion was already read by `plainAssertion`; an intersection has no name
      if (
        init?.type === AST_NODE_TYPES.TSAsExpression ||
        init?.type === AST_NODE_TYPES.TSTypeAssertion
      )
        return false;
      return !!typeSymbolNames(context, receiver)?.some((n) => n !== 'Array');
    }

    /** `splice` calls that `push`/`pop`/`shift`/`unshift` say better. */
    function isOtherMethod(node: TSESTree.CallExpression): boolean {
      const [start, count] = node.arguments;
      if (!start) return true;
      const { sourceCode } = context;
      const receiver = sourceCode.getText(
        unwrapTypeSyntax((node.callee as TSESTree.MemberExpression).object),
      );
      const position = sourceCode.getText(start);
      const from = primitiveOf(start, context.sourceCode)?.value;
      const removed = count && primitiveOf(count, context.sourceCode)?.value;
      const two = node.arguments.length === 2;
      return (
        // `splice(0)` empties the array, `splice(i, 0)` does nothing.
        (from === 0 && node.arguments.length === 1) ||
        (removed === 0 &&
          (two || from === 0 || position === `${receiver}.length`)) ||
        (removed === 1 &&
          two &&
          (from === 0 || from === -1 || position === `${receiver}.length - 1`))
      );
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.parent.type !== AST_NODE_TYPES.ExpressionStatement ||
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          propertyName(callee) !== 'splice' ||
          isOtherMethod(node)
        )
          return;
        // `(a as T[]).splice()` and `a!.splice()` splice `a`
        const receiver = unwrapTypeSyntax(callee.object);
        if (receiver.type !== AST_NODE_TYPES.Identifier) return;
        const declarator = ownsArray(receiver);
        if (!declarator || typedOtherwise(receiver, declarator)) return;
        context.report({
          node: callee.property,
          messageId: 'mutatingSplice',
          data: { name: receiver.name },
        });
      },
    };
  },
});
