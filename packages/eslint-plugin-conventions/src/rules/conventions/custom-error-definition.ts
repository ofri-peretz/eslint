import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  staticString,
} from '@interlace/eslint-devkit';

type MessageIds = 'className' | 'missingSuper' | 'missingName' | 'wrongName';
type RuleOptions = [];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/custom-error-definition.md';

const msg = (issueName: string, description: string, fix: string) =>
  formatLLMMessage({
    icon: MessageIcons.WARNING,
    issueName,
    description,
    severity: 'LOW',
    fix,
    documentationLink: DOCS,
  });

const isErrorBase = (node: TSESTree.Expression | null): boolean =>
  node?.type === AST_NODE_TYPES.Identifier &&
  /^(?:[A-Z]\w*)?Error$/.test(node.name);

const keyName = (key: TSESTree.Node): string | null =>
  key.type === AST_NODE_TYPES.Identifier ? key.name : staticString(key);

export const customErrorDefinition = createRule<RuleOptions, MessageIds>({
  name: 'custom-error-definition',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Enforce the shape of a custom Error subclass: name, `name` property, `super()`',
    },
    messages: {
      className: msg(
        'Error class name',
        '`{{name}}` extends an Error but its name does not end in `Error`',
        'Rename it to `{{expected}}`',
      ),
      missingSuper: msg(
        'Missing super()',
        'This Error subclass constructor never calls `super()`',
        'Call `super(message)` first',
      ),
      missingName: msg(
        'Missing name',
        '`{{name}}` sets no `name`, so `error.name` reads `Error`',
        "Add `name = '{{name}}'` as a class field",
      ),
      wrongName: msg(
        'Wrong error name',
        '`name` is `{{actual}}` but the class is `{{name}}`',
        "Set it to '{{name}}'",
      ),
    },
    schema: [],
  },
  defaultOptions: [],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const check = (
      node: TSESTree.ClassDeclaration | TSESTree.ClassExpression,
    ) => {
      if (!isErrorBase(node.superClass)) return;
      const name = node.id?.name;
      if (!name) return;
      if (!/^[A-Z]\w*Error$/.test(name)) {
        const base = name.replace(/errors?$/i, '') || name;
        context.report({
          node: node.id!,
          messageId: 'className',
          data: {
            name,
            expected: `${base[0].toUpperCase()}${base.slice(1)}Error`,
          },
        });
        return;
      }

      const constructor = node.body.body.find(
        (m): m is TSESTree.MethodDefinition =>
          m.type === AST_NODE_TYPES.MethodDefinition &&
          m.kind === 'constructor' &&
          !!m.value.body, // an overload signature has no body
      );
      if (constructor) {
        const keys = context.sourceCode.visitorKeys;
        // a `super()` call anywhere in the body, not inside a nested function or class
        const hasSuper = (n: TSESTree.Node): boolean => {
          if (
            n.type === AST_NODE_TYPES.CallExpression &&
            n.callee.type === AST_NODE_TYPES.Super
          )
            return true;
          if (/^(?:Function|ArrowFunction|Class)/.test(n.type)) return false;
          return keys[n.type]!.some((k) => {
            const c = (n as unknown as Record<string, unknown>)[k];
            return (Array.isArray(c) ? c : [c]).some(
              (x) => x && typeof x === 'object' && hasSuper(x as TSESTree.Node),
            );
          });
        };
        const calls = hasSuper(
          constructor.value.body as TSESTree.BlockStatement,
        );
        if (!calls)
          context.report({ node: constructor, messageId: 'missingSuper' });
      }

      // `name = '…'` field, or `this.name = '…'` at the top of the constructor
      let declared: { value: string | null; at: TSESTree.Node } | null = null;
      for (const member of node.body.body) {
        if (
          member.type === AST_NODE_TYPES.PropertyDefinition &&
          !member.static &&
          keyName(member.key) === 'name'
        )
          declared = { value: staticString(member.value), at: member };
      }
      for (const s of (
        constructor?.value.body as TSESTree.BlockStatement | undefined
      )?.body ?? []) {
        const e =
          s.type === AST_NODE_TYPES.ExpressionStatement ? s.expression : null;
        if (
          e?.type === AST_NODE_TYPES.AssignmentExpression &&
          e.left.type === AST_NODE_TYPES.MemberExpression &&
          e.left.object.type === AST_NODE_TYPES.ThisExpression &&
          !e.left.computed &&
          keyName(e.left.property) === 'name'
        )
          declared = { value: staticString(e.right), at: e };
      }
      if (!declared)
        context.report({
          node: node.id!,
          messageId: 'missingName',
          data: { name },
        });
      else if (declared.value !== null && declared.value !== name)
        context.report({
          node: declared.at,
          messageId: 'wrongName',
          data: { name, actual: declared.value },
        });
    };
    return { ClassDeclaration: check, ClassExpression: check };
  },
});
