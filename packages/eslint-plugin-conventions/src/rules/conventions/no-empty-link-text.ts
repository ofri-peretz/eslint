/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * @fileoverview Disallow Markdown links whose label reads as nothing
 * @description `[](url)` and a link around an image with empty alt text have no
 * accessible name. Runs on `@eslint/markdown`.
 * Parity: unicorn/no-empty-link-text.
 */
import type { TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'emptyLinkText';

/** The mdast fields this rule reads. */
interface MarkdownNode {
  type: string;
  value?: string;
  alt?: string | null;
  children?: MarkdownNode[];
}

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-empty-link-text.md';

/** Raw HTML may name the link in ways Markdown cannot show. */
const hasHtml = (node: MarkdownNode): boolean =>
  node.type === 'html' || (node.children?.some(hasHtml) ?? false);

/**
 * Text and code are content when not blank, images when their alt is not, a
 * footnote marker always. `\s` covers the no-break space `&nbsp;` decodes to.
 */
function hasText(node: MarkdownNode): boolean {
  if (node.type === 'footnoteReference') return true;
  if (node.children) return node.children.some(hasText);
  return /\S/.test(node.value ?? node.alt ?? '');
}

export const noEmptyLinkText = createRule<[], MessageIds>({
  name: 'no-empty-link-text',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: { url: DOCS, description: 'Disallow empty link text in Markdown' },
    messages: {
      emptyLinkText: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Empty link text',
        description: 'This link has no text a reader or screen reader can use',
        severity: 'MEDIUM',
        fix: 'Write what the link leads to, or give its image alt text',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context) {
    const check = (node: unknown): void => {
      const link = node as MarkdownNode;
      if (hasHtml(link) || hasText(link)) return;
      context.report({
        node: node as TSESTree.Node,
        messageId: 'emptyLinkText',
      });
    };
    return { link: check, linkReference: check };
  },
});
