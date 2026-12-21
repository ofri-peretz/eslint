import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { compileFormat } from '../../lib/format-option';

type MessageIds = 'badName';
type RuleOptions = [{ format?: string; properties?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/id-match.md';
const DEFAULT_FORMAT = '^[A-Za-z$][A-Za-z0-9$]*$';

export const idMatch = createRule<RuleOptions, MessageIds>({
  name: 'id-match',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Every declared identifier matches a configurable pattern (no underscores by default)',
    },
    messages: {
      badName: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Identifier does not match the naming convention',
        description: '`{{name}}` does not match `{{format}}`',
        severity: 'LOW',
        fix: 'Rename it to match the pattern',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          format: { type: 'string' },
          properties: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let format = DEFAULT_FORMAT;
    let re = new RegExp(DEFAULT_FORMAT);
    let properties = false;
    const check = (id: TSESTree.Node) => {
      if (id.type === 'Identifier' && !re.test(id.name))
        context.report({
          node: id,
          messageId: 'badName',
          data: { name: id.name, format },
        });
    };
    return {
      before() {
        const o = context.options[0];
        format = o?.format ?? DEFAULT_FORMAT;
        properties = o?.properties ?? false;
        re = compileFormat('id-match', format);
      },
      'Program:exit'() {
        const seen = new Set<TSESTree.Node>();
        for (const scope of context.sourceCode.scopeManager!.scopes)
          for (const v of scope.variables)
            for (const d of v.defs)
              if (!seen.has(d.name)) {
                seen.add(d.name);
                check(d.name);
              }
      },
      Property: (n: TSESTree.Property) => {
        if (properties && !n.computed && !n.shorthand) check(n.key);
      },
      PropertyDefinition: (n: TSESTree.PropertyDefinition) => {
        if (properties && !n.computed) check(n.key);
      },
      MethodDefinition: (n: TSESTree.MethodDefinition) => {
        if (properties && !n.computed) check(n.key);
      },
      AssignmentExpression: (n: TSESTree.AssignmentExpression) => {
        if (
          properties &&
          n.left.type === 'MemberExpression' &&
          !n.left.computed
        )
          check(n.left.property);
      },
    };
  },
});
