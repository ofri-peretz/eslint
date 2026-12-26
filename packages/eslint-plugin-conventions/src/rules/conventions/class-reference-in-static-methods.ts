import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'violation';
type RuleOptions = [{ preferThis?: boolean; preferSuper?: boolean }?];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/class-reference-in-static-methods.md';

export const classReferenceInStaticMethods = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'class-reference-in-static-methods',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description:
        'Static methods refer to their own class and superclass in one way',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Inconsistent class reference',
        description: 'A static method reads a member through `{{found}}`',
        severity: 'LOW',
        fix: 'Read it through `{{use}}`',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          preferThis: { type: 'boolean' },
          preferSuper: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const resolve = (id: TSESTree.Identifier) => {
      let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(id);
      while (scope && !scope.set.has(id.name)) scope = scope.upper;
      return scope?.set.get(id.name);
    };
    /** The class whose static method `this` and `super` mean at `node`. */
    const staticClass = (node: TSESTree.Node) => {
      let child = node;
      for (let p = node.parent; p; child = p, p = p.parent) {
        if (p.type === 'MethodDefinition')
          return p.static && p.value === child ? p.parent.parent : undefined;
        if (
          p.type === 'FunctionDeclaration' ||
          (p.type === 'FunctionExpression' &&
            p.parent.type !== 'MethodDefinition') ||
          p.type === 'ClassBody'
        )
          return undefined;
      }
      return undefined;
    };
    const isOwnName = (
      id: TSESTree.Identifier,
      cls: TSESTree.ClassDeclaration | TSESTree.ClassExpression,
    ) =>
      resolve(id)?.defs.some(
        (d) =>
          d.node === cls ||
          (d.node.type === 'VariableDeclarator' && d.node.init === cls),
      );
    return {
      MemberExpression(node: TSESTree.MemberExpression) {
        const { object, parent, property } = node;
        // Writes go to one particular object, and private names only exist on
        // the declaring class: neither is a matter of style.
        if (node.optional || property.type === 'PrivateIdentifier') return;
        if (
          (parent.type === 'AssignmentExpression' && parent.left === node) ||
          parent.type === 'UpdateExpression' ||
          (parent.type === 'UnaryExpression' && parent.operator === 'delete')
        )
          return;
        const cls = staticClass(node);
        if (!cls) return;
        const preferThis = context.options[0]?.preferThis ?? true;
        const preferSuper = context.options[0]?.preferSuper ?? true;
        const base =
          cls.superClass?.type === 'Identifier' ? cls.superClass : undefined;
        let found: string | undefined;
        let use: string | undefined;
        if (object.type === 'ThisExpression') {
          if (!preferThis)
            [found, use] = ['this', cls.id?.name ?? 'the class name'];
        } else if (object.type === 'Super') {
          if (!preferSuper)
            [found, use] = ['super', base?.name ?? 'the superclass name'];
        } else if (object.type === 'Identifier') {
          if (preferThis && isOwnName(object, cls))
            [found, use] = [object.name, 'this'];
          else if (
            preferSuper &&
            base?.name === object.name &&
            resolve(object) === resolve(base)
          )
            [found, use] = [object.name, 'super'];
        }
        if (found && use)
          context.report({
            node: object,
            messageId: 'violation',
            data: { found, use },
          });
      },
    };
  },
});
