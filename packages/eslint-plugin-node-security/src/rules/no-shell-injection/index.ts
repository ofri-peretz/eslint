/**
 * ESLint Rule: no-shell-injection
 * CWE-78: OS Command Injection
 *
 * Fires when child_process shell-execution functions receive a first
 * argument built via string concatenation or template literal expressions.
 *
 * Detection: structural-api. The rule checks the SHAPE of the first argument,
 * not what value flows into it. exec(`git ${cmd}`) fires regardless of what
 * `cmd` contains — the concatenation itself is the signal.
 *
 * Does NOT fire on:
 *   - exec('literal command') — static string, no injection surface
 *   - spawn('cmd', [args]) — args array is the safe parameterization form
 *   - exec(variable) — indirect; data-flow analysis required, out of scope
 *     (but `exec(cmd + args)` IS reported: the `+` is the concatenation)
 *   - a concatenation whose every interpolated value folds to a literal
 *     written in the same file (see below)
 *
 * ## The constant-folding exemption
 *
 * "The shape is the signal" is right up to the point where the shape is the
 * only thing looked at. `Shopify/cli` `bin/get-graphql-schemas.js:207`:
 *
 * ```js
 * const localDir = schema.repo === 'world' ? '//' : schema.repo
 * const localRepoDirectory = execSync(`/opt/dev/bin/dev cd --no-chdir ${localDir}`)
 * ```
 *
 * `schema` iterates a module-level table whose seven rows all hardcode
 * `repo: 'world'`, so both arms of the ternary are the literal `'//'` and the
 * command has exactly one possible spelling. There is no attacker and no
 * injected value — the interpolation is a `const` written six lines up.
 *
 * The rule now folds the interpolated expressions through `const` bindings,
 * ternaries, `+` concatenation and `for…of` table rows (`utils/constant-folding`),
 * and stays silent only when EVERY one of them resolves to a literal in this
 * file. Anything unresolved — a parameter, a call result, an import — still
 * reports, because unresolved is not the same as safe.
 */

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  formatLLMMessage,
  MessageIcons,
  resolveModuleBinding,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';

import { makeIsLiteralConstant } from '../../utils/constant-folding';
import { promisifiedFunction } from '../../utils/promisified-function';
import { findVariable } from '../../utils/provenance';

type MessageIds = 'shellInjection';
/**
 * Only report when the callee resolves to `child_process`.
 *
 * The rule matched on the callee's NAME alone, so every `.exec()` in the
 * ecosystem qualified — better-sqlite3's `db.exec(sql)` was reported as CWE-78
 * at CVSS 9.8, in a rule shipping at `error` in `recommended` with no options
 * to turn it off.
 */
export interface Options {
  /** Require the callee to resolve to child_process. Default: `true`. */
  requireModuleEvidence?: boolean;
}

type RuleOptions = [Options?];

/** Shell-execution functions from child_process that run the first arg as a shell command. */
const SHELL_EXEC_FUNCTIONS = new Set(['exec', 'execSync']);

/**
 * The spawn family runs its first argument as a program, NOT through a shell —
 * unless `shell` is set, which hands the whole string to `/bin/sh` and makes
 * these the same CWE-78 sink `exec` is. Node warns about this itself (DEP0190:
 * args under `shell: true` are concatenated, not escaped).
 *
 * Membership here is not on its own enough to report: `hasTruthyShellOption`
 * must also hold. Without a shell an interpolated program name is CWE-114, a
 * different weakness owned by `detect-child-process`, and reporting it here as
 * CWE-78 is the false positive this rule already paid for once.
 *
 * @protocol-constant The four `child_process` entry points that accept a
 * `shell` option. This is Node's published API surface, not a vocabulary: the
 * names are fixed by the module and nothing in a consumer's domain adds to
 * them. Letting a consumer shorten the set would blind the rule to a
 * shell-executed command in exactly the spelling they removed, which is the
 * CWE-78 case the rule exists for.
 */
const SHELL_OPTION_FUNCTIONS = new Set([
  'spawn',
  'spawnSync',
  'execFile',
  'execFileSync',
]);

/**
 * Does a call carry an options object whose `shell` is statically truthy?
 *
 * Every argument is scanned rather than a fixed index, because the options
 * object sits at a different position depending on whether an args array and/or
 * a callback is present (`execFile(cmd, args, opts, cb)`). The key is read with
 * `objectKeyName` so `{ 'shell': true }` and `{ ['shell']: true }` count too.
 * A non-literal value (`{ shell: useShell }`) is not statically truthy and is
 * left alone rather than guessed at.
 */
