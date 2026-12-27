/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/** ESLint Rule: no-for-loop. An index loop that only reads `items[i]` is a `for…of` loop with room for an off-by-one. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
  MessageIcons,
  propertyName,
  variableOf,
  staticString,
} from '@interlace/eslint-devkit';
import type ts from 'typescript';
import { knownNotArray } from '../../lib/array-receiver';

type MessageIds = 'forLoop';
type RuleOptions = [];
type Variable = TSESLint.Scope.Variable;
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-for-loop.md';

type SourceCode = Readonly<TSESLint.SourceCode>;

/** The value behind a name nothing reassigns: a `const`, or a `let`/`var` written only by its declaration. */
function declaredValue(
  node: TSESTree.Node,
  sourceCode: SourceCode,
): TSESTree.Node {
  let current = node;
  while (current.type === AST_NODE_TYPES.Identifier) {
    const variable = variableOf(current, sourceCode);
    const def = variable?.defs.length === 1 ? variable.defs[0] : undefined;
    if (def?.type !== 'Variable' || !def.node.init || def.node.id !== def.name)
      break;
    // Declared before the use, which also rules out a cycle.
    if (def.node.range[1] > current.range[0]) break;
    if (
      variable!.references.some((r) => r.isWrite() && r.identifier !== def.name)
    )
      break;
    current = def.node.init;
  }
  return current;
}

/** `String(x)`, `Number(x)`, or a method of a string literal that hands back no array. */
function isPrimitiveCall(node: TSESTree.Node, sourceCode: SourceCode): boolean {
  if (node.type !== AST_NODE_TYPES.CallExpression) return false;
  const { callee } = node;
  if (callee.type === AST_NODE_TYPES.Identifier)
    return (
      (callee.name === 'String' || callee.name === 'Number') &&
      !variableOf(callee, sourceCode)?.defs.length
    );
  if (callee.type !== AST_NODE_TYPES.MemberExpression) return false;
  const receiver = declaredValue(callee.object, sourceCode);
  const isString =
    receiver.type === AST_NODE_TYPES.TemplateLiteral ||
    staticString(receiver) !== null;
  // @vocabulary ECMAScript String.prototype methods that return an array
  return (
    isString &&
    !['split', 'match', 'matchAll'].includes(propertyName(callee) as string)
  );
}

/** Can `for…of` walk this type? An array-like with only `length` cannot. */
function isIterable(type: ts.Type, checker: ts.TypeChecker): boolean {
  if (type.isUnion()) return type.types.every((t) => isIterable(t, checker));
  if (type.flags & 3 /* Any | Unknown */) return true;
  if (type.isTypeParameter()) {
    const constraint = checker.getBaseConstraintOfType(type);
    return constraint ? isIterable(constraint, checker) : true;
  }
  return checker
    .getPropertiesOfType(type)
    .some((p) => p.getName().startsWith('__@iterator'));
}

