/** Reports an equality assertion between values of different primitive types, e.g. a string and a number. */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import { AST_NODE_TYPES, createRule } from '@interlace/eslint-devkit';
import { callAssertionOf } from '../utils/comparison';
import {
  docsUrl,
  findVariable,
  isFunction,
  message,
  some,
} from '../utils/test-ast';

type MessageIds = 'incompatible';
const NAME = 'no-incompatible-assertion-types';
interface TsType {
  flags: number;
  types?: TsType[];
}
interface Checker {
  getTypeAtLocation(node: unknown): TsType;
  getBaseTypeOfLiteralType(type: TsType): TsType;
  typeToString(type: TsType): string;
}

/** The primitive family of a type, by what it prints as. */
function category(type: TsType, checker: Checker): string | null {
  const text = checker.typeToString(type);
  if (/^(string|`.*`|".*")$/.test(text)) return 'string';
  if (/^(number|-?\d[\d.e+-]*)$/.test(text)) return 'number';
  if (/^(boolean|true|false)$/.test(text)) return 'boolean';
  if (/^(bigint|-?\d+n)$/.test(text)) return 'bigint';
  if (/^(unique )?symbol$/.test(text)) return 'symbol';
  if (/^(null|undefined|void)$/.test(text)) return 'nullish';
  // Only reached with a type checker, so the optional peer is installed.
  const { TypeFlags } = require('typescript') as typeof import('typescript');
  return type.flags & TypeFlags.Object ? 'object' : null;
}

export const noIncompatibleAssertionTypes = createRule<[], MessageIds>({
  name: NAME,
  meta: {
    interop: { runtimes: ['eslint'] },
    type: 'problem',
    docs: {
      url: docsUrl(NAME),
      description:
        'Disallow equality assertions between incompatible types (needs type information)',
    },
    messages: {
      incompatible: message(
        NAME,
        'Incompatible assertion types',
        '"{{actual}}" can never equal "{{expected}}", so this assertion cannot test what it says',
        'Compare values of the same type',
      ),
    },
    schema: [],
  },
  defaultOptions: [],
  createOnce(context: TSESLint.RuleContext<MessageIds, []>) {
    const patched = new Set<TSESLint.Scope.Variable>();
    const rootOf = (node: TSESTree.Node): TSESTree.Identifier | null => {
      let current = node;
      while (
        current.type === AST_NODE_TYPES.ChainExpression ||
        current.type === AST_NODE_TYPES.MemberExpression ||
        current.type === AST_NODE_TYPES.CallExpression
      )
        current =
          current.type === AST_NODE_TYPES.ChainExpression
            ? current.expression
            : current.type === AST_NODE_TYPES.MemberExpression
              ? current.object
              : current.callee;
      return current.type === AST_NODE_TYPES.Identifier ? current : null;
    };
    return {
      Program() {
        patched.clear();
      },
      // A stubbed method no longer has the return type the checker knows.
      'AssignmentExpression[operator="="]'(
        node: TSESTree.AssignmentExpression,
      ) {
        if (
          node.left.type !== AST_NODE_TYPES.MemberExpression ||
          !isFunction(node.right)
        )
          return;
        const root = rootOf(node.left);
        const variable = root && findVariable(context.sourceCode, root);
        if (variable) patched.add(variable);
      },
      'Program:exit'(program: TSESTree.Program) {
        const { sourceCode } = context;
        const services = sourceCode.parserServices as unknown as
          | {
              program?: { getTypeChecker(): Checker } | null;
              esTreeNodeToTSNodeMap: Map<TSESTree.Node, unknown>;
            }
          | undefined;
        if (!services?.program) return;
        const checker = services.program.getTypeChecker();
        const typeOf = (node: TSESTree.Node): TsType =>
          checker.getBaseTypeOfLiteralType(
            checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(node)),
          );
        const categories = (node: TSESTree.Node): Set<string> | null => {
          const type = typeOf(node);
          const members = type.types ?? [type];
          const found = members.map((member) => {
            // Any, Unknown, TypeParameter, IndexedAccess: nothing is known.
            const symbol = checker.typeToString(member);
            if (symbol === 'any' || symbol === 'unknown') return null;
            return category(member, checker);
          });
          return found.every((c): c is string => c !== null)
            ? new Set(found)
            : null;
        };
        const stable = (node: TSESTree.Node): boolean => {
          const root = rootOf(node);
          const variable = root && findVariable(sourceCode, root);
          if (!variable) return true;
          if (
            node.type === AST_NODE_TYPES.CallExpression &&
            patched.has(variable)
          )
            return false;
          // `let x; x = JSON.parse(s)` widens what the declared type says.
          return variable.references.every(
            (r) =>
              !r.isWrite() ||
              (!!r.writeExpr &&
                categories(r.writeExpr as TSESTree.Node) !== null),
          );
        };
        const visit = (node: TSESTree.Node): boolean => {
          if (node.type !== AST_NODE_TYPES.CallExpression) return false;
          const found = callAssertionOf(sourceCode, node);
          if (
            !found?.expected ||
            (found.comparison !== 'strict' && found.comparison !== 'deep') ||
            !stable(found.actual) ||
            !stable(found.expected)
          )
            return false;
          const a = categories(found.actual);
          const b = categories(found.expected);
          if (!a || !b) return false;
          const all = [...a, ...b];
          if (
            all.some((c) => c === 'object' || c === 'nullish') ||
            [...a].some((c) => b.has(c))
          )
            return false;
          context.report({
            node: found.matcher,
            messageId: 'incompatible',
            data: {
              actual: checker.typeToString(typeOf(found.actual)),
              expected: checker.typeToString(typeOf(found.expected)),
            },
          });
          return false;
        };
        some(sourceCode, program, visit);
      },
    };
  },
});
