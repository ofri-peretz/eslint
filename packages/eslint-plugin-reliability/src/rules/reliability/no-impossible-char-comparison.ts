/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-impossible-char-comparison
 * `str[0]`, `str.at(i)` and `str.charAt(i)` give one UTF-16 code unit (or an
 * empty string / `undefined` past the end), so comparing the result to a
 * string of two or more characters with `===` is always false, and with `!==`
 * always true. Only receivers that are provably strings are checked: a string
 * or template literal, a `const` bound to one, or `String(...)`.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  followConst,
  formatLLMMessage,
  isGlobalReference,
  MessageIcons,
  propertyName,
  staticString,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';

type MessageIds = 'impossibleCharComparison';
type RuleOptions = [];

const EQUALITY = new Set(['==', '===', '!=', '!==']);

export const noImpossibleCharComparison = createRule<RuleOptions, MessageIds>({
  name: 'no-impossible-char-comparison',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-impossible-char-comparison.md',
      description:
        'Disallow comparing a single character of a string to a longer string',
    },
    messages: {
      impossibleCharComparison: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Impossible character comparison',
        description:
          'A single character can never equal `{{text}}`, so this comparison is always {{result}}',
        severity: 'MEDIUM',
        fix: 'Compare against one character, or compare a slice such as `str.slice(0, n)`',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-impossible-char-comparison.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const sc = () => context.sourceCode;

    /** The string a node always evaluates to, or undefined. */
    function staticText(node: TSESTree.Node): string | undefined {
      return staticString(followConst(node, sc())) ?? undefined;
    }

    /** Is this expression a string by construction? */
    function isString(node: TSESTree.Node): boolean {
      const e = followConst(node, sc());
      return (
        staticString(e) !== null ||
        e.type === AST_NODE_TYPES.TemplateLiteral ||
        (e.type === AST_NODE_TYPES.CallExpression &&
          e.callee.type === AST_NODE_TYPES.Identifier &&
          e.callee.name === 'String' &&
          isGlobalReference(e.callee, sc()))
      );
    }

    function isIndex(node: TSESTree.Node): boolean {
      const e = unwrapTypeSyntax(node);
      return (
        e.type === AST_NODE_TYPES.Literal &&
        typeof e.value === 'number' && // spelling: an index literal
        Number.isSafeInteger(e.value) &&
        e.value >= 0
      );
    }

    /** `s[0]`, `s.at(i)`, `s.charAt(i)` on a proven string. */
    function isSingleCharacter(node: TSESTree.Node): boolean {
      const e = unwrapTypeSyntax(node);
      if (e.type === AST_NODE_TYPES.MemberExpression)
        return (
          e.computed && !e.optional && isIndex(e.property) && isString(e.object)
        );
      if (
        e.type === AST_NODE_TYPES.CallExpression &&
        !e.optional &&
        e.arguments.length <= 1 &&
        e.callee.type === AST_NODE_TYPES.MemberExpression &&
        !e.callee.optional
      ) {
        const method = propertyName(e.callee);
        return (
          (method === 'at' || method === 'charAt') && isString(e.callee.object)
        );
      }
      return false;
    }

    return {
      BinaryExpression(node: TSESTree.BinaryExpression) {
        if (!EQUALITY.has(node.operator)) return;
        for (const [access, other] of [
          [node.left, node.right],
          [node.right, node.left],
        ] as const) {
          const text = staticText(other);
          if (
            text === undefined ||
            text.length < 2 ||
            !isSingleCharacter(access)
          )
            continue;
          context.report({
            node,
            messageId: 'impossibleCharComparison',
            data: {
              text: JSON.stringify(text),
              result: node.operator.startsWith('!') ? 'true' : 'false',
            },
          });
          return;
        }
      },
    };
  },
});