function hasTruthyShellOption(node: TSESTree.CallExpression): boolean {
  for (const arg of node.arguments) {
    if (arg.type !== AST_NODE_TYPES.ObjectExpression) continue;
    for (const prop of arg.properties) {
      if (prop.type !== AST_NODE_TYPES.Property) continue;
      if (objectKeyName(prop) !== 'shell') continue;
      const { value } = prop;
      // A no-substitution template literal is as static as a quoted string:
      // `{ shell: `/bin/bash` }` names a shell just as `{ shell: '/bin/bash' }`
      // does, and node accepts either. Treating only `Literal` as static made
      // the backtick form read as "not statically truthy", which returned false
      // and suppressed the report for an interpolated command handed to that
      // shell — a false negative on the exact CWE-78 this rule exists for.
      if (
        value.type === AST_NODE_TYPES.TemplateLiteral &&
        value.expressions.length === 0
      ) {
        // `raw`, not `cooked`, and `.some`, not `quasis[0]`. Both are about
        // branches that can never take their other side, which this package's
        // 100% gate rejects: with no expressions there is exactly one quasi,
        // so an index guard is dead, and `cooked` is nullable only for a
        // tagged template with a bad escape, which this is not. `raw` is a
        // plain string and is non-empty exactly when the shell path is.
        return value.quasis.some((q) => q.value.raw.length > 0);
      }
      if (value.type !== AST_NODE_TYPES.Literal) return false;
      // `shell: true`, or a shell named by path such as `shell: '/bin/bash'`.
      return (
        value.value === true ||
        (typeof value.value === 'string' && value.value.length > 0)
      );
    }
  }
  return false;
}

/**
 * A part of a built command that can only be a number, so it cannot carry a
 * shell metacharacter.
 *
 * nest-cli's tree-kill runs `execSync('taskkill /pid ' + pid + ' /T /F')` with
 * `pid: number`. A number interpolates as digits (or `NaN`/`Infinity`), so the
 * command has no injectable part, but the rule only cleared literals and
 * reported it. The evidence is the declared type (`: number`), a numeric
 * coercion (`Number(x)`, `parseInt(x)`, `+x`), or a numeric literal. A wider
 * type, a union with `string`, or no annotation still reports.
 *
 * @protocol-constant JavaScript's own global numeric coercion functions. The set
 *   is fixed by the language, not by a naming habit, so no option needs to
 *   extend it.
 */
const NUMERIC_COERCIONS = new Set(['Number', 'parseInt', 'parseFloat']);

function isNumberAnnotated(def: { name: TSESTree.Node }): boolean {
  // A parameter or variable def's name is always its bound Identifier.
  return (
    (def.name as TSESTree.Identifier).typeAnnotation?.typeAnnotation.type ===
    AST_NODE_TYPES.TSNumberKeyword
  );
}

function makeIsNumericValued(
  sourceCode: TSESLint.SourceCode,
): (node: TSESTree.Node) => boolean {
  return (node) => {
    // Every unary operator yields a number, a boolean, `undefined` or a
    // `typeof` keyword: none of them can carry a shell metacharacter.
    if (node.type === AST_NODE_TYPES.UnaryExpression) return true;
    if (node.type === AST_NODE_TYPES.CallExpression) {
      const callee = node.callee;
      if (callee.type === AST_NODE_TYPES.Identifier) {
        // A local function named `Number` is not the global.
        const variable = findVariable(sourceCode, callee);
        return (
          NUMERIC_COERCIONS.has(callee.name) &&
          (variable === null || variable.defs.length === 0)
        );
      }
      return (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        sourceCode.getText(callee.object) === 'Number' &&
        NUMERIC_COERCIONS.has(propertyName(callee) ?? '')
      );
    }
    if (node.type !== AST_NODE_TYPES.Identifier) return false;
    const variable = findVariable(sourceCode, node);
    return (
      variable !== null &&
      variable.defs.length > 0 &&
      variable.defs.every(isNumberAnnotated)
    );
  };
}

function isStringConcatOrTemplate(node: TSESTree.Node): boolean {
  // A template with no expressions is let through too: `isLiteralConstant`
  // folds it to a literal and clears it.
  if (node.type === AST_NODE_TYPES.TemplateLiteral) return true;
  // Any `+`, whatever its operands. `exec(cmd + args)` — two identifiers, no
  // literal in sight — is the exact shape this rule's own message cites, and
  // it was silent: the operand-type test demanded a literal or template on one
  // side. The first argument of a shell call is a command string, so a `+`
  // there concatenates; when every operand folds to a literal written in this
  // file, `isLiteralConstant` still clears it.
  return node.type === AST_NODE_TYPES.BinaryExpression && node.operator === '+';
}

