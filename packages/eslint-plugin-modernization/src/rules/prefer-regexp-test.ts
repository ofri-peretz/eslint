/** Reports match/search/exec used only for its yes/no answer: RegExp#test says so and allocates nothing. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  propertyName,
  unwrapTypeSyntax,
  MessageIcons,
} from '@interlace/eslint-devkit';

type MessageIds = 'preferTest' | 'suggestTest';
type Kind = 'string' | 'regexp' | 'other' | 'unknown';
const URL =
  'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-modernization/docs/rules/prefer-regexp-test.md';

interface TsType {
  flags: number;
  types?: TsType[];
  symbol?: { name: string };
  intrinsicName?: string;
  isUnion(): boolean;
  isStringLiteral(): boolean;
  isTypeParameter(): boolean;
  getConstraint(): TsType | undefined;
  getBaseTypes?(): TsType[] | undefined;
}

/** A union is excluded only when no member could be what the call needs. */
function join(kinds: Kind[]): Kind[] {
  return [...new Set(kinds)];
}

function typeKinds(type: TsType): Kind[] {
  // `error` is what an unresolved name gets.
  if (['any', 'unknown', 'error'].includes(type.intrinsicName ?? ''))
    return ['unknown'];
  if (type.isTypeParameter()) {
    const constraint = type.getConstraint();
    return constraint ? typeKinds(constraint) : ['unknown'];
  }
  if (type.isUnion()) return join(type.types!.flatMap(typeKinds));
  if (type.intrinsicName === 'string' || type.isStringLiteral())
    return ['string'];
  if (
    type.symbol?.name === 'RegExp' ||
    type.getBaseTypes?.()?.some((base) => base.symbol?.name === 'RegExp')
  )
    return ['regexp'];
  return ['other'];
}

const NOT_TEXT = new Set([
  'TSBigIntKeyword',
  'TSBooleanKeyword',
  'TSNeverKeyword',
  'TSNullKeyword',
  'TSNumberKeyword',
  'TSObjectKeyword',
  'TSSymbolKeyword',
  'TSUndefinedKeyword',
  'TSVoidKeyword',
  'TSArrayType',
  'TSTypeLiteral',
  'TSTupleType',
  'TSFunctionType',
  'TSConstructorType',
]);

function annotationKinds(node: TSESTree.TypeNode | undefined): Kind[] {
  if (!node) return ['unknown'];
  if (node.type === AST_NODE_TYPES.TSStringKeyword) return ['string'];
  if (node.type === AST_NODE_TYPES.TSUnionType)
    return join(node.types.flatMap(annotationKinds));
  if (
    node.type === AST_NODE_TYPES.TSTypeReference &&
    node.typeName.type === AST_NODE_TYPES.Identifier
  ) {
    const { name } = node.typeName;
    if (name === 'String') return ['string'];
    if (name === 'RegExp') return ['regexp'];
    return [name === 'Array' || name === 'ReadonlyArray' ? 'other' : 'unknown'];
  }
  return [NOT_TEXT.has(node.type) ? 'other' : 'unknown'];
}

const isNewRegExp = (node: TSESTree.Node): boolean =>
  (node.type === AST_NODE_TYPES.NewExpression ||
    node.type === AST_NODE_TYPES.CallExpression) &&
  node.callee.type === AST_NODE_TYPES.Identifier &&
  node.callee.name === 'RegExp';

const regexLiteral = (node: TSESTree.Node): TSESTree.RegExpLiteral | null =>
  node.type === AST_NODE_TYPES.Literal && 'regex' in node
    ? (node as TSESTree.RegExpLiteral)
    : null;

