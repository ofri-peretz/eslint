/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: require-to-fixed-digits
 * `n.toFixed()` with no argument rounds to zero decimal places. That reads like
 * "format the number as it is", so a missing `2` in money or percentage code
 * goes unnoticed. Reported: a `.toFixed()` call with no arguments. The fix
 * writes the default out, `.toFixed(0)`, so the intent is explicit. Skipped: a
 * value built by `new`, or one the imports prove is a big.js, bignumber.js or
 * decimal.js number, where no argument means "every decimal place".
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  propertyName,
  resolveModuleBinding,
  unwrapTypeSyntax,
  variableOf,
} from '@interlace/eslint-devkit';

type MessageIds = 'missingDigits';
type RuleOptions = [];

// @vocabulary npm decimal libraries whose `toFixed()` keeps every decimal place
const DECIMAL_MODULES = new Set([
  'big.js',
  'bignumber.js',
  'decimal.js',
  'decimal.js-light',
]);

export const requireToFixedDigits = createRule<RuleOptions, MessageIds>({
  name: 'require-to-fixed-digits',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    fixable: 'code',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-to-fixed-digits.md',
      description:
        'Require the digits argument of `Number#toFixed()`, so rounding to an integer is a visible choice',
    },
    messages: {
      missingDigits: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'toFixed() without digits',
        description:
          '`.toFixed()` with no argument rounds to 0 decimal places, which is easy to miss',
        severity: 'LOW',
        fix: 'Pass the number of digits, for example `.toFixed(2)`, or `.toFixed(0)` to keep integer rounding',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/require-to-fixed-digits.md',
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const fromDecimalLibrary = (node: TSESTree.Node): boolean =>
      DECIMAL_MODULES.has(
        resolveModuleBinding(node, context.sourceCode.getScope(node))?.module ??
          '',
      );

    /** `BigNumber(x)`, a `const` holding one or `new`, or a `: Big` annotation. */
    function isDecimal(node: TSESTree.Node): boolean {
      const e = unwrapTypeSyntax(node);
      if (
        e.type === AST_NODE_TYPES.CallExpression ||
        e.type === AST_NODE_TYPES.NewExpression
      )
        // `resolveModuleBinding` does not follow `BigNumber(x).toNumber()`.
        return fromDecimalLibrary(e.callee);
      if (e.type !== AST_NODE_TYPES.Identifier) return false;
      const def = variableOf(e, context.sourceCode)?.defs[0];
      const name = def?.name;
      const type =
        name?.type === AST_NODE_TYPES.Identifier
          ? name.typeAnnotation?.typeAnnotation
          : undefined;
      if (type)
        return (
          type.type === AST_NODE_TYPES.TSTypeReference &&
          fromDecimalLibrary(type.typeName)
        );
      return (
        def?.type === 'Variable' &&
        def.parent.kind === 'const' &&
        !!def.node.init &&
        def.node.id.type === AST_NODE_TYPES.Identifier &&
        isDecimal(def.node.init)
      );
    }

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        if (
          node.optional ||
          node.arguments.length > 0 ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'toFixed' ||
          // `new Big(x).toFixed()` is a decimal library whose default differs.
          callee.object.type === AST_NODE_TYPES.NewExpression ||
          isDecimal(callee.object)
        )
          return;
        const closing = context.sourceCode.getLastToken(node)!;
        context.report({
          node: callee.property,
          messageId: 'missingDigits',
          fix: (fixer) => fixer.insertTextBefore(closing, '0'),
        });
      },
    };
  },
});
