import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  formatLLMMessage,
  MessageIcons,
} from '@interlace/eslint-devkit';
import { keyName } from '../../lib/key-name';

type MessageIds = 'violation';
type RuleOptions = [
  { prefixes?: string[]; checkProperties?: boolean; ignore?: string[] }?,
];

const DOCS =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-conventions/docs/rules/consistent-boolean-name.md';

const PREFIXES = [
  'is',
  'has',
  'can',
  'should',
  'was',
  'were',
  'will',
  'did',
  'does',
  'are',
  'have',
  'needs',
  'must',
  'allows',
];
const NULLISH = new Set(['TSNullKeyword', 'TSUndefinedKeyword']);
const COMPARISONS = new Set([
  '==',
  '!=',
  '===',
  '!==',
  '<',
  '>',
  '<=',
  '>=',
  'in',
  'instanceof',
]);

export const consistentBooleanName = createRule<RuleOptions, MessageIds>({
  name: 'consistent-boolean-name',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    docs: {
      url: DOCS,
      description: 'Names that hold or return a boolean read as a question',
    },
    messages: {
      violation: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Boolean without a boolean name',
        description: '`{{name}}` is a boolean but does not read like one',
        severity: 'LOW',
        fix: 'Start the name with a prefix such as {{prefix}}',
        documentationLink: DOCS,
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          prefixes: { type: 'array', items: { type: 'string' }, minItems: 1 },
          checkProperties: { type: 'boolean' },
          ignore: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],

  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    const report = (node: TSESTree.Node, name: string | null) => {
      if (name === null) return;
      const prefixes = context.options[0]?.prefixes ?? PREFIXES;
      const bare = name.replace(/^_+/, '');
      const constant = bare === bare.toUpperCase();
      const fits = (p: string) =>
        constant
          ? `${bare.toLowerCase()}_`.startsWith(`${p}_`)
          : bare === p ||
            (bare.startsWith(p) && /[A-Z\d_]/.test(bare.charAt(p.length)));
      const ignore = context.options[0]?.ignore ?? [];
      if (prefixes.some(fits)) return;
      if (ignore.some((p) => new RegExp(p, 'u').test(name))) return;
      context.report({
        node,
        messageId: 'violation',
        data: { name, prefix: `\`${prefixes[0]}\`` },
      });
    };
    const booleanType = (type: TSESTree.TypeNode | undefined): boolean => {
      if (type?.type === 'TSUnionType') {
        const real = type.types.filter((t) => !NULLISH.has(t.type));
        return real.length === 1 && booleanType(real[0]);
      }
      return (
        type?.type === 'TSBooleanKeyword' || type?.type === 'TSTypePredicate'
      );
    };
    const booleanValue = (node: TSESTree.Node | null | undefined): boolean => {
      switch (node?.type) {
        case 'Literal':
          return typeof node.value === 'boolean';
        case 'UnaryExpression':
          return node.operator === '!';
        case 'BinaryExpression':
          return COMPARISONS.has(node.operator);
        case 'LogicalExpression':
          return booleanValue(node.left) && booleanValue(node.right);
        case 'CallExpression':
          return (
            node.callee.type === 'Identifier' && node.callee.name === 'Boolean'
          );
        default:
          return false;
      }
    };
    const booleanFunction = (node: TSESTree.Node | null | undefined) =>
      (node?.type === 'FunctionDeclaration' ||
        node?.type === 'FunctionExpression' ||
        node?.type === 'ArrowFunctionExpression' ||
        node?.type === 'TSEmptyBodyFunctionExpression') &&
      // An assertion returns nothing: `asserts x is T`.
      !(
        node.returnType?.typeAnnotation.type === 'TSTypePredicate' &&
        node.returnType.typeAnnotation.asserts
      ) &&
      (booleanType(node.returnType?.typeAnnotation) || booleanValue(node.body));
    const member = (
      key: TSESTree.Node,
      computed: boolean,
      isBoolean: boolean,
    ) => {
      if (context.options[0]?.checkProperties && isBoolean)
        report(
          key,
          key.type === 'PrivateIdentifier' ? key.name : keyName(computed, key),
        );
    };
    const field = (node: TSESTree.PropertyDefinition) => {
      // An override keeps the name its base class chose.
      if (!node.override)
        member(
          node.key,
          node.computed,
          booleanType(node.typeAnnotation?.typeAnnotation) ||
            booleanValue(node.value) ||
            booleanFunction(node.value),
        );
    };
    const params = (node: TSESTree.FunctionLike) => {
      // A setter's parameter names the incoming value, not a question.
      if ('kind' in node.parent && node.parent.kind === 'set') return;
      for (const param of node.params) {
        if (param.type === 'TSParameterProperty') {
          const inner = param.parameter;
          const id = inner.type === 'AssignmentPattern' ? inner.left : inner;
          member(
            id,
            false,
            booleanType(
              (id as TSESTree.Identifier).typeAnnotation?.typeAnnotation,
            ) ||
              (inner.type === 'AssignmentPattern' && booleanValue(inner.right)),
          );
        } else if (param.type === 'Identifier') {
          if (booleanType(param.typeAnnotation?.typeAnnotation))
            report(param, param.name);
        } else if (
          param.type === 'AssignmentPattern' &&
          param.left.type === 'Identifier' &&
          booleanValue(param.right)
        ) {
          report(param.left, param.left.name);
        }
      }
    };
    return {
      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (node.id.type !== 'Identifier') return;
        if (
          booleanType(node.id.typeAnnotation?.typeAnnotation) ||
          booleanValue(node.init) ||
          booleanFunction(node.init)
        )
          report(node.id, node.id.name);
      },
      FunctionDeclaration(node: TSESTree.FunctionDeclaration) {
        if (node.id && booleanFunction(node)) report(node.id, node.id.name);
        params(node);
      },
      FunctionExpression: params,
      ArrowFunctionExpression: params,
      PropertyDefinition: field,
      MethodDefinition(node: TSESTree.MethodDefinition) {
        if (!node.override && node.kind !== 'set')
          member(node.key, node.computed, booleanFunction(node.value));
      },
      TSPropertySignature(node: TSESTree.TSPropertySignature) {
        member(
          node.key,
          node.computed,
          booleanType(node.typeAnnotation?.typeAnnotation),
        );
      },
      TSMethodSignature(node: TSESTree.TSMethodSignature) {
        if (node.kind !== 'set')
          member(
            node.key,
            node.computed,
            booleanType(node.returnType?.typeAnnotation),
          );
      },
    };
  },
});
