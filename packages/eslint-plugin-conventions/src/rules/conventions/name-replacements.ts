import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'replace';
type RuleOptions = [
  { allowList?: string[]; replacements?: Record<string, string | false> }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/name-replacements.md';

const DEFAULTS: Record<string, string> = {
  arg: 'argument',
  args: 'parameters',
  arr: 'array',
  btn: 'button',
  cb: 'callback',
  ctx: 'context',
  curr: 'current',
  dest: 'destination',
  dir: 'directory',
  e: 'error',
  el: 'element',
  elem: 'element',
  err: 'error',
  evt: 'event',
  fn: 'callback',
  idx: 'index',
  len: 'length',
  msg: 'message',
  num: 'number',
  obj: 'object',
  opts: 'options',
  prev: 'previous',
  req: 'request',
  res: 'response',
  src: 'source',
  str: 'string',
  tmp: 'temporary',
  val: 'value',
};

export const nameReplacements = createRule<RuleOptions, MessageIds>({
  name: 'name-replacements',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Names are spelled out instead of abbreviated',
    },
    messages: {
      replace: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Abbreviated name',
        description: 'Abbreviated name',
        severity: 'LOW',
        fix: 'Rename `{{name}}` using `{{replacement}}`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowList: { type: 'array', items: { type: 'string' } },
          replacements: {
            type: 'object',
            additionalProperties: {
              anyOf: [{ type: 'string' }, { type: 'boolean', enum: [false] }],
            },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (node: TSESTree.Node | null | undefined) => {
      if (node?.type !== 'Identifier') return;
      const { allowList = [], replacements = {} } = context.options[0] ?? {};
      const { name } = node;
      if (allowList.includes(name)) return;
      const table: Record<string, string | false> = {
        ...DEFAULTS,
        ...replacements,
      };
      // Split `btnList` and `MAX_btn` into words; each word is looked up alone.
      for (const word of name.split(/_|(?<=[a-z0-9])(?=[A-Z])/)) {
        const key = word.toLowerCase();
        const replacement = Object.hasOwn(table, key) ? table[key] : false;
        if (replacement) {
          context.report({
            node,
            messageId: 'replace',
            data: { name, replacement },
          });
          return;
        }
      }
    };
    const fn = (node: TSESTree.FunctionLike) => {
      if ('id' in node) check(node.id);
      for (const parameter of node.params) {
        check(
          parameter.type === 'AssignmentPattern'
            ? parameter.left
            : parameter.type === 'RestElement'
              ? parameter.argument
              : parameter,
        );
      }
    };
    return {
      VariableDeclarator: (node: TSESTree.VariableDeclarator) => check(node.id),
      ClassDeclaration: (node: TSESTree.ClassDeclaration) => check(node.id),
      FunctionDeclaration: fn,
      FunctionExpression: fn,
      ArrowFunctionExpression: fn,
      'CatchClause > Identifier.param': check,
    };
  },
});
