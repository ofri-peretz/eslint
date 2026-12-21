import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { compileFormat } from '../../lib/format-option';

type MessageIds = 'badName';
type RuleOptions = [{ format?: string }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/function-name.md';
const DEFAULT_FORMAT = '^[_a-z][a-zA-Z0-9]*$';

export const functionName = createRule<RuleOptions, MessageIds>({
  name: 'function-name',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Function and method names match a configurable pattern (camelCase by default)',
    },
    messages: {
      badName: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Function name does not match the naming convention',
        description: '`{{name}}` does not match `{{format}}`',
        severity: 'LOW',
        fix: 'Rename it to match the pattern',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: { format: { type: 'string' } },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let format = DEFAULT_FORMAT;
    let re = new RegExp(DEFAULT_FORMAT);
    const check = (id: TSESTree.Node | null, computed = false) => {
      const name = id && keyName(computed, id);
      if (id && name !== null && !re.test(name))
        context.report({
          node: id,
          messageId: 'badName',
          data: { name, format },
        });
    };
    const isFn = (n: TSESTree.Node | null | undefined) =>
      n?.type === 'FunctionExpression' || n?.type === 'ArrowFunctionExpression';
    return {
      before() {
        format = context.options[0]?.format ?? DEFAULT_FORMAT;
        re = compileFormat('function-name', format);
      },
      FunctionDeclaration: (n: TSESTree.FunctionDeclaration) => check(n.id),
      VariableDeclarator: (n: TSESTree.VariableDeclarator) => {
        if (isFn(n.init)) check(n.id);
      },
      MethodDefinition: (n: TSESTree.MethodDefinition) => {
        if (n.kind !== 'constructor') check(n.key, n.computed);
      },
      Property: (n: TSESTree.Property) => {
        if (n.method || isFn(n.value)) check(n.key, n.computed);
      },
      PropertyDefinition: (n: TSESTree.PropertyDefinition) => {
        if (isFn(n.value)) check(n.key, n.computed);
      },
    };
  },
});