export const noShellInjection = createRule<RuleOptions, MessageIds>({
  name: 'no-shell-injection',
  /**
   * A test invoking its own build script — `execSync(`npm run sam:build:${suffix}`)` — composes the command from its own fixture data, not from anything a caller supplies.
   *
   * Found on alphagov/govuk-mobile-backend, which runs eslint-plugin-security
   * and would have seen this as added noise rather than added coverage.
   */
  skipTestFiles: true,
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-shell-injection.md',
      description: 'Disallow concatenated or templated shell command arguments',
      cwe: 'CWE-78',
      cvss: 9.8,
    },
    messages: {
      shellInjection: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'OS Command Injection (CWE-78)',
        cwe: 'CWE-78',
        description:
          'Shell command built via string concatenation or template literal. An attacker who controls any interpolated value can execute arbitrary OS commands.',
        severity: 'CRITICAL',
        fix: 'Use spawn(cmd, [arg1, arg2]) with separate arguments instead of exec(cmd + args). Never build shell commands via string interpolation.',
        documentationLink:
          'https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          requireModuleEvidence: {
            type: 'boolean',
            default: true,
            description:
              'Only report when the callee resolves to child_process. Turning ' +
              'this off restores the pre-2026-08 behaviour, where any callee ' +
              'named exec/execSync/spawn was treated as a shell sink — which ' +
              'reported better-sqlite3 db.exec(sql) as CWE-78 at CVSS 9.8.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ requireModuleEvidence: true }],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let isLiteralConstant: (node: TSESTree.Node) => boolean;
    let isNumericValued: (node: TSESTree.Node) => boolean;
    let requireModuleEvidence: boolean;
    return {
      before() {
        const [options = {}] = currentOptions();
        isLiteralConstant = makeIsLiteralConstant(context.sourceCode);
        isNumericValued = makeIsNumericValued(context.sourceCode);
        ({ requireModuleEvidence = true } = options);
      },
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;

        // The name `exec` is not evidence that this is child_process.
        //
        // A spelled name made EVERY `.exec()` in the ecosystem match:
        // better-sqlite3's `db.exec(sql)`, knex, and any local helper. Probed on
        // the shipped rule, this reported CVSS 9.8 "Shell command injection" on
        // a SQLite DDL statement — while detect-child-process, which does
        // resolve the binding, stayed correctly quiet on the same file.
        //
        // And it lost the other direction: `const { exec: run } =
        // require('node:child_process'); run(cmd)` IS child_process's exec,
        // spelled `run`. The export the callee resolves to names the function;
        // its local spelling does not. Same doctrine as the rest of this
        // ecosystem: a rule decides on a resolved binding, never on a spelling.
        //
        // `promisify(exec)` runs the same shell, so the wrapped function is
        // the one to resolve.
        const called =
          promisifiedFunction(context.sourceCode, callee) ?? callee;
        const binding = resolveModuleBinding(
          called,
          context.sourceCode.getScope(called),
        );
        const resolved =
          binding?.module === 'child_process' && binding.path.length === 1
            ? binding.path[0]
            : null;
        // `requireModuleEvidence: false` restores the spelling fallback for a
        // callee the resolver cannot trace — `exec(cmd)` with no import.
        const spelled =
          callee.type === AST_NODE_TYPES.Identifier
            ? callee.name
            : callee.type === AST_NODE_TYPES.MemberExpression
              ? propertyName(callee)
              : null;
        const fnName = resolved ?? (requireModuleEvidence ? null : spelled);

        if (!fnName) return;

        // `exec`/`execSync` are always a shell. The spawn family is a shell
        // only when it is asked to be — see SHELL_OPTION_FUNCTIONS.
        const runsAShell =
          SHELL_EXEC_FUNCTIONS.has(fnName) ||
          (SHELL_OPTION_FUNCTIONS.has(fnName) && hasTruthyShellOption(node));
        if (!runsAShell) return;

        /**
         * Every part folds to a literal written in this file, or can only be a
         * number: there is nothing for an attacker to supply.
         */
        const isSafePart = (part: TSESTree.Node): boolean => {
          if (isLiteralConstant(part) || isNumericValued(part)) return true;
          if (part.type === AST_NODE_TYPES.TemplateLiteral) {
            return part.expressions.every(isSafePart);
          }
          if (part.type !== AST_NODE_TYPES.BinaryExpression) return false;
          // Only `+` can build a string. Every other binary operator yields
          // a number or a boolean.
          return (
            part.operator !== '+' ||
            (isSafePart(part.left) && isSafePart(part.right))
          );
        };

        /** A built string whose parts are not all literal or numeric. */
        const isInjectable = (arg: TSESTree.Node): boolean =>
          isStringConcatOrTemplate(arg) && !isSafePart(arg);

        const firstArg = node.arguments[0];
        if (firstArg && isInjectable(firstArg)) {
          context.report({ node: firstArg, messageId: 'shellInjection' });
        }

        // With a shell, the args array is NOT a safe argv. Node joins it into
        // the single string it hands the shell, without escaping, so
        // `spawn('git', [`clone ${userRepo}`], { shell: true })` is the same
        // injection as putting the interpolation in the command itself — and
        // it is the shape people reach for *believing* the array makes it safe.
        // Only the spawn family takes an args array; exec/execSync take the
        // options object second, so restricting this to SHELL_OPTION_FUNCTIONS
        // keeps `exec(cmd, { env })` from being read as argv.
        if (SHELL_OPTION_FUNCTIONS.has(fnName)) {
          const argsArray = node.arguments[1];
          if (argsArray?.type === AST_NODE_TYPES.ArrayExpression) {
            for (const element of argsArray.elements) {
              if (element && isInjectable(element)) {
                context.report({ node: element, messageId: 'shellInjection' });
              }
            }
          }
        }
      },
    };
  },
});
