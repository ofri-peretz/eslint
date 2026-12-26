import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'literal';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/prefer-object-literal.md';

export const preferObjectLiteral = createRule<RuleOptions, MessageIds>({
  name: 'prefer-object-literal',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'An object is built in one literal, not by assigning its properties right after `= {}`',
    },
    messages: {
      literal: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Object built property by property',
        description:
          '`{{name}}` is created empty and filled by the next statement',
        severity: 'LOW',
        fix: 'Put the property in the object literal',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const scan = (body: TSESTree.Node[]) => {
      const sc = context.sourceCode;
      body.forEach((stmt, i) => {
        if (
          stmt.type !== 'VariableDeclaration' ||
          stmt.declarations.length !== 1
        )
          return;
        const { id, init } = stmt.declarations[0];
        const next = body[i + 1];
        if (id.type !== 'Identifier' || init?.type !== 'ObjectExpression')
          return;
        if (next?.type !== 'ExpressionStatement') return;
        const a = next.expression;
        if (a.type !== 'AssignmentExpression' || a.operator !== '=') return;
        if (
          a.left.type !== 'MemberExpression' ||
          a.left.object.type !== 'Identifier'
        )
          return;
        if (a.left.object.name !== id.name) return;
        // `{ __proto__: x }` sets the prototype; the assignment may not.
        const key = a.left.property;
        if (
          (key.type === 'Identifier' && key.name === '__proto__') ||
          (key.type === 'Literal' && key.value === '__proto__')
        )
          return;
        // `o.a = o.b` or a call on `o` needs `o` to exist first.
        if (sc.getTokens(a.right).some((t) => t.value === id.name)) return;
        context.report({
          node: stmt,
          messageId: 'literal',
          data: { name: id.name },
        });
      });
    };
    return {
      Program: (n: TSESTree.Program) => scan(n.body),
      BlockStatement: (n: TSESTree.BlockStatement) => scan(n.body),
    };
  },
});
