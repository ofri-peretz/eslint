/**
 * Copyright (c) 2026 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */
/**
 * ESLint Rule: no-incorrect-template-string-interpolation.
 * `{name}` inside a template literal, where `name` is in scope, is a placeholder
 * that lost its `$`. A `{name}` that is not in scope is left alone: that is a URI
 * template, an ICU message or a format string. `$name}` has no such reading, so
 * it lost its `{` whether or not the name is in scope.
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  objectKeyName,
} from '@interlace/eslint-devkit';

type MessageIds = 'missingDollar' | 'missingOpeningBrace' | 'suggest';
type RuleOptions = [];
const DOC =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-reliability/docs/rules/no-incorrect-template-string-interpolation.md';

const PATH = String.raw`[$A-Z_a-z][\w$]*(?:\.[$A-Z_a-z][\w$]*)*`;
const PATTERNS = [
  [
    'missingDollar',
    new RegExp(String.raw`(?<![$\\])(?<!\{)(?<!\\u)\{(${PATH})\}(?!\})`, 'g'),
  ],
  [
    'missingOpeningBrace',
    new RegExp(String.raw`(?<!\\)(?<!\{)\$(${PATH})\}(?!\})`, 'g'),
  ],
] as const;
/** `import {a}`, `export {a}`, `const {a}`: generated source, not interpolation. */
const BINDING_LINE = /^\s*(?:import|export|const|let|var)\b[^;={}]*$/;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;
const VALUE_WORDS = new Set(['false', 'null', 'this', 'true']);
const RESERVED = new Set(
  'await break case catch class const continue debugger default delete do else enum export extends finally for function if implements in instanceof interface let package private protected public return static switch throw try typeof var void while with yield'.split(
    ' ',
  ),
);

/** What kind of body surrounds the node: it decides `super`, `new.target`, `arguments`. */
function bodyKind(
  node: TSESTree.Node,
): 'class-initializer' | 'method' | 'function' | 'module' {
  for (
    let child = node, parent = node.parent;
    parent;
    child = parent, parent = parent.parent
  ) {
    if (parent.type === AST_NODE_TYPES.StaticBlock) return 'class-initializer';
    if (
      (parent.type === AST_NODE_TYPES.PropertyDefinition ||
        parent.type === AST_NODE_TYPES.AccessorProperty) &&
      parent.value === child
    ) {
      return 'class-initializer';
    }
    if (parent.type === AST_NODE_TYPES.FunctionDeclaration) return 'function';
    if (parent.type === AST_NODE_TYPES.FunctionExpression) {
      const owner = parent.parent;
      const isMethod =
        owner.type === AST_NODE_TYPES.MethodDefinition ||
        (owner.type === AST_NODE_TYPES.Property &&
          (owner.method || owner.kind !== 'init'));
      return isMethod ? 'method' : 'function';
    }
  }
  return 'module';
}

export const noIncorrectTemplateStringInterpolation = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-incorrect-template-string-interpolation',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    hasSuggestions: true,
    docs: {
      url: DOC,
      description:
        'Disallow a template placeholder that is missing its `$` or `{`',
    },
    messages: {
      missingDollar: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Placeholder without `$`',
        description:
          '`{ {{path}} }` is printed as text although `{{root}}` is in scope',
        severity: 'MEDIUM',
        fix: 'Add `$` before the opening brace',
        documentationLink: DOC,
      }),
      missingOpeningBrace: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Placeholder without `{`',
        description:
          'The placeholder `{{path}}` has a `$` but no `{`, so it is printed as text',
        severity: 'MEDIUM',
        fix: 'Add `{` after the `$`',
        documentationLink: DOC,
      }),
      suggest: 'Make it an interpolation',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const isDeclared = (name: string, node: TSESTree.Node) => {
      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(node);
        scope;
        scope = scope.upper
      ) {
        if (scope.set.has(name)) return true;
      }
      return false;
    };

    const isValue = (
      path: string,
      node: TSESTree.TemplateLiteral,
      lostBrace: boolean,
    ): boolean => {
      const [root, member] = path.split('.') as [string, string | undefined];
      if (VALUE_WORDS.has(root)) return true;
      if (root === 'arguments') {
        const kind = bodyKind(node);
        return kind === 'method' || kind === 'function';
      }
      // `import.meta` arrived in ES2020 and exists only in modules.
      if (root === 'import') {
        const edition = Number(context.languageOptions.ecmaVersion);
        return (
          member === 'meta' &&
          context.sourceCode.ast.sourceType === 'module' &&
          !(edition < 2020)
        );
      }
      if (root === 'new')
        return member === 'target' && bodyKind(node) !== 'module';
      if (root === 'super') {
        const kind = bodyKind(node);
        return (
          member !== undefined &&
          (kind === 'method' || kind === 'class-initializer')
        );
      }
      return !RESERVED.has(root) && (lostBrace || isDeclared(root, node));
    };

    /** `format(`Hi {name}`, { name })`: the callee fills the braces itself. */
    const isFilledByCallee = (node: TSESTree.TemplateLiteral, root: string) =>
      node.parent.type === AST_NODE_TYPES.CallExpression &&
      node.parent.arguments.some(
        (argument) =>
          argument.type === AST_NODE_TYPES.ObjectExpression &&
          argument.properties.some(
            (property) =>
              property.type === AST_NODE_TYPES.Property &&
              objectKeyName(property) === root,
          ),
      );

    return {
      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (node.parent.type === AST_NODE_TYPES.TaggedTemplateExpression)
          return;
        const { sourceCode } = context;
        // The template's text with every `${…}` blanked, so a comment can span them.
        const start = node.range[0];
        const text = node.quasis.reduce((masked, quasi) => {
          const offset = quasi.range[0] + 1 - start;
          return masked.padEnd(offset, ' ') + quasi.value.raw;
        }, '');
        const comments = [...text.matchAll(BLOCK_COMMENT)];

        for (const quasi of node.quasis) {
          const { raw } = quasi.value;
          const rawStart = quasi.range[0] + 1;
          for (const [messageId, pattern] of PATTERNS) {
            for (const match of raw.matchAll(pattern)) {
              const [found, path] = match as unknown as [string, string];
              const index = match.index;
              const position = rawStart + index - start;
              if (
                comments.some(
                  (c) =>
                    position >= c.index && position < c.index + c[0].length,
                )
              )
                continue;
              const lineStart = raw.lastIndexOf('\n', index) + 1;
              if (
                messageId === 'missingDollar' &&
                BINDING_LINE.test(raw.slice(lineStart, index))
              )
                continue;
              const root = path.split('.')[0] as string;
              if (
                !isValue(path, node, messageId === 'missingOpeningBrace') ||
                isFilledByCallee(node, root)
              )
                continue;

              const range: TSESTree.Range = [
                rawStart + index,
                rawStart + index + found.length,
              ];
              context.report({
                loc: {
                  start: sourceCode.getLocFromIndex(range[0]),
                  end: sourceCode.getLocFromIndex(range[1]),
                },
                messageId,
                data: { path, root },
                suggest: [
                  {
                    messageId: 'suggest',
                    fix: (fixer) =>
                      fixer.replaceTextRange(range, `\${${path}}`),
                  },
                ],
              });
            }
          }
        }
      },
    };
  },
});
