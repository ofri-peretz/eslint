import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { compileFormat } from '../../lib/format-option';

type MessageIds = 'badName';
type RuleOptions = [{ format?: string }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/variable-name.md';
const DEFAULT_FORMAT = '^[_$A-Za-z][$A-Za-z0-9]*$';

export const variableName = createRule<RuleOptions, MessageIds>({
  name: 'variable-name',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Local variable and parameter names match a configurable pattern (no inner underscores by default)',
    },
    messages: {
      badName: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Variable name does not match the naming convention',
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
    // A variable or parameter is "local" when a function encloses it.
    let depth = 0;
    const enter = () => {
      depth++;
    };
    const leave = () => {
      depth--;
    };
    const names = (p: TSESTree.Node): TSESTree.Identifier[] => {
      switch (p.type) {
        case 'Identifier':
          return [p];
        case 'AssignmentPattern':
          return names(p.left);
        case 'RestElement':
          return names(p.argument);
        case 'ArrayPattern':
          return p.elements.flatMap((e) => (e ? names(e) : []));
        case 'ObjectPattern':
          return p.properties.flatMap((q) =>
            names(q.type === 'Property' ? q.value : q),
          );
        default:
          return [];
      }
    };
    const check = (p: TSESTree.Node) => {
      for (const id of names(p))
        if (!re.test(id.name))
          context.report({
            node: id,
            messageId: 'badName',
            data: { name: id.name, format },
          });
    };
    const fn = (n: TSESTree.FunctionLike) => {
      enter();
      n.params.forEach(check);
    };
    return {
      before() {
        format = context.options[0]?.format ?? DEFAULT_FORMAT;
        re = compileFormat('variable-name', format);
        depth = 0;
      },
      FunctionDeclaration: fn,
      FunctionExpression: fn,
      ArrowFunctionExpression: fn,
      'FunctionDeclaration:exit': leave,
      'FunctionExpression:exit': leave,
      'ArrowFunctionExpression:exit': leave,
      VariableDeclarator: (n: TSESTree.VariableDeclarator) => {
        if (depth > 0) check(n.id);
      },
    };
  },
});
