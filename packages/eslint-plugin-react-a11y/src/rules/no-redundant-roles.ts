/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-redundant-roles
 * Enforce that explicit roles don't repeat implicit roles
 *
 * @see https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/main/docs/rules/no-redundant-roles.md
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import { createRule } from '@interlace/eslint-devkit';
import {
  findAttribute,
  inputImplicitRole,
  staticAttributeValue,
} from '../utils/jsx-static';

type MessageIds = 'redundantRole';

export interface Options {
  nav?: string[];
  ol?: string[];
  ul?: string[];
  button?: string[];
  img?: string[];
  [key: string]: string[] | undefined;
}

export type RuleOptions = [Options?];

const DEFAULT_ROLE_EXCEPTIONS: Options = {
  nav: ['navigation'],
  button: ['button'],
  body: ['document'],
  img: ['img'],
};

const IMPLICIT_ROLES: Record<string, string> = {
  article: 'article',
  aside: 'complementary',
  body: 'document',
  button: 'button',
  datalist: 'listbox',
  details: 'group',
  dialog: 'dialog',
  figure: 'figure',
  form: 'form',
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
  hr: 'separator',
  img: 'img',
  li: 'listitem',
  link: 'link',
  main: 'main',
  menu: 'list',
  nav: 'navigation',
  ol: 'list',
  option: 'option',
  progress: 'progressbar',
  section: 'region',
  summary: 'button',
  table: 'table',
  tbody: 'rowgroup',
  textarea: 'textbox',
  tfoot: 'rowgroup',
  thead: 'rowgroup',
  tr: 'row',
  ul: 'list',
};

export const noRedundantRoles = createRule<RuleOptions, MessageIds>({
  name: 'no-redundant-roles',
  meta: {
    interop: {
      runtimes: ['eslint', 'oxlint'],
      nativeEquivalent: 'jsx_a11y/no-redundant-roles',
    },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-react-a11y/docs/rules/no-redundant-roles.md',
      description: "Enforce that explicit roles don't repeat implicit roles",
      wcag: 'WCAG 4.1.1',
    },
    messages: {
      redundantRole: formatLLMMessage({
        icon: MessageIcons.ACCESSIBILITY,
        issueName: 'Redundant Role',
        description: 'Role "{{role}}" is redundant for <{{element}}>',
        severity: 'MEDIUM',
        fix: 'Remove the redundant role attribute',
        documentationLink:
          'https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/main/docs/rules/no-redundant-roles.md',
      }),
    },
    schema: [
      {
        type: 'object',
        additionalProperties: {
          type: 'array',
          items: { type: 'string' },
        },
      },
    ],
  },
  defaultOptions: [DEFAULT_ROLE_EXCEPTIONS],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let options: Options;
    return {
      before() {
        [options = ({} as Options)] = currentOptions();
      },
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        if (node.name.type !== 'JSXIdentifier') return;

        const element = node.name.name;
        // `a`/`area` are links only with `href`; an `input`'s role follows
        // its `type` (HTML-AAM).
        const implicitRole =
          element === 'a' || element === 'area'
            ? findAttribute(node, 'href')
              ? 'link'
              : ''
            : element === 'input'
              ? inputImplicitRole(node)
              : IMPLICIT_ROLES[element];

        if (!implicitRole) return;

        const roleAttr = node.attributes.find(
          (
            attr: TSESTree.JSXAttribute | TSESTree.JSXSpreadAttribute,
          ): attr is TSESTree.JSXAttribute =>
            attr.type === 'JSXAttribute' &&
            attr.name.type === 'JSXIdentifier' &&
            attr.name.name === 'role',
        );

        if (!roleAttr) return;
        // Every static spelling of the role; a dynamic one is unknown.
        const roleValue = staticAttributeValue(roleAttr);
        if (roleValue === null) return;

        // Some elements carry an explicit role by house style — `nav` with
        // `role="navigation"` is the classic — so a project can name the
        // redundancies it accepts, per element.
        const opts: Options = options || ({} as Options);
        const allowedRoles: string[] = opts[element as keyof Options] || [];
        if (allowedRoles.includes(roleValue)) return;

        if (roleValue === implicitRole) {
          context.report({
            node: roleAttr,
            messageId: 'redundantRole',
            data: {
              role: roleValue,
              element,
            },
          });
        }
      },
    };
  },
});
