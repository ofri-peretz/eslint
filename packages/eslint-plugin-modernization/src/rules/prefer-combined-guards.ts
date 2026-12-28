/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
} from '@interlace/eslint-devkit';
import { getParserServices, hasParserServices } from '@interlace/eslint-devkit';

type MessageIds = 'preferCombined';
type RuleOptions = [
  { checkCompoundConditions?: boolean; checkMultiStatementBodies?: boolean }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-combined-guards.md';

export const preferCombinedGuards = createRule<RuleOptions, MessageIds>({
  name: 'prefer-combined-guards',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer one guard with `||` over consecutive `if` statements that exit the same way.',
    },
    messages: {
      preferCombined: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Adjacent guards with the same exit',
        description:
          '`if (a) return; if (b) return;` exits the same way twice; `if (a || b) return;` states it once',
        severity: 'LOW',
        fix: 'Combine the conditions with `||` into one guard',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          checkCompoundConditions: { type: 'boolean', default: false },
          checkMultiStatementBodies: { type: 'boolean', default: false },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    { checkCompoundConditions: false, checkMultiStatementBodies: false },
  ],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Node = TSESTree.Node;
    const EXITS = new Set([
      'ReturnStatement',
      'ThrowStatement',
      'BreakStatement',
      'ContinueStatement',
    ]);
    const WRAPPERS = new Set([
      'TSAsExpression',
      'TSSatisfiesExpression',
      'TSNonNullExpression',
      'TSTypeAssertion',
    ]);

    const some = (node: Node, test: (n: Node) => boolean): boolean => {
      if (test(node)) return true;
      for (const key of Object.keys(node)) {
        if (key === 'parent') continue;
        const v = (node as unknown as Record<string, unknown>)[key];
        for (const k of Array.isArray(v) ? v : [v]) {
          const type = (k as { type?: unknown } | null | undefined)?.type;
          if (typeof type === 'string' && some(k as Node, test)) return true;
        }
      }
      return false;
    };
    const tagged = (node: Node) =>
      some(node, (n) => n.type === 'TaggedTemplateExpression');

    const isProcessExit = (node: Node): boolean => {
      if (node.type !== 'ExpressionStatement') return false;
      const call = node.expression;
      if (call.type !== 'CallExpression' || call.optional) return false;
      const callee = call.callee;
      if (
        callee.type !== 'MemberExpression' ||
        callee.optional ||
        callee.object.type !== 'Identifier' ||
        callee.object.name !== 'process' ||
        propertyName(callee) !== 'exit'
      )
        return false;
      let scope: TSESLint.Scope.Scope | null =
        context.sourceCode.getScope(callee);
      while (scope) {
        if (scope.set.get('process')?.defs.length) return false;
        scope = scope.upper;
      }
      return true;
    };

    const guard = (
      node: Node | undefined,
      multi: boolean,
    ): TSESTree.Statement[] | null => {
      if (node?.type !== 'IfStatement' || node.alternate) return null;
      const body =
        node.consequent.type === 'BlockStatement'
          ? node.consequent.body
          : [node.consequent];
      const exit = body[body.length - 1];
      if (!exit || (body.length > 1 && !multi)) return null;
      return EXITS.has(exit.type) || isProcessExit(exit) ? body : null;
    };

    /** The part of the exit that must be textually identical. */
    const exitValue = (node: TSESTree.Statement): TSESTree.Node | null => {
      if (node.type === 'ReturnStatement' || node.type === 'ThrowStatement')
        return node.argument;
      if (node.type === 'BreakStatement' || node.type === 'ContinueStatement')
        return node.label;
      // the only other exit `guard` accepts is a `process.exit()` statement
      return (node as TSESTree.ExpressionStatement).expression;
    };

    const simple = (node: TSESTree.Expression, allowOr: boolean): boolean => {
      switch (node.type) {
        case 'TSAsExpression':
        case 'TSSatisfiesExpression':
        case 'TSNonNullExpression':
        case 'TSTypeAssertion':
          return simple(node.expression, allowOr);
        case 'LogicalExpression':
          return (
            allowOr &&
            node.operator === '||' &&
            simple(node.left, true) &&
            simple(node.right, true)
          );
        case 'UnaryExpression':
        case 'AwaitExpression':
          return simple(node.argument, false);
        case 'ConditionalExpression':
        case 'AssignmentExpression':
        case 'SequenceExpression':
        case 'ArrowFunctionExpression':
        case 'YieldExpression':
          return false;
        default:
          return true;
      }
    };

    /** Something TypeScript could have narrowed differently in the two bodies. */
    const references = (node: Node): boolean =>
      some(node, (n) => {
        if (
          n.type === 'ThisExpression' ||
          n.type === 'Super' ||
          n.type === 'JSXIdentifier'
        )
          return true;
        if (n.type !== 'Identifier') return false;
        const parent = n.parent;
        if (parent.type === 'MemberExpression')
          return parent.computed || parent.property !== n;
        return !(
          parent.type === 'Property' &&
          parent.key === n &&
          !parent.computed &&
          !parent.shorthand
        );
      });

    const sameTypes = (a: Node, b: Node): boolean => {
      if (
        b.type === 'Identifier' ||
        b.type === 'MemberExpression' ||
        b.type === 'ThisExpression'
      ) {
        const services = getParserServices(context);
        const checker = services.program!.getTypeChecker();
        const typeOf = (n: Node) =>
          checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(n));
        if (typeOf(a) !== typeOf(b)) return false;
      }
      for (const key of Object.keys(b)) {
        if (key === 'parent') continue;
        const left = (a as unknown as Record<string, unknown>)[key];
        const right = (b as unknown as Record<string, unknown>)[key];
        const lefts = Array.isArray(left) ? left : [left];
        const rights = Array.isArray(right) ? right : [right];
        for (let i = 0; i < rights.length; i++) {
          const type = (rights[i] as { type?: unknown } | null | undefined)
            ?.type;
          if (
            typeof type === 'string' &&
            !sameTypes(lefts[i] as Node, rights[i] as Node)
          )
            return false;
        }
      }
      return true;
    };

    const narrowingPreserved = (
      a: TSESTree.Statement[],
      b: TSESTree.Statement[],
    ): boolean => {
      if (hasParserServices(context) && getParserServices(context).program)
        return b.every((s, i) => sameTypes(a[i], s));
      if (!/\.[cm]?tsx?$/i.test(context.filename)) return true;
      // TypeScript without types: single exits that reference nothing
      const exit = b[b.length - 1];
      const values =
        exit.type === 'ExpressionStatement'
          ? (exit.expression as TSESTree.CallExpression).arguments
          : [exitValue(exit)];
      return b.length === 1 && !values.some((v) => v !== null && references(v));
    };

    const side = (node: TSESTree.Expression): string => {
      const text = context.sourceCode.getText(node);
      const lower =
        WRAPPERS.has(node.type) ||
        (node.type === 'LogicalExpression' && node.operator === '??') ||
        node.type === 'AssignmentExpression' ||
        node.type === 'ConditionalExpression' ||
        node.type === 'SequenceExpression' ||
        node.type === 'ArrowFunctionExpression' ||
        node.type === 'YieldExpression';
      return lower ? `(${text})` : text;
    };

    return {
      IfStatement(node: TSESTree.IfStatement) {
        const options = context.options[0];
        const multi = options?.checkMultiStatementBodies ?? false;
        const body = guard(node, multi);
        if (!body) return;
        const parent = node.parent;
        const list: Node[] =
          parent.type === 'BlockStatement' ||
          parent.type === 'Program' ||
          parent.type === 'StaticBlock' ||
          parent.type === 'TSModuleBlock'
            ? parent.body
            : parent.type === 'SwitchCase'
              ? parent.consequent
              : [];
        const previous = list[list.indexOf(node) - 1];
        const previousBody = guard(previous, multi);
        if (
          !previousBody ||
          previous.type !== 'IfStatement' ||
          previousBody.length !== body.length
        )
          return;
        const exit = body[body.length - 1];
        const previousExit = previousBody[previousBody.length - 1];
        const text = (n: Node | null) =>
          n ? context.sourceCode.getText(n) : '';
        const value = exitValue(exit);
        if (
          previousExit.type !== exit.type ||
          text(exitValue(previousExit)) !== text(value) ||
          (value !== null && tagged(value)) ||
          !body
            .slice(0, -1)
            .every((s, i) => text(s) === text(previousBody[i]) && !tagged(s))
        )
          return;
        if (
          !(options?.checkCompoundConditions ?? false) &&
          !(simple(previous.test, true) && simple(node.test, true))
        )
          return;
        if (!narrowingPreserved(previousBody, body)) return;
        const start =
          context.sourceCode.getCommentsBefore(previous)[0]?.range[0] ??
          previous.range[0];
        const commented = context.sourceCode
          .getAllComments()
          .some((c) => c.range[0] >= start && c.range[1] <= node.range[1]);
        context.report({
          node,
          messageId: 'preferCombined',
          fix: commented
            ? null
            : (fixer) => {
                const paren = context.sourceCode.getTokenBefore(
                  node.consequent,
                )!;
                const suffix = context.sourceCode.text.slice(
                  paren.range[1],
                  node.range[1],
                );
                return fixer.replaceTextRange(
                  [previous.range[0], node.range[1]],
                  `if (${side(previous.test)} || ${side(node.test)})${suffix}`,
                );
              },
        });
      },
    };
  },
});
