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
} from '@interlace/eslint-devkit';

type MessageIds = 'preferContinue';
type RuleOptions = [
  { maximumStatements?: number; checkShortBodies?: boolean }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-continue.md';

export const preferContinue = createRule<RuleOptions, MessageIds>({
  name: 'prefer-continue',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: DOCS,
      description:
        'Prefer an early `continue` over ending a loop body with a large `if` statement.',
    },
    messages: {
      preferContinue: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Loop body wrapped in one big if',
        description:
          'A loop whose body ends in a large `if` nests its main work; `if (!cond) continue;` flattens it',
        severity: 'LOW',
        fix: 'Flatten with an early `continue` (or, with `checkShortBodies`, wrap a short body in the `if`)',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          maximumStatements: { type: 'integer', minimum: 0, default: 1 },
          checkShortBodies: { type: 'boolean', default: false },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ maximumStatements: 1, checkShortBodies: false }],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    type Statement = TSESTree.Statement;
    const EXITS = new Set([
      'ReturnStatement',
      'ThrowStatement',
      'BreakStatement',
      'ContinueStatement',
    ]);
    const statements = (n: Statement): Statement[] =>
      (n.type === 'BlockStatement' ? n.body : [n]).filter(
        (s) => s.type !== 'EmptyStatement',
      );

    const isGuard = (n: Statement | undefined): n is TSESTree.IfStatement => {
      if (n?.type !== 'IfStatement' || n.alternate?.type === 'IfStatement')
        return false;
      const exits =
        n.consequent.type === 'BlockStatement'
          ? n.consequent.body
          : [n.consequent];
      return (
        exits.length === 1 &&
        exits[0].type === 'ContinueStatement' &&
        !exits[0].label
      );
    };

    const uses = (node: TSESTree.Node, names: Set<string>): boolean => {
      if (
        node.type === 'Identifier' &&
        (names.has(node.name) || node.name === 'eval')
      )
        return true;
      for (const key of Object.keys(node)) {
        if (key === 'parent') continue;
        const v = (node as unknown as Record<string, unknown>)[key];
        for (const k of Array.isArray(v) ? v : [v]) {
          const type = (k as { type?: unknown } | null | undefined)?.type;
          if (typeof type === 'string' && uses(k as TSESTree.Node, names))
            return true;
        }
      }
      return false;
    };

    /** The rewritten `if`, or null when unwrapping is not obviously safe. */
    const rewrite = (
      node: TSESTree.IfStatement,
      loop: TSESTree.BlockStatement,
    ): string | null => {
      const source = context.sourceCode;
      const block = node.consequent;
      if (block.type !== 'BlockStatement') return null;
      const outside = (c: TSESTree.Comment) =>
        c.range[0] < block.range[0] || c.range[1] > block.range[1];
      if (
        source.getCommentsInside(node).some(outside) ||
        source.getCommentsAfter(node).length > 0
      )
        return null;

      // unwrapped declarations move into the loop body's scope
      const names = new Set<string>();
      for (const s of block.body) {
        if (
          s.type === 'VariableDeclaration' &&
          (s.kind === 'const' || s.kind === 'let')
        ) {
          for (const d of s.declarations) {
            if (d.id.type !== 'Identifier') return null;
            names.add(d.id.name);
          }
        } else if (s.type.endsWith('Declaration')) return null;
      }
      if (names.size > 0 && (loop.body.length > 1 || uses(node.test, names)))
        return null;
      const multiline = (t: TSESTree.Token) =>
        (t.type === 'String' || t.type === 'Template') &&
        t.loc.start.line !== t.loc.end.line;
      if (source.getTokens(block).some(multiline)) return null;

      const lineStart = source.text.lastIndexOf('\n', node.range[0]) + 1;
      const indent = source.text.slice(lineStart, node.range[0]);
      const inner = source.text.slice(block.range[0] + 1, block.range[1] - 1);
      const opening = /^[ \t]*\r?\n/.exec(inner);
      if (!/^[ \t]*$/.test(indent) || !opening) return null;
      const lines = inner.slice(opening[0].length).trimEnd().split(/\r?\n/);
      const from = /^[ \t]*/.exec(lines[0])![0];
      if (!from.startsWith(indent) || from.length === indent.length)
        return null;
      const unit = from.slice(indent.length);
      const body = lines
        .map((l) => (l.startsWith(from) ? indent + l.slice(from.length) : l))
        .join('\n');

      const test = node.test;
      let negated: string;
      const FLIP: Record<string, string> = {
        '===': '!==',
        '!==': '===',
        '==': '!=',
        '!=': '==',
      };
      if (test.type === 'UnaryExpression' && test.operator === '!')
        negated = source.getText(test.argument);
      else if (test.type === 'BinaryExpression' && FLIP[test.operator]) {
        const operator = source.getTokenAfter(
          test.left,
          (t) => t.value === test.operator,
        )!;
        negated =
          source.text.slice(test.range[0], operator.range[0]) +
          FLIP[test.operator] +
          source.text.slice(operator.range[1], test.range[1]);
      } else if (
        [
          'Identifier',
          'CallExpression',
          'MemberExpression',
          'Literal',
        ].includes(test.type)
      )
        negated = `!${source.getText(test)}`;
      else negated = `!(${source.getText(test)})`;

      return `if (${negated}) {\n${indent}${unit}continue;\n${indent}}\n\n${body}`;
    };

    const check = (body: Statement) => {
      if (body.type !== 'BlockStatement') return;
      const max = context.options[0]?.maximumStatements ?? 1;
      const last = body.body[body.body.length - 1];
      if (last?.type === 'IfStatement' && !last.alternate) {
        const inner = statements(last.consequent);
        const end = inner[inner.length - 1];
        if (inner.length > max && !EXITS.has(end.type)) {
          const replacement = rewrite(last, body);
          context.report({
            node: last,
            messageId: 'preferContinue',
            fix:
              replacement === null
                ? null
                : (fixer) => fixer.replaceText(last, replacement),
          });
          return;
        }
      }
      if (!(context.options[0]?.checkShortBodies ?? false) || max === 0) return;
      let index = body.body.length - 1;
      while (index >= 0 && !isGuard(body.body[index])) index--;
      const guard = body.body[index];
      if (!isGuard(guard)) return;
      let before = index - 1;
      while (body.body[before]?.type === 'EmptyStatement') before--;
      const previous = body.body[before];
      if (
        (guard.alternate && index !== body.body.length - 1) ||
        isGuard(previous)
      )
        return;
      const rest = guard.alternate
        ? statements(guard.alternate)
        : body.body.slice(index + 1).filter((s) => s.type !== 'EmptyStatement');
      if (rest.length > 0 && rest.length <= max)
        context.report({ node: guard, messageId: 'preferContinue' });
    };

    return {
      ForStatement: (n: TSESTree.ForStatement) => check(n.body),
      ForInStatement: (n: TSESTree.ForInStatement) => check(n.body),
      ForOfStatement: (n: TSESTree.ForOfStatement) => check(n.body),
      WhileStatement: (n: TSESTree.WhileStatement) => check(n.body),
      DoWhileStatement: (n: TSESTree.DoWhileStatement) => check(n.body),
    };
  },
});
