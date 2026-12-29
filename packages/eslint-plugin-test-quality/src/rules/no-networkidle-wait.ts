/** Reports waiting for Playwright's `networkidle`, which says nothing about the page being ready. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  objectKeyName,
} from '@interlace/eslint-devkit';
import {
  chainOf,
  docsUrl,
  importsAny,
  message,
  resolveValue,
} from '../utils/test-ast';

type MessageIds = 'networkidle';
const NAME = 'no-networkidle-wait';
const PLAYWRIGHT = new Set(['@playwright/test']);
const OPTIONS_AT: Record<string, number> = {
  reload: 0,
  goBack: 0,
  goForward: 0,
  goto: 1,
  setContent: 1,
  waitForURL: 1,
};

export const noNetworkidleWait = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow networkidle waits in Playwright tests',
    },
    messages: {
      networkidle: message(
        NAME,
        'networkidle wait',
        'A quiet network is not a ready page: polling keeps it busy and lazy work leaves it quiet',
        'Assert on what the user sees, e.g. expect(locator).toBeVisible()',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const report = (node: TSESTree.Node | null | undefined): void => {
      if (!node) return;
      const value = resolveValue(context.sourceCode, node);
      if (
        value.type === AST_NODE_TYPES.Literal &&
        value.value === 'networkidle'
      )
        context.report({ node: value, messageId: 'networkidle' });
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee)!;
        const chain = chainOf(callee.object);
        const playwright =
          (!!chain && [chain.root.name, ...chain.names].includes('page')) ||
          importsAny(context.sourceCode.ast, PLAYWRIGHT);
        if (!playwright) return;
        if (method === 'waitForLoadState') {
          report(node.arguments[0]);
          return;
        }
        const index = OPTIONS_AT[method];
        const argument =
          index === undefined ? undefined : node.arguments[index];
        if (!argument || argument.type === AST_NODE_TYPES.SpreadElement) return;
        const options = resolveValue(context.sourceCode, argument);
        if (options.type !== AST_NODE_TYPES.ObjectExpression) return;
        for (const p of options.properties)
          if (
            p.type === AST_NODE_TYPES.Property &&
            objectKeyName(p) === 'waitUntil'
          )
            report(p.value as TSESTree.Node);
      },
    };
  },
});
