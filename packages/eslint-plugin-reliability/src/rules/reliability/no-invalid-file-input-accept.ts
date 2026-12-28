/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  unwrapTypeSyntax,
} from '@interlace/eslint-devkit';
import {
  isGlobalNamed,
  message,
  primitiveOf,
  followDeclaredConst,
} from '../../lib/static-values';

type MessageIds = 'invalid';
const NAME = 'no-invalid-file-input-accept';
const WILDCARDS = new Set(['audio/*', 'image/*', 'video/*']);
// @vocabulary MIME types browsers do not report, and the registered ones
const MISTAKES = new Map([
  ['application/x-rar-compressed', 'application/vnd.rar'],
  ['application/x-zip-compressed', 'application/zip'],
  ['image/jpg', 'image/jpeg'],
  ['image/svg', 'image/svg+xml'],
  ['image/x-icon', 'image/vnd.microsoft.icon'],
]);
// HTML allows a MIME type without parameters only.
const MIME = /^[\w!#$%&'*+.^`|~-]+\/[\w!#$%&'*+.^`|~-]+$/;
const EXTENSION = /^\.[^\s,/*${}]+$/;

/** Why one comma-separated entry matches no file. */
function problemWith(entry: string): string | undefined {
  if (entry === '') return 'empty entries are not allowed';
  if (entry.startsWith('.'))
    return EXTENSION.test(entry)
      ? undefined
      : `\`${entry}\` is not a file extension`;
  if (!entry.includes('/'))
    return `\`${entry}\` needs a leading dot or a MIME subtype`;
  const lower = entry.toLowerCase();
  if (lower.includes('*'))
    return WILDCARDS.has(lower)
      ? undefined
      : 'wildcards are only audio/*, image/* or video/*';
  if (!MIME.test(entry)) return `\`${entry}\` is not a MIME type`;
  const better = MISTAKES.get(lower);
  return better && `use \`${better}\` instead of \`${entry}\``;
}

export const noInvalidFileInputAccept = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      description: 'Disallow file input `accept` entries that match no file',
    },
    messages: {
      invalid: message(
        NAME,
        'Invalid accept value',
        'Invalid `accept`: {{reason}}',
        'Use extensions like `.png` or MIME types like `image/png`',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    function check(node: TSESTree.Node, value: unknown): void {
      if (typeof value !== 'string' || value === '') return;
      for (const entry of value.split(',')) {
        const reason = problemWith(entry.trim());
        if (reason === undefined) continue;
        context.report({ node, messageId: 'invalid', data: { reason } });
        return;
      }
    }

    function isFileInput(receiver: TSESTree.Node): boolean {
      const sc = context.sourceCode;
      const n = followDeclaredConst(unwrapTypeSyntax(receiver), sc);
      if (
        n.type !== AST_NODE_TYPES.CallExpression ||
        n.callee.type !== AST_NODE_TYPES.MemberExpression
      )
        return false;
      const argument = n.arguments[0];
      const text = argument && primitiveOf(argument, sc)?.value;
      if (typeof text !== 'string') return false;
      const method = propertyName(n.callee);
      // `accept` means nothing on other elements, so any `<input>` will do.
      if (method === 'createElement')
        return (
          text === 'input' && isGlobalNamed(n.callee.object, 'document', sc)
        );
      return (
        method === 'querySelector' &&
        /(^|[\s>+~])input\[type=["']?file["']?\]$/i.test(text)
      );
    }

    const attributeText = (
      attribute: TSESTree.JSXAttribute | undefined,
    ): unknown => {
      const value = attribute?.value;
      if (!value) return undefined;
      if (value.type === AST_NODE_TYPES.JSXExpressionContainer)
        return value.expression.type === AST_NODE_TYPES.JSXEmptyExpression
          ? undefined
          : primitiveOf(value.expression, context.sourceCode)?.value;
      // A bare element or fragment has no `value`.
      return (value as TSESTree.Literal).value;
    };

    /** The attribute that wins: none when a later spread may replace it. */
    const lastAttribute = (
      node: TSESTree.JSXOpeningElement,
      name: string,
    ): TSESTree.JSXAttribute | undefined => {
      for (let index = node.attributes.length - 1; index >= 0; index--) {
        const attribute = node.attributes[index]!;
        if (attribute.type === AST_NODE_TYPES.JSXSpreadAttribute)
          return undefined;
        if (attribute.name.name === name) return attribute;
      }
      return undefined;
    };

    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        // spelling: the intrinsic <input> element
        if (
          node.name.type !== AST_NODE_TYPES.JSXIdentifier ||
          node.name.name !== 'input'
        )
          return;
        const type = attributeText(lastAttribute(node, 'type'));
        if (typeof type !== 'string' || type.toLowerCase() !== 'file') return;
        const accept = lastAttribute(node, 'accept');
        if (!accept) return;
        if (!accept.value || accept.value.type === AST_NODE_TYPES.JSXElement)
          context.report({
            node: accept,
            messageId: 'invalid',
            data: { reason: 'it needs a string value' },
          });
        else check(accept, attributeText(accept));
      },
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        const left = node.left;
        if (
          node.operator === '=' &&
          left.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(left) === 'accept' &&
          isFileInput(left.object)
        )
          check(node.right, primitiveOf(node.right, context.sourceCode)?.value);
      },
    };
  },
});
