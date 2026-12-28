/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  propertyName,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferBooleanReturn';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-boolean-return.md';

export const preferBooleanReturn = createRule<RuleOptions, MessageIds>({
  name: 'prefer-boolean-return',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer returning a boolean expression directly over an `if` statement that returns `true` and `false`.',
    },
    messages: {
      preferBooleanReturn: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'if/else returning true and false',
        description:
          '`if (test) { return true; } return false;` returns the test one step removed',
        severity: 'LOW',
        fix: 'Return the condition directly: `return test;`',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Node = TSESTree.Node;

    const unwrap = (node: TSESTree.Expression): TSESTree.Expression =>
      node.type === 'TSAsExpression' ||
      node.type === 'TSSatisfiesExpression' ||
      node.type === 'TSNonNullExpression' ||
      node.type === 'TSTypeAssertion'
        ? unwrap(node.expression)
        : node;

    /** `return true;` / `return false;`, also wrapped in one-statement blocks. */
    const boolReturn = (
      node: TSESTree.Statement | null | undefined,
    ): boolean | null => {
      let n: TSESTree.Statement | null | undefined = node;
      while (n?.type === 'BlockStatement') {
        const real: TSESTree.Statement[] = n.body.filter(
          (s) => s.type !== 'EmptyStatement',
        );
        if (real.length !== 1) return null;
        n = real[0];
      }
      if (n?.type !== 'ReturnStatement' || !n.argument) return null;
      const value = unwrap(n.argument);
      return value.type === 'Literal' && typeof value.value === 'boolean'
        ? value.value
        : null;
    };

    /** Is `name` still the built-in, i.e. not declared as a value anywhere in scope? */
    const isBuiltin = (name: string, at: Node): boolean => {
      let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(at);
      while (scope) {
        const variable = scope.set.get(name);
        if (variable?.defs.some((d) => d.type !== 'Type')) return false;
        scope = scope.upper;
      }
      return true;
    };

    const COMPARISONS = new Set([
      '==',
      '!=',
      '===',
      '!==',
      '<',
      '>',
      '<=',
      '>=',
      'in',
      'instanceof',
    ]);
    const isBoolean = (n: Node): boolean => {
      switch (n.type) {
        case 'Literal':
          return typeof n.value === 'boolean';
        case 'UnaryExpression':
          return n.operator === '!' || n.operator === 'delete';
        case 'BinaryExpression':
          return COMPARISONS.has(n.operator);
        case 'LogicalExpression':
          return isBoolean(n.left) && isBoolean(n.right);
        case 'CallExpression': {
          const callee = n.callee;
          if (callee.type === 'Identifier')
            return callee.name === 'Boolean' && isBuiltin('Boolean', n);
          return (
            !n.optional &&
            callee.type === 'MemberExpression' &&
            !callee.optional &&
            callee.object.type === 'Identifier' &&
            callee.object.name === 'Array' &&
            propertyName(callee) === 'isArray' &&
            isBuiltin('Array', n)
          );
        }
        default:
          return false;
      }
    };

    const build = (
      test: TSESTree.Expression,
      whenTrue: boolean,
    ): string | null => {
      const text = context.sourceCode.getText(test);
      if (whenTrue) {
        if (isBoolean(test)) return text;
        if (!isBuiltin('Boolean', test)) return null;
        return `Boolean(${test.type === 'SequenceExpression' ? `(${text})` : text})`;
      }
      if (
        test.type === 'UnaryExpression' &&
        test.operator === '!' &&
        isBoolean(test.argument)
      )
        return context.sourceCode.getText(test.argument);
      const bare = [
        'Identifier',
        'CallExpression',
        'MemberExpression',
        'ThisExpression',
        'Literal',
        'UnaryExpression',
      ];
      return bare.includes(test.type) ? `!${text}` : `!(${text})`;
    };

    const check = (
      node: TSESTree.IfStatement,
      whenTrue: boolean,
      end: TSESTree.Statement,
    ) => {
      const replacement = build(node.test, whenTrue);
      // only comments inside the test survive the rewrite
      const losesComment =
        context.sourceCode
          .getAllComments()
          .some(
            (c) =>
              c.range[0] >= node.range[0] &&
              c.range[1] <= end.range[1] &&
              (c.range[0] < node.test.range[0] ||
                c.range[1] > node.test.range[1]),
          ) ||
        context.sourceCode
          .getCommentsAfter(end)
          .some((c) => c.loc.start.line === end.loc.end.line);
      context.report({
        node,
        messageId: 'preferBooleanReturn',
        fix:
          replacement === null || losesComment
            ? null
            : (fixer) =>
                fixer.replaceTextRange(
                  [node.range[0], end.range[1]],
                  `return ${replacement};`,
                ),
      });
    };

    const statementList = (parent: Node): Node[] | null => {
      if (parent.type === 'BlockStatement' || parent.type === 'StaticBlock')
        return parent.body;
      return parent.type === 'SwitchCase' ? parent.consequent : null;
    };

    return {
      IfStatement(node: TSESTree.IfStatement) {
        if (node.test.type === 'ConditionalExpression') return;
        const whenTrue = boolReturn(node.consequent);
        if (whenTrue === null) return;
        if (node.alternate) {
          if (boolReturn(node.alternate) === !whenTrue)
            check(node, whenTrue, node);
          return;
        }
        const siblings = statementList(node.parent);
        if (!siblings) return;
        const index = siblings.indexOf(node);
        const next = siblings[index + 1] as TSESTree.Statement | undefined;
        const previous = siblings[index - 1] as TSESTree.Statement | undefined;
        if (next?.type !== 'ReturnStatement' || boolReturn(next) !== !whenTrue)
          return;
        // `if (a) return true; if (b) return true; return false;` reads better combined
        if (
          previous?.type === 'IfStatement' &&
          !previous.alternate &&
          boolReturn(previous.consequent) === whenTrue
        )
          return;
        check(node, whenTrue, next);
      },
    };
  },
});
