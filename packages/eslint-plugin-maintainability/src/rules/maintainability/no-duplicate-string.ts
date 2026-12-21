/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-duplicate-string
 * The same string literal (10+ characters, with a separator) used threshold times (default 3).
 * Test and example files are skipped: titles, fixtures and messages repeat there on purpose.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  isTestFilePath,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'duplicateString';
type RuleOptions = [
  {
    threshold?: number;
    ignoreStrings?: string;
    ignoreTestFiles?: boolean;
  }?,
];

const MIN_LENGTH = 10;
const MIME = /^\w+\/[-+.\w]+$/;
/** What the devkit's test predicate leaves out: a bare `test.js`, and demo directories. */
const TEST_OR_DEMO =
  /(?:^|[\\/])(?:tests?\.[cm]?[jt]sx?$|(?:examples?|samples?)[\\/])/;

/** Matched below the working directory, so where the repo is checked out does not count. */
const isTestOrDemoFile = (filename: string, cwd: string): boolean =>
  isTestFilePath(filename) ||
  TEST_OR_DEMO.test(
    cwd && filename.startsWith(cwd) ? filename.slice(cwd.length) : filename,
  );

/** Literals whose position makes a constant pointless: module specifiers, keys, JSX props, types. */
const isIgnoredPosition = (node: TSESTree.Literal): boolean => {
  const parent = node.parent;
  switch (parent?.type) {
    case AST_NODE_TYPES.ImportDeclaration:
    case AST_NODE_TYPES.ExportAllDeclaration:
    case AST_NODE_TYPES.ExportNamedDeclaration:
    case AST_NODE_TYPES.ImportExpression:
    case AST_NODE_TYPES.JSXAttribute:
    case AST_NODE_TYPES.TSLiteralType:
    case AST_NODE_TYPES.TSModuleDeclaration:
    case AST_NODE_TYPES.TSExternalModuleReference:
      return true;
    case AST_NODE_TYPES.ExpressionStatement:
      return 'directive' in parent && !!parent.directive;
    case AST_NODE_TYPES.Property:
    case AST_NODE_TYPES.PropertyDefinition:
    case AST_NODE_TYPES.MethodDefinition:
    case AST_NODE_TYPES.TSPropertySignature:
      return parent.key === node && !parent.computed;
    case AST_NODE_TYPES.MemberExpression:
      return parent.property === node;
    case AST_NODE_TYPES.CallExpression:
      return (
        parent.callee.type === AST_NODE_TYPES.Identifier &&
        parent.callee.name === 'require'
      );
    default:
      return false;
  }
};

export const noDuplicateString = createRule<RuleOptions, MessageIds>({
  name: 'no-duplicate-string',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'suggestion',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-duplicate-string.md',
      description:
        'Disallow the same long string literal repeated across a file',
    },
    messages: {
      duplicateString: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'duplicated string literal',
        description:
          'This string literal is repeated at least the threshold number of times in the file',
        severity: 'LOW',
        fix: 'Define a constant for the string and use it everywhere',
        documentationLink:
          'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-maintainability/docs/rules/no-duplicate-string.md',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          threshold: { type: 'integer', minimum: 2 },
          ignoreStrings: { type: 'string' },
          ignoreTestFiles: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      threshold: 3,
      ignoreStrings: 'application/json',
      ignoreTestFiles: true,
    },
  ],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let seen = new Map<string, TSESTree.Literal[]>();
    return {
      before() {
        if (
          (context.options[0]?.ignoreTestFiles ?? true) &&
          isTestOrDemoFile(context.filename, context.cwd)
        )
          return false;
        return undefined;
      },
      Program() {
        seen = new Map();
      },
      Literal(node: TSESTree.Literal) {
        const value = node.value;
        if (typeof value !== 'string' || isIgnoredPosition(node)) return;
        const text = value.trim();
        // No separator (stringstring, identifiers) or too short: a constant adds nothing.
        if (text.length < MIN_LENGTH || /^\w*$/.test(text) || MIME.test(text))
          return;
        const list = seen.get(value) ?? [];
        list.push(node);
        seen.set(value, list);
      },
      'Program:exit'() {
        const options = context.options[0];
        const threshold = options?.threshold ?? 3;
        const ignored = new Set(
          (options?.ignoreStrings ?? 'application/json')
            .split(',')
            .map((s) => s.trim()),
        );
        for (const [value, nodes] of seen)
          if (nodes.length >= threshold && !ignored.has(value))
            context.report({ node: nodes[0], messageId: 'duplicateString' });
      },
    };
  },
});
