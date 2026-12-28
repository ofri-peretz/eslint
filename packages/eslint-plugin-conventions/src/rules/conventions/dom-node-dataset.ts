import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'dataset' | 'attribute';
type RuleOptions = [{ preferAttributes?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/dom-node-dataset.md';

const ARITY: ReadonlyMap<string | null, number> = new Map([
  ['getAttribute', 1],
  ['setAttribute', 2],
  ['removeAttribute', 1],
  ['hasAttribute', 1],
]);

// `dataset.constructor` is inherited, so it cannot stand for an attribute.
const isInherited = (key: string) => key in Object.prototype;

export const domNodeDataset = createRule<RuleOptions, MessageIds>({
  name: 'dom-node-dataset',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'data-* attributes are accessed one way',
    },
    messages: {
      dataset: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'data-* attribute accessed by name',
        description: 'data-* attribute accessed by name',
        severity: 'LOW',
        fix: 'Use element.dataset instead of {{method}}()',
        documentationLink: DOCS,
      }),
      attribute: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'data-* attribute accessed through dataset',
        description: 'data-* attribute accessed through dataset',
        severity: 'LOW',
        fix: 'Use getAttribute(), setAttribute() or removeAttribute()',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { preferAttributes: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const preferAttributes = () =>
      context.options[0]?.preferAttributes ?? false;

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee, parent } = node;
        if (preferAttributes() || node.optional) return;
        if (callee.type !== 'MemberExpression') return;
        const method = keyName(callee.computed, callee.property);
        if (node.arguments.length !== ARITY.get(method)) return;
        const attribute = staticString(node.arguments[0]!)?.toLowerCase();
        if (!attribute?.startsWith('data-')) return;
        const key = attribute
          .slice(5)
          .replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
        if (isInherited(key)) return;
        // `document` has no dataset.
        if (
          callee.object.type === 'Identifier' &&
          callee.object.name === 'document'
        )
          return;
        // Playwright's `locator.getAttribute()` returns a promise.
        const outer = parent.type === 'ChainExpression' ? parent : node;
        if (outer.parent.type === 'AwaitExpression') return;
        context.report({ node, messageId: 'dataset', data: { method } });
      },
      MemberExpression(node: TSESTree.MemberExpression) {
        const { object, parent } = node;
        if (!preferAttributes() || node.optional) return;
        if (object.type !== 'MemberExpression') return;
        if (keyName(object.computed, object.property) !== 'dataset') return;
        const key = keyName(node.computed, node.property);
        if (key === null || isInherited(key)) return;
        // These have no one-call attribute equivalent.
        if (
          (parent.type === 'CallExpression' && parent.callee === node) ||
          parent.type === 'UpdateExpression' ||
          parent.type === 'ArrayPattern' ||
          (parent.type === 'AssignmentExpression' &&
            parent.left === node &&
            parent.operator !== '=') ||
          (parent.type === 'Property' && parent.parent.type === 'ObjectPattern')
        )
          return;
        context.report({ node, messageId: 'attribute' });
      },
    };
  },
});