export const noForLoop = createRule<RuleOptions, MessageIds>({
  name: 'no-for-loop',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOC,
      description: 'Disallow an index `for` loop that `for…of` expresses',
    },
    messages: {
      forLoop: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Index loop',
        description: '`{{index}}` is only used to read `{{array}}`',
        severity: 'LOW',
        fix: 'Use `for (const element of {{array}})`, with `{{array}}.entries()` if the index is needed',
        documentationLink: DOC,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const resolve = (
      node: TSESTree.Node | null | undefined,
    ): Variable | undefined =>
      node?.type === AST_NODE_TYPES.Identifier
        ? variableOf(node, context.sourceCode)
        : undefined;
    const is = (node: TSESTree.Node, variable: Variable) =>
      resolve(node) === variable;

    /** Every reference to the array, which the file may never declare. */
    const referencesTo = (array: TSESTree.Identifier) =>
      resolve(array)?.references ??
      context.sourceCode.scopeManager!.globalScope!.through.filter(
        (r) => r.identifier.name === array.name,
      );
    const isNumber = (node: TSESTree.Node, value: number) =>
      node.type === AST_NODE_TYPES.Literal && node.value === value;

    /** `i++`, `++i`, `i += 1`, `i = i + 1`, `i = 1 + i` */
    const increments = (node: TSESTree.Node, index: Variable): boolean => {
      if (node.type === AST_NODE_TYPES.UpdateExpression)
        return node.operator === '++' && is(node.argument, index);
      if (
        node.type !== AST_NODE_TYPES.AssignmentExpression ||
        !is(node.left, index)
      )
        return false;
      if (node.operator === '+=') return isNumber(node.right, 1);
      const sum = node.right;
      return (
        node.operator === '=' &&
        sum.type === AST_NODE_TYPES.BinaryExpression &&
        sum.operator === '+' &&
        ((is(sum.left, index) && isNumber(sum.right, 1)) ||
          (isNumber(sum.left, 1) && is(sum.right, index)))
      );
    };

    const lengthOf = (
      node: TSESTree.Node | null | undefined,
    ): TSESTree.Identifier | undefined =>
      node?.type === AST_NODE_TYPES.MemberExpression &&
      node.object.type === AST_NODE_TYPES.Identifier &&
      propertyName(node) === 'length'
        ? node.object
        : undefined;

    const isElementRead = (node: TSESTree.Node, index: Variable) => {
      const member = node.parent as TSESTree.Node;
      if (
        member.type !== AST_NODE_TYPES.MemberExpression ||
        member.object !== node
      )
        return false;
      if (!member.computed || member.optional || !is(member.property, index))
        return false;
      const parent = member.parent;
      return !(
        (parent.type === AST_NODE_TYPES.AssignmentExpression &&
          parent.left === member) ||
        (parent.type === AST_NODE_TYPES.AssignmentPattern &&
          (parent.left as TSESTree.Node) === member) ||
        parent.type === AST_NODE_TYPES.UpdateExpression ||
        (parent.type === AST_NODE_TYPES.UnaryExpression &&
          parent.operator === 'delete') ||
        parent.type === AST_NODE_TYPES.ArrayPattern ||
        parent.type === AST_NODE_TYPES.RestElement ||
        (parent.type === AST_NODE_TYPES.Property &&
          (parent.parent as TSESTree.Node).type ===
            AST_NODE_TYPES.ObjectPattern) ||
        ((parent.type === AST_NODE_TYPES.ForInStatement ||
          parent.type === AST_NODE_TYPES.ForOfStatement) &&
          parent.left === member) ||
        // `items[i]()` and `` items[i]`…` `` pass `items` as `this`.
        (parent.type === AST_NODE_TYPES.CallExpression &&
          parent.callee === member) ||
        (parent.type === AST_NODE_TYPES.TaggedTemplateExpression &&
          parent.tag === member)
      );
    };

    return {
      ForStatement(node: TSESTree.ForStatement) {
        const { init, test, update, body } = node;
        if (init?.type !== AST_NODE_TYPES.VariableDeclaration) return;
        if (test?.type !== AST_NODE_TYPES.BinaryExpression || !update) return;
        if (body.type !== AST_NODE_TYPES.BlockStatement) return;
        const [first, second, ...others] = init.declarations;
        if (others.length || !first?.init || !isNumber(first.init, 0)) return;
        const index = resolve(first.id);
        if (!index) return;

        if (test.operator !== '<' && test.operator !== '>') return;
        const [low, high] =
          test.operator === '<'
            ? [test.left, test.right]
            : [test.right, test.left];
        if (!is(low, index)) return;

        let array: TSESTree.Identifier | undefined;
        let cached: Variable | undefined;
        if (second) {
          array = lengthOf(second.init);
          cached = resolve(second.id);
          if (!cached || !is(high, cached)) return;
        } else {
          array = lengthOf(high);
        }
        if (!array) return;
        const value = declaredValue(array, context.sourceCode);
        if (
          isPrimitiveCall(value, context.sourceCode) ||
          knownNotArray(value, context.sourceCode)
        )
          return;

        const steps =
          update.type === AST_NODE_TYPES.SequenceExpression
            ? update.expressions
            : [update];
        const rest = steps.filter((step) => !increments(step, index));
        if (
          rest.length !== steps.length - 1 ||
          !rest.every((step) => cached && is(step, cached))
        )
          return;

        const inBody = (references: Variable['references']) =>
          references.filter(
            (r) =>
              r.identifier.range[0] >= body.range[0] &&
              r.identifier.range[1] <= body.range[1],
          );
        if (
          inBody(index.references).some((r) => r.isWrite()) ||
          (cached && inBody(cached.references).some((r) => r.isWrite()))
        )
          return;
        const reads = inBody(referencesTo(array));
        if (
          !reads.length ||
          !reads.every((r) =>
            isElementRead(r.identifier as TSESTree.Node, index),
          )
        )
          return;

        if (hasParserServices(context)) {
          const services = getParserServices(context);
          const checker = (services.program as ts.Program).getTypeChecker();
          const type = checker.getTypeAtLocation(
            services.esTreeNodeToTSNodeMap.get(array),
          );
          if (!isIterable(type, checker)) return;
        }

        context.report({
          loc: {
            start: node.loc.start,
            end: context.sourceCode.getTokenBefore(body)!.loc.end,
          },
          messageId: 'forLoop',
          data: { index: index.name, array: array.name },
        });
      },
    };
  },
});
