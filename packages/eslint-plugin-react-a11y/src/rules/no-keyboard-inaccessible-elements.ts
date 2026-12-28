/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-keyboard-inaccessible-elements
 * Detects clickable divs without keyboard support
 *
 * @see https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import { findAttribute, staticAttributeValue } from '../utils/jsx-static';

type MessageIds =
  | 'keyboardInaccessible'
  | 'addTabIndex'
  | 'addAriaRole'
  | 'useButton';

export interface Options {
  /** Ignore in test files. Default: true */
  ignoreInTests?: boolean;

  /** Elements to check. Default: ['div', 'span'] */
  checkElements?: string[];
}

type RuleOptions = [Options?];

/**
 * Check if element has keyboard support
 */
function hasKeyboardSupport(node: TSESTree.JSXOpeningElement): boolean {
  // Check for tabIndex
  const hasTabIndex = node.attributes.some(
    (attr: TSESTree.JSXAttribute | TSESTree.JSXSpreadAttribute) =>
      attr.type === 'JSXAttribute' &&
      attr.name.type === 'JSXIdentifier' &&
      attr.name.name === 'tabIndex',
  );

  // A role never makes an element focusable (WAI-ARIA 1.2); only role
  // presentation/none opts the element out of being a control at all.
  const role = staticAttributeValue(findAttribute(node, 'role'))?.trim();
  const optedOut = role === 'presentation' || role === 'none';

  // Check for onClick handler (indicates it should be keyboard accessible)
  const hasOnClick = node.attributes.some(
    (attr: TSESTree.JSXAttribute | TSESTree.JSXSpreadAttribute) =>
      attr.type === 'JSXAttribute' &&
      attr.name.type === 'JSXIdentifier' &&
      (attr.name.name === 'onClick' || attr.name.name === 'onclick'),
  );

  // If it has onClick but no keyboard support, it's a problem
  if (hasOnClick && !hasTabIndex && !optedOut) {
    return false;
  }

  return true;
}

export const noKeyboardInaccessibleElements = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-keyboard-inaccessible-elements',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-keyboard-inaccessible-elements.md',
      description: 'Detects clickable divs without keyboard support',
      wcag: 'WCAG 2.1.1',
    },
    hasSuggestions: true,
    messages: {
      keyboardInaccessible: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Keyboard inaccessible element',
        description: 'Clickable {{element}} missing keyboard support',
        severity: 'MEDIUM',
        fix: 'Add tabIndex and ARIA role or use button element',
        documentationLink:
          'https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html',
      }),
      addTabIndex: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Add tabIndex',
        description: 'Add tabIndex for keyboard navigation',
        severity: 'LOW',
        fix: 'tabIndex={0}',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/tabindex',
      }),
      addAriaRole: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Add ARIA Role',
        description: 'Add role for screen readers',
        severity: 'LOW',
        fix: 'role="button"',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/button_role',
      }),
      useButton: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use button Element',
        description: 'Use button element instead of div',
        severity: 'LOW',
        fix: '<button onClick={...}>Content</button>',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignoreInTests: {
            type: 'boolean',
            default: true,
          },
          checkElements: {
            type: 'array',
            items: { type: 'string' },
            default: ['div', 'span'],
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignoreInTests: true,
      checkElements: ['div', 'span'],
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let ignoreInTests: boolean;
    let checkElements: string[];

    /**
     * Check JSX elements
     */
    function checkJSXElement(node: TSESTree.JSXOpeningElement) {
      if (node.name.type !== 'JSXIdentifier') {
        return;
      }

      const elementName = node.name.name;

      if (!checkElements.includes(elementName)) {
        return;
      }

      if (!hasKeyboardSupport(node)) {
        context.report({
          node,
          messageId: 'keyboardInaccessible',
          data: {
            element: elementName,
          },
          suggest: [
            { messageId: 'addTabIndex', fix: () => null },
            { messageId: 'addAriaRole', fix: () => null },
            { messageId: 'useButton', fix: () => null },
          ],
        });
      }
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        ({ ignoreInTests = true, checkElements = ['div', 'span'] } =
          options || {});

        const filename = context.filename;
        const isTestFile =
          ignoreInTests && /\.(test|spec)\.[cm]?[jt]sx?$/.test(filename);

        if (isTestFile) {
          return false;
        }
        return true;
      },
      JSXOpeningElement: checkJSXElement,
    };
  },
});
