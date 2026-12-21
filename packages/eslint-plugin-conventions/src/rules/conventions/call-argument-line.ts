import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'sameLine';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/call-argument-line.md';

export const callArgumentLine = createRule<RuleOptions, MessageIds>({
  name: 'call-argument-line',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: DOCS,
      description:
        "A call's opening parenthesis sits on the same line as the end of the callee",
    },
    messages: {
      sameLine: formatLLMMessage({
        icon: MessageIcons.WARNING,
        issueName: 'Call arguments start on a new line',
        description:
          'The `(` is on a later line than the callee; it reads as a separate statement',
        severity: 'MEDIUM',
        fix: 'Move the `(` up to the callee, or add a semicolon',
        documentationLink: DOCS,
      }),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (n: TSESTree.CallExpression | TSESTree.NewExpression) => {
      const sc = context.sourceCode;
      const open = sc.getTokenAfter(
        n.typeArguments ?? n.callee,
        (t) => t.value === '(',
      );
      // `new Foo` has no parentheses: the next `(` would belong to something else.
      if (!open || open.range[1] > n.range[1]) return;
      const before = sc.getTokenBefore(open);
      if (before && before.loc.end.line !== open.loc.start.line)
        context.report({ node: n, loc: open.loc, messageId: 'sameLine' });
    };
    return { CallExpression: check, NewExpression: check };
  },
});
