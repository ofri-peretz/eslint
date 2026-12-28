import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'style';
type RuleOptions = [Partial<Record<Role, Style>>?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-function-style.md';

type Role =
  | 'namedFunctions'
  | 'namedExports'
  | 'defaultExport'
  | 'callbacks'
  | 'objectProperties';
type Style =
  | 'declaration'
  | 'function-expression'
  | 'arrow-function'
  | 'method'
  | 'ignore';
type FunctionNode =
  | TSESTree.FunctionDeclaration
  | TSESTree.FunctionExpression
  | TSESTree.ArrowFunctionExpression;

const roleOf = (node: FunctionNode): Role | null => {
  const { parent } = node;
  if (parent.type === 'ExportDefaultDeclaration') return 'defaultExport';
  if (parent.type === 'ExportNamedDeclaration') return 'namedExports';
  if (parent.type === 'VariableDeclarator')
    return parent.parent.parent.type === 'ExportNamedDeclaration'
      ? 'namedExports'
      : 'namedFunctions';
  if (parent.type === 'CallExpression' || parent.type === 'NewExpression')
    // An IIFE has no role: it is the callee, not an argument.
    return parent.callee === node ? null : 'callbacks';
  if (parent.type === 'Property')
    return parent.kind === 'init' ? 'objectProperties' : null;
  return node.type === 'FunctionDeclaration' ? 'namedFunctions' : null;
};

const styleOf = (node: FunctionNode): Style => {
  if (node.type === 'FunctionDeclaration') return 'declaration';
  if (node.type === 'ArrowFunctionExpression') return 'arrow-function';
  return node.parent.type === 'Property' && node.parent.method
    ? 'method'
    : 'function-expression';
};

export const consistentFunctionStyle = createRule<RuleOptions, MessageIds>({
  name: 'consistent-function-style',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Functions use one syntax per role',
    },
    messages: {
      style: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Function written in another style',
        description: 'Function written in another style',
        severity: 'LOW',
        fix: 'Write this {{role}} as: {{expected}}',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          namedFunctions: {
            type: 'string',
            enum: [
              'declaration',
              'function-expression',
              'arrow-function',
              'ignore',
            ],
          },
          namedExports: {
            type: 'string',
            enum: [
              'declaration',
              'function-expression',
              'arrow-function',
              'ignore',
            ],
          },
          defaultExport: {
            type: 'string',
            enum: [
              'declaration',
              'function-expression',
              'arrow-function',
              'ignore',
            ],
          },
          callbacks: {
            type: 'string',
            enum: ['function-expression', 'arrow-function', 'ignore'],
          },
          objectProperties: {
            type: 'string',
            enum: ['method', 'function-expression', 'arrow-function', 'ignore'],
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    // Rewriting would change what the function means, or lose its type.
    const mustStay = (node: FunctionNode, expected: Style) => {
      const { sourceCode } = context;
      const arrow = node.type === 'ArrowFunctionExpression';
      if (arrow || expected === 'arrow-function') {
        const tokens = sourceCode.getTokens(node);
        const ownBinding = tokens.some(
          (token, i) =>
            ['this', 'super', 'arguments'].includes(token.value) ||
            (token.value === 'new' && tokens[i + 1]?.value === '.'),
        );
        if (ownBinding || (!arrow && node.generator)) return true;
      }
      const returns = node.returnType?.typeAnnotation;
      if (returns?.type === 'TSTypePredicate' && returns.asserts) return true;
      if (node.type === 'FunctionDeclaration') {
        const statement =
          node.parent.type === 'Program' ||
          node.parent.type === 'BlockStatement'
            ? node
            : node.parent;
        // A switch case has no `body`; there `indexOf` finds nothing.
        const siblings = [(statement.parent as TSESTree.Program).body].flat();
        const before = siblings[siblings.indexOf(statement as never) - 1];
        // The implementation of an overloaded function.
        return (
          before !== undefined &&
          ('declaration' in before ? before.declaration : before)?.type ===
            'TSDeclareFunction'
        );
      }
      if (node.parent.type !== 'VariableDeclarator') return false;
      return (
        expected === 'declaration' &&
        (node.parent.id.typeAnnotation !== undefined ||
          sourceCode
            .getDeclaredVariables(node.parent)[0]!
            .references.some((ref) => ref.isWrite() && !ref.init))
      );
    };

    const check = (node: FunctionNode) => {
      const role = roleOf(node);
      if (role === null) return;
      const expected =
        context.options[0]?.[role] ??
        (role === 'namedFunctions' ? 'declaration' : 'ignore');
      if (expected === 'ignore' || expected === styleOf(node)) return;
      if (mustStay(node, expected)) return;
      context.report({
        node,
        messageId: 'style',
        data: { role, expected },
      });
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
