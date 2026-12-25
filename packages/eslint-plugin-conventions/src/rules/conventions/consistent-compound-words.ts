import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'violation';
type RuleOptions = [
  {
    replacements?: Record<string, string | false>;
    extendDefaults?: boolean;
    checkProperties?: boolean;
    allow?: string[];
  }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-compound-words.md';

/** Keys are the split spelling in camel case. */
const DEFAULTS: Record<string, string> = {
  callBack: 'callback',
  checkBox: 'checkbox',
  dataBase: 'database',
  downLoad: 'download',
  feedBack: 'feedback',
  frameWork: 'framework',
  keyBoard: 'keyboard',
  lifeCycle: 'lifecycle',
  metaData: 'metadata',
  nameSpace: 'namespace',
  passWord: 'password',
  payLoad: 'payload',
  placeHolder: 'placeholder',
  screenShot: 'screenshot',
  sideBar: 'sidebar',
  timeStamp: 'timestamp',
  toolTip: 'tooltip',
  upLoad: 'upload',
  viewPort: 'viewport',
  webHook: 'webhook',
  whiteSpace: 'whitespace',
  workFlow: 'workflow',
  workSpace: 'workspace',
};

export const consistentCompoundWords = createRule<RuleOptions, MessageIds>({
  name: 'consistent-compound-words',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Compound words are written as one word in identifiers',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Compound word split in two',
        description: '`{{name}}` splits a compound word',
        severity: 'LOW',
        fix: 'Rename it to `{{use}}`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          replacements: {
            type: 'object',
            additionalProperties: {
              anyOf: [{ type: 'string' }, { type: 'boolean', enum: [false] }],
            },
          },
          extendDefaults: { type: 'boolean' },
          checkProperties: { type: 'boolean' },
          allow: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const report = (node: TSESTree.Node, name: string) => {
      if (name === name.toUpperCase()) return;
      if (context.options[0]?.allow?.includes(name)) return;
      const table = Object.entries({
        ...((context.options[0]?.extendDefaults ?? true) ? DEFAULTS : {}),
        ...context.options[0]?.replacements,
      });
      let use = name;
      // Longest first, so a custom `webHookUrl` wins over `webHook`.
      for (const [from, to] of table.sort(([a], [b]) => b.length - a.length)) {
        if (to === false) continue;
        const end = '(?=$|[\\dA-Z_$])';
        use = use
          .replace(new RegExp(`^([_$]*)${from}${end}`), `$1${to}`)
          .replace(new RegExp(`${upper(from)}${end}`, 'g'), upper(to));
      }
      if (use !== name)
        context.report({ node, messageId: 'violation', data: { name, use } });
    };
    /** Names someone else chose: the binding only repeats them. */
    const borrowed = (def: TSESLint.Scope.Definition) => {
      const parent = def.name.parent as TSESTree.Node;
      if (def.type === 'ImportBinding') {
        if (parent.type === 'ImportSpecifier')
          return (
            keyName(parent.imported.type === 'Literal', parent.imported) ===
            def.name.name
          );
        const from = (def.parent as TSESTree.ImportDeclaration).source;
        return from !== undefined && !from.value.startsWith('.');
      }
      const property =
        parent.type === 'AssignmentPattern' ? parent.parent : parent;
      return property?.type === 'Property' && property.shorthand;
    };
    const key = (node: TSESTree.Node, computed: boolean) => {
      const name = keyName(computed, node);
      if (context.options[0]?.checkProperties && name !== null)
        report(node, name);
    };
    const member = (node: { key: TSESTree.Node; computed: boolean }) =>
      key(node.key, node.computed);
    return {
      'Program:exit'(program: TSESTree.Program) {
        const seen = new Set<TSESTree.Node>();
        const scopes = [context.sourceCode.getScope(program)];
        for (const scope of scopes) {
          scopes.push(...scope.childScopes);
          for (const variable of scope.variables) {
            const def = variable.defs[0];
            // A class name is declared twice: outside and inside the class.
            if (!def || seen.has(def.name) || borrowed(def)) continue;
            seen.add(def.name);
            report(def.name, variable.name);
          }
        }
      },
      // Keys of an object pattern belong to whoever made the object.
      'ObjectExpression > Property'(node: TSESTree.Property) {
        if (!node.shorthand) member(node);
      },
      PropertyDefinition: member,
      MethodDefinition: member,
      TSPropertySignature: member,
      TSMethodSignature: member,
      'AssignmentExpression > MemberExpression.left'(
        node: TSESTree.MemberExpression,
      ) {
        key(node.property, node.computed);
      },
    };
  },
});
