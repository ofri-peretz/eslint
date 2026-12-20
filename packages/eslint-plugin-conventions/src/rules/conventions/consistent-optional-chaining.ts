import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds =
  'unnecessary' | 'inconsistent' | 'removeOptional' | 'addOptional';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-optional-chaining.md';

/** A reference that can be compared by text: `a`, `this`, `a.b.c`. */
function isSimpleRef(node: TSESTree.Node): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
    case AST_NODE_TYPES.ThisExpression:
    case AST_NODE_TYPES.Super:
      return true;
    case AST_NODE_TYPES.MemberExpression:
      return !node.computed && isSimpleRef(node.object);
    default:
      return false;
  }
}

export const consistentOptionalChaining = createRule<RuleOptions, MessageIds>({
  name: 'consistent-optional-chaining',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    hasSuggestions: true,
    docs: {
      url: DOCS,
      description:
        'Use optional chaining consistently across both sides of `&&` / `||` on the same base',
    },
    messages: {
      unnecessary: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Unnecessary optional chaining',
        description:
          'The left side already dereferenced this base, so it cannot be nullish here',
        severity: 'LOW',
        fix: 'Remove the `?.`',
        documentationLink: DOCS,
      }),
      inconsistent: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Inconsistent optional chaining',
        description:
          'The left side guards this base with `?.`, the right side does not; it throws when the base is nullish',
        severity: 'MEDIUM',
        fix: 'Use `?.` on the right side as well',
        documentationLink: DOCS,
      }),
      removeOptional: 'Remove the unnecessary `?.`',
      addOptional: 'Add `?.`',
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const arrow = (m: TSESTree.MemberExpression) =>
      context.sourceCode.getTokenAfter(m.object, {
        filter: (t) => t.value === '?.' || t.value === '.' || t.value === '[',
      })!;

    return {
      LogicalExpression(node: TSESTree.LogicalExpression) {
        if (node.operator !== '&&' && node.operator !== '||') return;
        const { sourceCode } = context;
        const unwrap = (n: TSESTree.Node) =>
          n.type === AST_NODE_TYPES.ChainExpression ? n.expression : n;
        const left = unwrap(node.left);
        const right = unwrap(node.right);
        if (
          left.type !== AST_NODE_TYPES.MemberExpression ||
          right.type !== AST_NODE_TYPES.MemberExpression ||
          !isSimpleRef(left.object) ||
          sourceCode.getText(left.object) !== sourceCode.getText(right.object)
        )
          return;

        if (right.optional && (node.operator === '&&' || !left.optional)) {
          context.report({
            node: node.right,
            messageId: 'unnecessary',
            suggest: [
              {
                messageId: 'removeOptional',
                fix: (fixer) => {
                  const t = arrow(right);
                  return fixer.replaceText(t, right.computed ? '' : '.');
                },
              },
            ],
          });
          return;
        }

        if (node.operator === '||' && left.optional && !right.optional) {
          context.report({
            node: node.right,
            messageId: 'inconsistent',
            suggest: [
              {
                messageId: 'addOptional',
                fix: (fixer) => {
                  const t = arrow(right);
                  return right.computed
                    ? fixer.insertTextBefore(t, '?.')
                    : fixer.replaceText(t, '?.');
                },
              },
            ],
          });
        }
      },
    };
  },
});
