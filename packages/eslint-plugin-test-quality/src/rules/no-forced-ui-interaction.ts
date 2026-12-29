/** Reports `{ force: true }` on a Cypress or Playwright interaction: it clicks what a user could not. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  propertyName,
  objectKeyName,
} from '@interlace/eslint-devkit';
import {
  bindingOf,
  chainOf,
  docsUrl,
  message,
  resolveValue,
} from '../utils/test-ast';

type MessageIds = 'forced';
const NAME = 'no-forced-ui-interaction';
/** Method name to the lowest argument index that can hold the options. */
const CYPRESS: Record<string, number> = {
  click: 0,
  check: 0,
  clear: 0,
  dblclick: 0,
  rightclick: 0,
  uncheck: 0,
  select: 1,
  trigger: 1,
  type: 1,
};
const PLAYWRIGHT: Record<string, number> = {
  check: 0,
  clear: 0,
  click: 0,
  dblclick: 0,
  hover: 0,
  selectText: 0,
  tap: 0,
  uncheck: 0,
  dragTo: 1,
  fill: 1,
  selectOption: 1,
  setChecked: 1,
};
const LOCATOR = /^(locator|frameLocator|getBy[A-Z]\w*)$/;

export const noForcedUiInteraction = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description: 'Disallow forced UI interactions in browser tests',
    },
    messages: {
      forced: message(
        NAME,
        'Forced interaction',
        'force: true skips the checks that the element is visible and enabled',
        'Wait for the element to be actionable and interact without force',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const isLocator = (node: TSESTree.Node): boolean => {
      const { sourceCode } = context;
      let current = resolveValue(sourceCode, node);
      if (current.type === AST_NODE_TYPES.AwaitExpression)
        current = current.argument;
      const chain = chainOf(current);
      if (!chain) return false;
      if (chain.names.some((n) => LOCATOR.test(n))) return true;
      // `page.click(selector, { force: true })`, or a locator kept in a variable.
      if (chain.root.name === 'page') return true;
      const { init } = bindingOf(sourceCode, chain.root);
      return !!init && init !== current && isLocator(init);
    };
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (callee.type !== AST_NODE_TYPES.MemberExpression) return;
        const method = propertyName(callee)!;
        const cypress = chainOf(callee.object)?.root.name === 'cy';
        const index = (cypress ? CYPRESS : PLAYWRIGHT)[method];
        const last = node.arguments.at(-1);
        if (
          index === undefined ||
          node.arguments.length <= index ||
          !last ||
          last.type === AST_NODE_TYPES.SpreadElement ||
          (!cypress && !isLocator(callee.object))
        )
          return;
        const options = resolveValue(context.sourceCode, last);
        if (options.type !== AST_NODE_TYPES.ObjectExpression) return;
        const force = options.properties.find(
          (p): p is TSESTree.Property =>
            p.type === AST_NODE_TYPES.Property && objectKeyName(p) === 'force',
        );
        if (
          force?.value.type === AST_NODE_TYPES.Literal &&
          force.value.value === true
        )
          context.report({ node: force, messageId: 'forced' });
      },
    };
  },
});
