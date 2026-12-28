import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'inline' | 'separate';
type RuleOptions = [{ functions?: Style; classes?: Style }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/default-export-style.md';

type Style = 'inline' | 'separate' | 'ignore';

export const defaultExportStyle = createRule<RuleOptions, MessageIds>({
  name: 'default-export-style',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Default exported functions and classes use one declaration style',
    },
    messages: {
      inline: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Declaration exported by a separate statement',
        description: 'Declaration exported by a separate statement',
        severity: 'LOW',
        fix: 'Write export default on the declaration of {{name}}',
        documentationLink: DOCS,
      }),
      separate: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Declaration exported inline',
        description: 'Declaration exported inline',
        severity: 'LOW',
        fix: 'Declare {{name}} first, then export default {{name}}',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          functions: { type: 'string', enum: ['inline', 'separate', 'ignore'] },
          classes: { type: 'string', enum: ['inline', 'separate', 'ignore'] },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const styleFor = (kind: 'functions' | 'classes') =>
      context.options[0]?.[kind] ?? 'inline';

    // The kind of the function or class `statement` declares as `name`.
    const declares = (statement: TSESTree.Node, name: string) => {
      if (statement.type === 'FunctionDeclaration')
        return statement.id?.name === name ? 'functions' : null;
      if (statement.type === 'ClassDeclaration')
        return statement.id?.name === name ? 'classes' : null;
      if (statement.type !== 'VariableDeclaration') return null;
      const [{ id, init }, second] = statement.declarations;
      // `let`, a shared statement or a type annotation cannot be inlined.
      if (statement.kind !== 'const' || second || id.type !== 'Identifier')
        return null;
      if (id.name !== name || id.typeAnnotation) return null;
      return init?.type === 'ArrowFunctionExpression' ||
        init?.type === 'FunctionExpression'
        ? 'functions'
        : null;
    };

    return {
      ExportDefaultDeclaration(node: TSESTree.ExportDefaultDeclaration) {
        const { declaration } = node;
        if (declaration.type === 'Identifier') {
          const { body } = node.parent as TSESTree.Program;
          const previous = body[body.indexOf(node) - 1];
          if (!previous) return;
          const kind = declares(previous, declaration.name);
          if (kind === null || styleFor(kind) !== 'inline') return;
          const variable =
            context.sourceCode.getDeclaredVariables(previous)[0]!;
          // `export default x` copies the value; a declaration stays live.
          if (variable.references.some((ref) => ref.isWrite() && !ref.init))
            return;
          context.report({
            node,
            messageId: 'inline',
            data: { name: declaration.name },
          });
          return;
        }
        if (
          declaration.type !== 'FunctionDeclaration' &&
          declaration.type !== 'ClassDeclaration'
        )
          return;
        const kind =
          declaration.type === 'ClassDeclaration' ? 'classes' : 'functions';
        if (!declaration.id || styleFor(kind) !== 'separate') return;
        context.report({
          node,
          messageId: 'separate',
          data: { name: declaration.id.name },
        });
      },
    };
  },
});
