import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';
import {
  createRule,
  formatLLMMessage,
  getParserServices,
  hasParserServices,
  isAnyType,
  isUnknownType,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'notAFunction';
type RuleOptions = [{ verbs?: string[] }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/no-non-function-verb-prefix.md';
const DEFAULT_VERBS = [
  'get',
  'set',
  'fetch',
  'create',
  'build',
  'handle',
  'compute',
  'calculate',
  'parse',
  'validate',
  'render',
  'remove',
  'delete',
];

export const noNonFunctionVerbPrefix = createRule<RuleOptions, MessageIds>({
  name: 'no-non-function-verb-prefix',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'A value that is not a function is not named with a verb prefix such as get or create',
    },
    messages: {
      notAFunction: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Verb-prefixed name holds a value, not a function',
        description: '`{{name}}` starts with `{{verb}}` but is not a function',
        severity: 'LOW',
        fix: 'Rename it to a noun, or make it a function',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { verbs: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let verbs = DEFAULT_VERBS;
    // Without type information only a literal, template, array or object is
    // provably not a function; with it, the checker answers for any expression.
    const notFunction = (value: TSESTree.Node): boolean => {
      if (hasParserServices(context)) {
        const services = getParserServices(context);
        const checker = services.program!.getTypeChecker();
        const type = checker.getTypeAtLocation(
          services.esTreeNodeToTSNodeMap.get(value),
        );
        const members = type.isUnion() ? type.types : [type];
        return members.every(
          (t) =>
            !isAnyType(t) &&
            !isUnknownType(t) &&
            checker.getSignaturesOfType(t, 0).length === 0,
        );
      }
      return (
        value.type === 'Literal' ||
        value.type === 'TemplateLiteral' ||
        value.type === 'ArrayExpression' ||
        value.type === 'ObjectExpression'
      );
    };
    const check = (
      key: TSESTree.Node,
      value: TSESTree.Node | null,
      computed = false,
    ) => {
      const name = keyName(computed, key);
      if (name === null || !value) return;
      const verb = verbs.find(
        (v) => name.startsWith(v) && /^[A-Z0-9_$]/.test(name.slice(v.length)),
      );
      if (verb && notFunction(value))
        context.report({
          node: key,
          messageId: 'notAFunction',
          data: { name, verb },
        });
    };
    return {
      before() {
        verbs = context.options[0]?.verbs ?? DEFAULT_VERBS;
      },
      VariableDeclarator: (n: TSESTree.VariableDeclarator) =>
        check(n.id, n.init),
      PropertyDefinition: (n: TSESTree.PropertyDefinition) => {
        check(n.key, n.value, n.computed);
      },
      Property: (n: TSESTree.Property) => {
        if (!n.method && n.parent.type === 'ObjectExpression')
          check(n.key, n.value, n.computed);
      },
    };
  },
});
