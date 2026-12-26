import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'tooMany';
type RuleOptions = [{ max?: number }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/too-many-break-or-continue-in-loop.md';

type Frame = { kind: 'loop' | 'switch' | 'fn'; label?: string; count: number };

const LOOPS = [
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
] as const;
const FUNCTIONS = [
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
] as const;

export const tooManyBreakOrContinueInLoop = createRule<RuleOptions, MessageIds>(
  {
    name: 'too-many-break-or-continue-in-loop',
    meta: {
      interop: { runtimes: ['eslint'] },
      type: 'suggestion',
      docs: {
        url: DOCS,
        description:
          'A loop has at most `max` (default 1) `break` and `continue` statements',
      },
      messages: {
        tooMany: formatLLMMessage({
          icon: MessageIcons.INFO,
          issueName: 'Too many jumps in a loop',
          description:
            'This loop has {{count}} `break` or `continue` statements; the limit is {{max}}',
          severity: 'LOW',
          fix: 'Restructure the loop so fewer paths leave its body early',
          documentationLink: DOCS,
        }),
      },
      schema: [
        {
          type: 'object',
          properties: { max: { type: 'integer', minimum: 0 } },
          additionalProperties: false,
        },
      ],
    },
    defaultOptions: [{}],

    createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
      let stack: Frame[] = [];
      const jump = (
        node: TSESTree.BreakStatement | TSESTree.ContinueStatement,
      ) => {
        const name = node.label?.name;
        for (let i = stack.length - 1; i >= 0; i--) {
          const f = stack[i];
          if (f.kind === 'fn') return;
          if (name !== undefined) {
            if (f.kind === 'loop' && f.label === name) return void f.count++;
          } else if (f.kind === 'loop') return void f.count++;
          else if (node.type === 'BreakStatement') return; // the switch owns this break
        }
      };
      const enter = (kind: Frame['kind']) => (node: TSESTree.Node) => {
        const p = node.parent as TSESTree.Node;
        stack.push({
          kind,
          label: p.type === 'LabeledStatement' ? p.label.name : undefined,
          count: 0,
        });
      };
      const leaveLoop = (node: TSESTree.Node) => {
        const f = stack.pop() as Frame;
        const max = context.options[0]?.max ?? 1;
        if (f.count > max)
          context.report({
            node,
            messageId: 'tooMany',
            data: { count: f.count, max },
          });
      };
      const handlers: Record<string, (n: never) => void> = {
        Program: () => void (stack = []),
        SwitchStatement: enter('switch'),
        'SwitchStatement:exit': () => void stack.pop(),
        BreakStatement: jump,
        ContinueStatement: jump,
      };
      for (const t of LOOPS) {
        handlers[t] = enter('loop');
        handlers[`${t}:exit`] = leaveLoop;
      }
      for (const t of FUNCTIONS) {
        handlers[t] = enter('fn');
        handlers[`${t}:exit`] = () => void stack.pop();
      }
      return handlers;
    },
  },
);