export const preferRegexpTest = createRule<[], MessageIds>({
  name: 'prefer-regexp-test',
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'suggestion',
    fixable: 'code',
    hasSuggestions: true,
    docs: {
      url: URL,
      description:
        'Prefer RegExp#test() over match, search and exec when only existence is used',
    },
    messages: {
      preferTest: formatLLMMessage({
        icon: MessageIcons.PERFORMANCE,
        issueName: 'Match used as a boolean',
        description:
          '{{method}}() is used only to ask whether the text matches',
        severity: 'LOW',
        fix: 'Use RegExp#test()',
        documentationLink: URL,
      }),
      suggestTest: 'Switch to RegExp#test()',
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const isGlobal = (node: TSESTree.Node, name: string): boolean => {
      for (
        let s: TSESLint.Scope.Scope | null = context.sourceCode.getScope(node);
        s;
        s = s.upper
      )
        if (s.set.get(name)?.defs.length) return false;
      return true;
    };
    const initOf = (node: TSESTree.Identifier) => {
      for (
        let s: TSESLint.Scope.Scope | null = context.sourceCode.getScope(node);
        s;
        s = s.upper
      ) {
        const variable = s.set.get(node.name);
        if (variable)
          return variable.defs.length === 1 ? variable.defs[0] : null;
      }
      return null;
    };
    const kindsOf = (node: TSESTree.Node, depth = 0): Kind[] => {
      if (depth > 4) return ['unknown'];
      if (regexLiteral(node) || isNewRegExp(node)) return ['regexp'];
      switch (node.type) {
        case AST_NODE_TYPES.TemplateLiteral:
          return ['string'];
        case AST_NODE_TYPES.Literal:
          return [typeof node.value === 'string' ? 'string' : 'other'];
        case AST_NODE_TYPES.ArrayExpression:
        case AST_NODE_TYPES.ObjectExpression:
        case AST_NODE_TYPES.ArrowFunctionExpression:
        case AST_NODE_TYPES.FunctionExpression:
        case AST_NODE_TYPES.ClassExpression:
          return ['other'];
        case AST_NODE_TYPES.TSNonNullExpression:
          return kindsOf(node.expression, depth);
        case AST_NODE_TYPES.TSAsExpression:
        case AST_NODE_TYPES.TSSatisfiesExpression:
        case AST_NODE_TYPES.TSTypeAssertion: {
          const kinds = annotationKinds(node.typeAnnotation);
          return kinds.includes('unknown')
            ? kindsOf(node.expression, depth)
            : kinds;
        }
        case AST_NODE_TYPES.SequenceExpression:
          return kindsOf(node.expressions[node.expressions.length - 1], depth);
        case AST_NODE_TYPES.ConditionalExpression:
          return join([
            ...kindsOf(node.consequent, depth + 1),
            ...kindsOf(node.alternate, depth + 1),
          ]);
        case AST_NODE_TYPES.BinaryExpression:
          if (node.operator === '+') {
            const sides = [node.left, node.right].flatMap((side) =>
              kindsOf(side as TSESTree.Node, depth + 1),
            );
            if (sides.includes('string')) return ['string'];
          }
          break;
        case AST_NODE_TYPES.Identifier: {
          if (node.name === 'undefined' && isGlobal(node, 'undefined'))
            return ['other'];
          const def = initOf(node);
          if (!def) break;
          const name = def.name as TSESTree.Identifier;
          const annotated = annotationKinds(
            name.typeAnnotation?.typeAnnotation,
          );
          if (!annotated.includes('unknown')) return annotated;
          if (def.type === 'Variable' && def.parent?.kind === 'const') {
            const { init } = def.node as TSESTree.VariableDeclarator;
            if (init) {
              const kinds = kindsOf(init, depth + 1);
              if (!kinds.includes('unknown')) return kinds;
            }
          }
          break;
        }
        default:
          break;
      }
      const services = context.sourceCode.parserServices;
      if (!services?.program) return ['unknown'];
      const tsNode = services.esTreeNodeToTSNodeMap!.get(node);
      return typeKinds(
        services.program
          .getTypeChecker()
          .getTypeAtLocation(tsNode) as unknown as TsType,
      );
    };

    const isBooleanCall = (node: TSESTree.Node, child: TSESTree.Node) =>
      node.type === AST_NODE_TYPES.CallExpression &&
      node.callee.type === AST_NODE_TYPES.Identifier &&
      node.callee.name === 'Boolean' &&
      node.arguments[0] === child &&
      isGlobal(node, 'Boolean');
    const isNot = (node: TSESTree.Node): boolean =>
      node.type === AST_NODE_TYPES.UnaryExpression && node.operator === '!';
    const booleanUse = (node: TSESTree.Node): boolean => {
      const parent = node.parent as TSESTree.Node;
      if (isNot(parent) || isBooleanCall(parent, node)) return true;
      if (parent.type === AST_NODE_TYPES.LogicalExpression)
        return booleanUse(parent);
      return (
        (parent.type === AST_NODE_TYPES.IfStatement ||
          parent.type === AST_NODE_TYPES.ConditionalExpression ||
          parent.type === AST_NODE_TYPES.WhileStatement ||
          parent.type === AST_NODE_TYPES.DoWhileStatement ||
          parent.type === AST_NODE_TYPES.ForStatement) &&
        parent.test === node
      );
    };
    const negatedUse = (node: TSESTree.Node): boolean => {
      let current = node;
      while (
        current.parent &&
        (current.parent.type === AST_NODE_TYPES.LogicalExpression ||
          isBooleanCall(current.parent, current))
      )
        current = current.parent;
      return !!current.parent && isNot(current.parent);
    };

    /** `x.match(re).length` and `.length > 0`: the node to replace by the call. */
    const lengthCheck = (node: TSESTree.CallExpression) => {
      const member = node.parent;
      if (
        member?.type !== AST_NODE_TYPES.MemberExpression ||
        member.object !== node ||
        propertyName(member) !== 'length'
      )
        return null;
      const whole: TSESTree.Node =
        member.parent?.type === AST_NODE_TYPES.ChainExpression
          ? member.parent
          : member;
      if (negatedUse(whole)) return null;
      if (booleanUse(whole)) return { member, whole };
      const compare = whole.parent;
      return compare?.type === AST_NODE_TYPES.BinaryExpression &&
        compare.left === whole &&
        compare.operator === '>' &&
        compare.right.type === AST_NODE_TYPES.Literal &&
        compare.right.value === 0 &&
        !negatedUse(compare) &&
        booleanUse(compare)
        ? { member, whole: compare as TSESTree.Node }
        : null;
    };

    /** `search(re) !== -1`, `>= 0`, `=== -1`, `< 0`. */
    const searchCheck = (node: TSESTree.CallExpression) => {
      const compare = node.parent;
      if (
        compare?.type !== AST_NODE_TYPES.BinaryExpression ||
        compare.left !== node
      )
        return null;
      const { right, operator } = compare;
      const minusOne =
        right.type === AST_NODE_TYPES.UnaryExpression &&
        right.operator === '-' &&
        right.argument.type === AST_NODE_TYPES.Literal &&
        right.argument.value === 1;
      const zero = right.type === AST_NODE_TYPES.Literal && right.value === 0;
      if (
        (['!==', '!=', '>'].includes(operator) && minusOne) ||
        (operator === '>=' && zero)
      )
        return { compare, negate: false };
      if (
        (['===', '=='].includes(operator) && minusOne) ||
        (operator === '<' && zero)
      )
        return { compare, negate: true };
      return null;
    };

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const { callee } = node;
        if (
          node.optional ||
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.optional ||
          node.arguments.length !== 1 ||
          node.arguments[0].type === AST_NODE_TYPES.SpreadElement
        )
          return;
        const method = propertyName(callee);
        if (method !== 'match' && method !== 'search' && method !== 'exec')
          return;
        const length = lengthCheck(node);
        const search = searchCheck(node);
        if ((method === 'search') !== Boolean(search)) return;
        if (!search && !length && !booleanUse(node)) return;
        const argument = node.arguments[0] as TSESTree.Expression;
        const receiver = callee.object;
        const text = method === 'exec' ? argument : receiver;
        const pattern = method === 'exec' ? receiver : argument;
        const textKinds = kindsOf(text);
        const patternKinds = kindsOf(pattern);
        if (!textKinds.includes('unknown') && !textKinds.includes('string'))
          return;
        if (
          !patternKinds.includes('unknown') &&
          !patternKinds.includes('regexp')
        )
          return;

        const source =
          pattern.type === AST_NODE_TYPES.Identifier
            ? (initOf(pattern)?.node as TSESTree.VariableDeclarator | undefined)
                ?.init
            : pattern;
        const literal = source ? regexLiteral(source) : null;
        // `g` and `y` make test() stateful through lastIndex.
        const safe = !!literal && !/[gy]/.test(literal.regex.flags);
        const optional =
          method !== 'exec' &&
          unwrapTypeSyntax(receiver).type === AST_NODE_TYPES.ChainExpression;

        const fix: TSESLint.ReportFixFunction = (fixer) => {
          const { sourceCode } = context;
          const call =
            method === 'exec'
              ? `${sourceCode.text.slice(callee.object.range[0], callee.property.range[0])}${callee.computed ? "'test'" : 'test'}${sourceCode.text.slice(callee.property.range[1], node.range[1])}`
              : `${pattern.type === AST_NODE_TYPES.SequenceExpression ? `(${sourceCode.getText(pattern)})` : sourceCode.getText(pattern)}.test(${sourceCode.getText(receiver)})`;
          const target = length?.whole ?? search?.compare ?? node;
          const before = sourceCode.getTokenBefore(target);
          // `return!x.match(y)` needs the space the old text did not.
          const space =
            search?.negate &&
            before &&
            before.range[1] === target.range[0] &&
            /\w$/.test(before.value)
              ? ' '
              : '';
          return fixer.replaceText(
            target,
            `${space}${search?.negate ? '!' : ''}${call}`,
          );
        };
        const commented =
          context.sourceCode.getCommentsInside(
            (length?.whole ?? search?.compare ?? node) as TSESTree.Node,
          ).length > 0;
        const descriptor = {
          node: method === 'exec' ? callee.property : node,
          messageId: 'preferTest' as const,
          data: { method },
        };
        if (commented) context.report(descriptor);
        else if (!length && !optional && safe)
          context.report({ ...descriptor, fix });
        else
          context.report({
            ...descriptor,
            suggest: [{ messageId: 'suggestTest', fix }],
          });
      },
    };
  },
});
