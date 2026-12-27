import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'missing' | 'redundant';
type RuleOptions = [('always' | 'never')?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/explicit-timer-delay.md';

const GLOBALS = new Set(['window', 'globalThis', 'global', 'self']);

export const explicitTimerDelay = createRule<RuleOptions, MessageIds>({
  name: 'explicit-timer-delay',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: { url: DOCS, description: 'Timers state their delay one way' },
    messages: {
      missing: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Timer without a delay',
        description: 'Timer without a delay',
        severity: 'LOW',
        fix: 'Pass the delay, `0` included',
        documentationLink: DOCS,
      }),
      redundant: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Timer with a redundant zero delay',
        description: 'Timer with a redundant zero delay',
        severity: 'LOW',
        fix: 'Drop the `0` delay',
        documentationLink: DOCS,
      }),
    },
    schema: [{ type: 'string', enum: ['always', 'never'] }],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const never = () => context.options[0] === 'never';
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        const name =
          callee.type === 'Identifier'
            ? callee.name
            : callee.type === 'MemberExpression' &&
                callee.object.type === 'Identifier' &&
                GLOBALS.has(callee.object.name)
              ? keyName(callee.computed, callee.property)
              : null;
        if (name !== 'setTimeout' && name !== 'setInterval') return;
        const [first, delay] = node.arguments;
        if (!first || first.type === 'SpreadElement') return;
        if (!never()) {
          if (node.arguments.length === 1)
            context.report({ node, messageId: 'missing' });
        } else if (
          node.arguments.length === 2 &&
          delay!.type === 'Literal' &&
          delay!.value === 0
        ) {
          context.report({ node: delay!, messageId: 'redundant' });
        }
      },
    };
  },
});
