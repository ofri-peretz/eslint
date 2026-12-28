import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'guard' | 'fallback';
type RuleOptions = [('guard' | 'fallback')?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/iteration-fallback-style.md';

export const iterationFallbackStyle = createRule<RuleOptions, MessageIds>({
  name: 'iteration-fallback-style',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'An optional loop source is handled one way',
    },
    messages: {
      guard: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Empty fallback used as a loop source',
        description: 'Empty fallback used as a loop source',
        severity: 'LOW',
        fix: 'Wrap the loop in an `if` guard',
        documentationLink: DOCS,
      }),
      fallback: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: '`if` guard around a single loop',
        description: '`if` guard around a single loop',
        severity: 'LOW',
        fix: 'Loop over `source ?? []` instead',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['guard', 'fallback'] }],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const fallback = () => context.options[0] === 'fallback';
    const loop = (node: TSESTree.ForOfStatement | TSESTree.ForInStatement) => {
      const { right } = node;
      if (fallback() || right.type !== 'LogicalExpression') return;
      if (right.operator === '&&') return;
      const empty = right.right;
      if (
        (empty.type === 'ArrayExpression' && !empty.elements.length) ||
        (empty.type === 'ObjectExpression' && !empty.properties.length)
      )
        context.report({ node: right, messageId: 'guard' });
    };
    return {
      ForOfStatement: loop,
      ForInStatement: loop,
      IfStatement(node: TSESTree.IfStatement) {
        if (!fallback() || node.alternate) return;
        let body: TSESTree.Statement = node.consequent;
        if (body.type === 'BlockStatement') {
          if (body.body.length !== 1) return;
          body = body.body[0]!;
        }
        if (body.type !== 'ForOfStatement' && body.type !== 'ForInStatement')
          return;
        const text = context.sourceCode.getText.bind(context.sourceCode);
        if (text(node.test) === text(body.right))
          context.report({ node, messageId: 'fallback' });
      },
    };
  },
});
