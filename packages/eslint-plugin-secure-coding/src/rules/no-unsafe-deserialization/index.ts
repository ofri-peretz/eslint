/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unsafe-deserialization
 * Detects unsafe deserialization of untrusted data (CWE-502)
 *
 * Unsafe deserialization occurs when untrusted data is deserialized in a way that
 * allows attackers to execute arbitrary code or manipulate application logic.
 * This includes:
 * - Using dangerous deserialization libraries
 * - Strings handed to setTimeout/setInterval, which the engine compiles
 * - YAML/XML parsers that can execute code
 * - Unsafe use of serialization libraries
 *
 * `eval()` and the `Function` constructor are NOT reported here. They turn a
 * string into running code, which is code injection (CWE-95), not the
 * revival of a serialized object (CWE-502), and `node-security/
 * detect-eval-with-expression` owns them. Two rules reporting the same call
 * under two CWEs doubled every such finding in a combined run.
 *
 * False Positive Reduction:
 * This rule uses security utilities to reduce false positives by detecting:
 * - Safe deserialization patterns
 * - Input validation and sanitization
 * - JSDoc annotations (@safe, @validated)
 * - Trusted deserialization libraries
 */
import { readFileSync } from 'node:fs';
import { dirname, join as pathJoin } from 'node:path';

import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  createRule,
  isStaticExpression,
  resolveModuleBinding,
  unwrapTypeSyntax,
  namesOneOf,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import {
  createSafetyChecker,
  type SecurityRuleOptions,
} from '@interlace/eslint-devkit';

type MessageIds =
  | 'unsafeDeserialization'
  | 'dangerousEvalUsage'
  | 'unsafeYamlParsing'
  | 'useSafeDeserializer';

export interface Options extends SecurityRuleOptions {
  /** Dangerous deserialization functions to detect */
  dangerousFunctions?: string[];

  /**
   * Accepted so existing configurations keep validating. It has never changed
   * a verdict: the set it fed was written and never read.
   */
  validationFunctions?: string[];

  /**
   * js-yaml schema exports that make `load` inert. REPLACES the built-in list.
   * Default: DEFAULT_SAFE_YAML_SCHEMAS
   */
  safeYamlSchemas?: string[];

  /** Extra safe js-yaml schema exports, ON TOP of the built-ins. Default: [] */
  additionalSafeYamlSchemas?: string[];

  /**
   * Packages whose parse entry point cannot execute code or instantiate a type
   * the payload names. REPLACES the built-in list.
   * Default: DEFAULT_NON_EXECUTING_PACKAGES
   */
  nonExecutingPackages?: string[];

  /** Extra non-executing packages, ON TOP of the built-ins. Default: [] */
  additionalNonExecutingPackages?: string[];
}

type RuleOptions = [Options?];

/**
 * Timer functions that double as an implied-`eval` sink — but only when the
 * first argument is a string. `setTimeout(fn, 0)` is a scheduler, not a
 * deserializer.
 */
/**
 * Names that turn a string into running code. That is code injection
 * (CWE-95), not deserialization, and `node-security/detect-eval-with-expression`
 * owns it: it already resolves the global binding, the `globalThis.eval` /
 * `window.eval` spellings and the `Function` constructor. This rule stays
 * silent on them so a call is reported once, under the right class.
 *
 * Applies to the bare name and to any receiver: `client.eval(lua)` was never a
 * JavaScript sink, and `window.eval(x)` belongs to the owner.
 */
const CODE_INJECTION_SINKS: ReadonlySet<string> = new Set(['eval', 'Function']);

const TIMER_FUNCTIONS = new Set(['setTimeout', 'setInterval']);

/**
 * Package → the exports of it that execute or revive arbitrary code.
 *
 * Resolved through ESLint's scope analysis, NOT through the spelling of the
 * local binding. The name-based check this supplements asks whether the
 * receiver identifier is literally called `yaml` / `js-yaml` / `node-serialize`,
 * which is a test of how the author chose to name a variable:
 *
 *   import yaml   from 'js-yaml'; yaml.load(req.body.doc)     reported
 *   import jsyaml from 'js-yaml'; jsyaml.load(req.body.doc)   SILENT
 *   import { load } from 'js-yaml'; load(req.body.doc)        SILENT
 *
 * All three are the same sink. The second spelling is the UMD global the
 * package itself ships; the third is the form js-yaml's own v4 README uses.
 */
const MODULE_SINKS: Readonly<Record<string, ReadonlySet<string>>> = {
  // `safeLoad` binds the schema with no `!!js/function` tag — deliberately absent.
  'js-yaml': new Set(['load', 'loadAll']),
  'node-serialize': new Set(['unserialize']),
  // funcster exists to turn JSON back into live functions.
  funcster: new Set(['deserialize', 'deepDeserialize']),
  v8: new Set(['deserialize']),
};

/**
 * Packages whose parse entry point provably cannot execute code or instantiate
 * a type the payload names.
 *
 * `yaml` (eemeli/yaml) is a pure YAML 1.2 parser with no function tag — it is
 * NOT js-yaml, and the two are told apart only by resolving the import. Under
 * the receiver-name check `const YAML = require('yaml'); YAML.parse(text)` was
 * CWE-502 at CVSS 9.8 purely because the variable is spelled `YAML`.
 *
 * The argument is the one this file already makes for `JSON.parse`: a parser
 * that cannot execute its input is the REMEDIATION, not the finding.
 */
/**
 * Sinks with no safe input at all, so the provenance question does not arise.
 *
 * `node-serialize`'s `unserialize` and `funcster`'s deserializers exist to turn
 * data back into executable functions — that is their advertised feature, not a
 * misuse. There is no value you can pass them that is safe unless you already
 * control it as code, in which case you would not be deserializing it.
 *
 * `js-yaml`'s `load` is deliberately NOT here: loading a repo-local file with it
 * is ordinary and correct, so it stays gated on untrusted input.
 */
const ALWAYS_UNSAFE_MODULES: ReadonlySet<string> = new Set([
  'node-serialize',
  'funcster',
]);

/**
 * js-yaml schemas that define no JS-instantiating tag. Pinning one of these
 * makes `load` inert — it is what `safeLoad` did before v4 removed it.
 * `DEFAULT_SCHEMA` is deliberately absent from the DEFAULT: it is safe in v4
 * and was not in v3, and the rule cannot see which major is installed.
 *
 * That last sentence is the reason this is an option and not a constant. A
 * repository pinned to js-yaml v4 KNOWS which major is installed, and
 * `yaml.load(x, { schema: yaml.DEFAULT_SCHEMA })` is safe there — but the rule
 * cannot know it, so before the option the only remedy on that line was a
 * disable comment. Set `additionalSafeYamlSchemas: ['DEFAULT_SCHEMA']` on a
 * v4-pinned repo instead.
 */
/**
 * The major version a package is declared at in the nearest manifest.
 *
 * dwp/govuk-casa — the UK Department for Work and Pensions' service framework —
 * pins js-yaml 4.1.0 and calls `load()` on its own translation files. That was
 * the single finding on 156 files, and it was wrong: v4's `load` is what v3
 * called `safeLoad`.
 *
 * Walks up from the linted file rather than trusting `cwd`, so a package inside
 * a monorepo reads its own manifest. Cached per directory: a lint run asks this
 * once per file and the answer cannot change mid-run.
 *
 * Returns 0 when nothing declares the package, which keeps the old behaviour
 * for a file that is not part of a project at all.
 */
const majorCache = new Map<string, number>();

function declaredMajorFrom(startDir: string, pkg: string): number {
  const cacheKey = `${startDir}\u0000${pkg}`;
  const cached = majorCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let dir = startDir;
  let found = 0;
  for (let depth = 0; depth < 12; depth++) {
    try {
      const manifest = JSON.parse(
        readFileSync(pathJoin(dir, 'package.json'), 'utf8'),
      ) as Record<string, Record<string, string> | undefined>;
      const range =
        manifest.dependencies?.[pkg] ??
        manifest.devDependencies?.[pkg] ??
        manifest.peerDependencies?.[pkg];
      if (typeof range === 'string') {
        const digits = /(\d+)/.exec(range);
        if (digits !== null) found = Number(digits[1]);
        break;
      }
    } catch {
      // No manifest here, or unreadable — keep walking up.
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  majorCache.set(cacheKey, found);
  return found;
}

const DEFAULT_SAFE_YAML_SCHEMAS = [
  'JSON_SCHEMA',
  'CORE_SCHEMA',
  'FAILSAFE_SCHEMA',
];

const DEFAULT_NON_EXECUTING_PACKAGES = [
  'yaml',
  'bson',
  'cbor',
  'msgpackr',
  '@msgpack/msgpack',
  'protobufjs',
];

/**
 * True when the expression can only evaluate to a string, i.e. the argument
 * would actually be compiled by `setTimeout` / `setInterval`. A function
 * reference, an arrow function, or anything else is never implied-eval.
 */
function isStringValued(arg: TSESTree.Node | undefined): boolean {
  if (!arg) return false;
  if (arg.type === 'Literal') return typeof arg.value === 'string';
  if (arg.type === 'TemplateLiteral') return true;
  if (arg.type === 'BinaryExpression' && arg.operator === '+') {
    return isStringValued(arg.left) || isStringValued(arg.right);
  }
  return false;
}

/** Does a member chain read a property called `name` on its way to the root? */
function receiverPassesThrough(node: TSESTree.Node, name: string): boolean {
  let current: TSESTree.Node = node;
  while (current.type === 'MemberExpression') {
    if (propertyName(current) === name) return true;
    current = current.object;
  }
  return false;
}

export const noUnsafeDeserialization = createRule<RuleOptions, MessageIds>({
  name: 'no-unsafe-deserialization',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-unsafe-deserialization.md',
      description: 'Detects unsafe deserialization of untrusted data',
      cwe: 'CWE-502',
    },
    fixable: 'code',
    hasSuggestions: true,
    messages: {
      unsafeDeserialization: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unsafe Deserialization',
        cwe: 'CWE-502',
        description:
          'Unsafe deserialization of untrusted data (incl. model/tool output)',
        severity: '{{severity}}',
        fix: '{{safeAlternative}} | validate model/tool output via schema and size limits',
        documentationLink: 'https://cwe.mitre.org/data/definitions/502.html',
      }),
      dangerousEvalUsage: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Implied eval() through a timer string',
        cwe: 'CWE-502',
        description:
          'A string handed to setTimeout/setInterval is compiled and run as code (code execution vulnerability)',
        severity: 'CRITICAL',
        fix: 'Use JSON.parse() or safe deserialization libraries',
        documentationLink: 'https://cwe.mitre.org/data/definitions/502.html',
      }),
      unsafeYamlParsing: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unsafe YAML Parsing',
        cwe: 'CWE-502',
        description: 'YAML parsing may execute code during deserialization',
        severity: 'HIGH',
        fix: 'Use yaml.safeLoad() or disable code execution',
        documentationLink:
          'https://www.npmjs.com/package/js-yaml#loadstr---options-',
      }),
      useSafeDeserializer: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Safe Deserializer',
        description: 'Use safe deserialization libraries',
        severity: 'LOW',
        fix: 'Use JSON.parse, safe-json-parse, or validated libraries',
        documentationLink: 'https://www.npmjs.com/package/safe-json-parse',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          dangerousFunctions: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'setTimeout',
              'setInterval',
              'unserialize',
              'deserialize',
              'parseUnsafe',
            ],
            description:
              'Functions that execute or deserialize untrusted input',
          },
          validationFunctions: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'validateInput',
              'sanitizeData',
              'checkSchema',
              'validateSchema',
            ],
            description:
              'No effect: accepted so existing configurations keep validating. The rule never read it.',
          },
          trustedSanitizers: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Additional function names to consider as safe deserializers',
          },
          trustedAnnotations: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Additional JSDoc annotations to consider as safe markers',
          },
          strictMode: {
            type: 'boolean',
            default: false,
            description: 'Disable all false positive detection (strict mode)',
          },
          safeYamlSchemas: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_SAFE_YAML_SCHEMAS,
            description:
              'js-yaml schema exports that make `load` inert, matched against a resolved js-yaml binding. Add DEFAULT_SCHEMA on a repository pinned to js-yaml v4. Replaces the built-in list.',
          },
          additionalSafeYamlSchemas: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra safe js-yaml schema exports, on top of `safeYamlSchemas`.',
          },
          nonExecutingPackages: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_NON_EXECUTING_PACKAGES,
            description:
              'Packages whose parse entry point cannot execute code or instantiate a payload-named type, matched against a resolved import binding. Replaces the built-in list.',
          },
          additionalNonExecutingPackages: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra non-executing packages, on top of `nonExecutingPackages`.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      dangerousFunctions: [
        'setTimeout',
        'setInterval',
        'unserialize',
        'deserialize',
        'parseUnsafe',
      ],
      trustedSanitizers: [],
      trustedAnnotations: [],
      strictMode: false,
      safeYamlSchemas: DEFAULT_SAFE_YAML_SCHEMAS,
      additionalSafeYamlSchemas: [],
      nonExecutingPackages: DEFAULT_NON_EXECUTING_PACKAGES,
      additionalNonExecutingPackages: [],
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let dangerousFunctions: string[];
    let trustedSanitizers: string[];
    let trustedAnnotations: string[];
    let strictMode: boolean;
    let safeYamlSchemas: string[];
    let additionalSafeYamlSchemas: string[];
    let nonExecutingPackages: string[];
    let additionalNonExecutingPackages: string[];
    let safeSchemas: Set<string>;
    let inertPackages: Set<string>;
    let sourceCode: Readonly<TSESLint.SourceCode>;
    let safetyChecker: {
      isSafe(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
      isSanitized(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
      hasAnnotation(
        node: TSESTree.Node,
        context: TSESLint.RuleContext<string, unknown[]>,
      ): boolean;
    };
    let untrustedVariables: Set<string>;

    /**
     * Check if this is a dangerous deserialization function
     */
    /**
     * `yaml.load(text, { schema: yaml.JSON_SCHEMA })` — the loader constrained
     * to a schema with no `!!js/function`, `!!js/regexp` or `!!js/undefined`
     * tag.
     *
     * This is the remediation js-yaml's own v4 migration guide gives in place
     * of v3's `safeLoad`, and reporting it tells the user to fix code that is
     * already fixed. The schema is resolved back to the js-yaml export rather
     * than matched on the spelling of the property value.
     */
    const pinsSafeYamlSchema = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const optionsArg = node.arguments[1];
      if (optionsArg?.type !== 'ObjectExpression') return false;
      return optionsArg.properties.some((property) => {
        // `{ schema: S }`, `{ 'schema': S }` and `{ ['schema']: S }` are the same
        // option; a spread or a dynamic key names nothing this can read.
        if (
          property.type !== 'Property' ||
          objectKeyName(property) !== 'schema'
        ) {
          return false;
        }
        const schema = resolveModuleBinding(
          property.value,
          sourceCode.getScope(property.value),
        );
        return (
          schema?.module === 'js-yaml' &&
          safeSchemas.has(schema.path.at(-1) ?? '')
        );
      });
    };

    const isDangerousDeserialization = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const callee = node.callee;

      // Module identity first, because it is EVIDENCE where the checks below
      // are inference from a spelling. A resolved binding settles the question
      // in both directions: `js-yaml`'s `load` is a sink however the import was
      // named, and the `yaml` package's `parse` is not one however it was named.
      const binding = resolveModuleBinding(callee, sourceCode.getScope(callee));
      if (binding) {
        // `some` over the whole export path rather than only its last segment:
        // an empty path (the module root, `import serialize from 'x'; x(…)`)
        // then needs no separate undefined case, and `pkg.default.load` — the
        // interop shape a CJS/ESM bridge produces — resolves the same as
        // `pkg.load`.
        const sinks = MODULE_SINKS[binding.module];
        if (sinks && binding.path.some((segment) => sinks.has(segment))) {
          // js-yaml v4 made `load` inert by default: DEFAULT_SCHEMA carries no
          // `!!js/function` tag, and the unsafe v3 `load` is gone. The comment
          // on DEFAULT_SAFE_YAML_SCHEMAS used to say the rule "cannot see which
          // major is installed" — it can. The manifest declares it.
          if (
            binding.module === 'js-yaml' &&
            declaredMajorFrom(dirname(context.filename), 'js-yaml') >= 4
          ) {
            return false;
          }
          return !pinsSafeYamlSchema(node);
        }
        if (inertPackages.has(binding.module)) return false;
      }

      // `eval(x)` / `Function(x)` belong to detect-eval-with-expression.
      if (
        callee.type === 'Identifier' &&
        CODE_INJECTION_SINKS.has(callee.name)
      ) {
        return false;
      }

      // Check for dangerous function calls
      if (
        callee.type === 'Identifier' &&
        dangerousFunctions.includes(callee.name)
      ) {
        // `setTimeout` / `setInterval` are only a code-execution sink in their
        // implied-eval form — when the FIRST argument is a *string* that the
        // engine compiles. `setTimeout(callback, 1000)` is the ordinary timer
        // form and is not deserialization of anything.
        //
        // Without this gate the rule reported
        // `await new Promise(resolve => setTimeout(resolve, 1000))` at CVSS
        // 9.8 CRITICAL, because `resolve` is an enclosing arrow-function
        // parameter and every parameter is treated as untrusted input.
        if (TIMER_FUNCTIONS.has(callee.name)) {
          return isStringValued(node.arguments[0]);
        }
        // These names are only sinks as GLOBALS. `Function` imported from
        // `aws-cdk-lib/aws-lambda` is an AWS Lambda construct that deploys a
        // handler — `new Function(this, id, { runtime: Runtime.PYTHON_3_11 })` is
        // how every CDK stack declares one, and it compiles nothing. Same for a
        // local `deserialize` a project defines itself: the spelling is shared, the
        // behaviour is not.
        if (!isGlobalBinding(callee)) return false;
        return true;
      }

      // Check for member expressions like yaml.load, serialize.unserialize
      if (callee.type === 'MemberExpression') {
        // `yaml['load'](text)` deserialises exactly what `yaml.load` does.
        const memberName = propertyName(callee) ?? '';
        const objectName =
          callee.object.type === 'Identifier' ? callee.object.name : '';

        // `super.deserialize(context)` / `this.deserialize(context)` is a class
        // *implementing* a (de)serialization protocol and chaining to its own
        // base implementation — webpack's serialization layer does this in
        // every Dependency subclass. The argument is the framework's own
        // context object, not attacker-controlled data.
        if (
          callee.object.type === 'Super' ||
          callee.object.type === 'ThisExpression'
        ) {
          return false;
        }

        // Same implied-eval reasoning as above for `window.setTimeout(...)`.
        if (TIMER_FUNCTIONS.has(memberName)) {
          return isStringValued(node.arguments[0]);
        }

        // `JSON.parse` does not execute its input — it is the REMEDIATION this
        // rule's own message recommends — and stays exempt even when a consumer
        // puts `parse` on `dangerousFunctions`. A `yaml.safeLoad` arm used to sit
        // here too: `safeLoad` is on no sink list, so it was unreachable under
        // every default, and it keyed on the receiver's local NAME.
        if (objectName === 'JSON' && memberName === 'parse') {
          return false;
        }

        // `x.eval(...)` / `x.Function(...)`: on a global object this is the
        // code-injection sink the owner rule reports (`window.eval`,
        // `globalThis.eval`); on any other receiver it is a library's own API
        // (`client.eval(luaScript)` is Redis EVAL, not JavaScript). Neither is
        // deserialization.
        if (CODE_INJECTION_SINKS.has(memberName)) return false;

        // Check dangerous methods
        if (dangerousFunctions.includes(memberName)) {
          // `deserialize` is on the list by SPELLING, and every serialization
          // protocol spells its method that way. A receiver the class holds
          // (`this.deserializer`) or the function constructed (`new X()`) is a
          // collaborator the project owns, not a package that revives code.
          if (isProjectOwnedReceiver(callee.object)) return false;
          // `config.transformer.input.deserialize(raw)`: a data transformer is the
          // codec the application chose for its own wire format (tRPC, superjson),
          // reached through a property named `transformer`.
          // Only with evidence in the file: the module imports or requires tRPC or
          // superjson. A `transformer` property alone could hold anything.
          if (
            memberName === 'deserialize' &&
            receiverPassesThrough(callee.object, 'transformer') &&
            loadsTransformerPackage()
          ) {
            return false;
          }
          return true;
        }

        // Check dangerous libraries
        if (
          [
            'yaml',
            'js-yaml',
            'node-serialize',
            'serialize-javascript',
          ].includes(objectName.toLowerCase()) &&
          ['load', 'parse', 'unserialize', 'deserialize'].includes(memberName)
        ) {
          return true;
        }
      }

      // A `require('node-serialize')` call used to count as a sink here. Its
      // only argument is the module-name literal, which is never untrusted, so
      // the finding it enabled could not be reported; the require is resolved
      // where it matters, through `resolveModuleBinding` above.
      return false;
    };

    /**
     * Check if input comes from untrusted source
     */
    const isUntrustedInput = (inputNode: TSESTree.Node): boolean => {
      // `x as string` reads exactly what `x` reads — the cast is erased at compile
      // time. Without this the walker falls through to its null/false default, and
      // Express types `req.query.q` as `string | string[] | ParsedQs | undefined`,
      // so a TypeScript handler MUST write the cast to compile. Every suite here
      // was written without one, which is why the gap survived review.
      const bare = unwrapTypeSyntax(inputNode);
      if (bare !== inputNode) return isUntrustedInput(bare);

      // Concatenations and template literals carry their operands' trust:
      // `setTimeout("alert(" + userCode + ")", 100)` is implied eval on
      // untrusted input even though the argument node itself is a
      // BinaryExpression rather than an Identifier.
      if (inputNode.type === 'BinaryExpression' && inputNode.operator === '+') {
        return (
          isUntrustedInput(inputNode.left) || isUntrustedInput(inputNode.right)
        );
      }
      if (inputNode.type === 'TemplateLiteral') {
        return inputNode.expressions.some((e: TSESTree.Expression) =>
          isUntrustedInput(e),
        );
      }

      // `eval(await res.text())` was silent while `eval(param)` reported —
      // the more obviously dangerous form was the one being missed, because
      // neither AwaitExpression nor CallExpression was ever unwrapped.
      if (inputNode.type === 'AwaitExpression') {
        return isUntrustedInput(inputNode.argument);
      }
      if (inputNode.type === 'CallExpression') {
        const callee = inputNode.callee;
        // A computed callee (`x[k]()`) names no method, so only its receiver
        // can carry provenance — `namesOneOf(null, …)` is false for both lists.
        if (callee.type === 'MemberExpression') {
          // Reading a response or a request body yields remote bytes.
          if (
            namesOneOf(propertyName(callee), [
              'text',
              'json',
              'arrayBuffer',
              'formData',
              'blob',
            ])
          ) {
            return true;
          }
          // @vocabulary Node fs API
          if (namesOneOf(propertyName(callee), ['readFile', 'readFileSync'])) {
            return true;
          }
          // A method call carries its RECEIVER's provenance.
          //
          //   serialize.unserialize(Buffer.from(req.cookies.session, 'base64').toString())
          //
          // is the node-serialize RCE exactly as CVE-2017-5941 was written, and
          // it was silent: the walker recursed into a call's ARGUMENTS but
          // never into the object it was called on, so `.toString()` — and
          // equally `.trim()`, `.replace()`, `.split()`, every string method a
          // handler puts between the request and the sink — erased the taint.
          if (isUntrustedInput(callee.object)) {
            return true;
          }
        }
        // `join(...req.body.parts)` passes the request's own elements, so a
        // spread carries what it spreads.
        return inputNode.arguments.some((arg) =>
          isUntrustedInput(arg.type === 'SpreadElement' ? arg.argument : arg),
        );
      }

      // Check for MemberExpression patterns like req.body, req.query, etc.
      if (inputNode.type === 'MemberExpression') {
        if (
          inputNode.object.type === 'Identifier' &&
          inputNode.object.name === 'req'
        ) {
          return true;
        }
        if (
          inputNode.object.type === 'MemberExpression' &&
          inputNode.object.object.type === 'Identifier' &&
          inputNode.object.object.name === 'req'
        ) {
          return true;
        }
      }

      if (inputNode.type === 'Identifier') {
        // Check if this variable has been marked as untrusted
        if (untrustedVariables.has(inputNode.name)) {
          return true;
        }

        // Only consider variables untrusted if they actually come from req.* patterns
        // Don't flag generic variable names like 'input', 'data', etc.
        // unless they have been explicitly marked as untrusted

        // Check if it comes from function parameters (these are potentially untrusted)
        let current: TSESTree.Node | undefined = inputNode;
        while (current) {
          if (
            current.type === 'FunctionDeclaration' ||
            current.type === 'FunctionExpression' ||
            current.type === 'ArrowFunctionExpression'
          ) {
            const func = current as
              | TSESTree.FunctionDeclaration
              | TSESTree.FunctionExpression
              | TSESTree.ArrowFunctionExpression;
            if (
              func.params.some((param: TSESTree.Parameter) => {
                // `function run(code = '')` — a default is only a fallback; the
                // caller still decides the value.
                const target =
                  param.type === 'AssignmentPattern' ? param.left : param;
                return (
                  target.type === 'Identifier' && target.name === inputNode.name
                );
              })
            ) {
              return true; // Function parameters are untrusted
            }
          }
          current = current.parent as TSESTree.Node;
        }
      }

      return false;
    };

    /**
     * True when the call sits inside a function that is itself named
     * `deserialize` / `unserialize` / `fromJSON` — i.e. the file is
     * *implementing* a (de)serialization protocol and delegating to the next
     * layer of it, which is what webpack's whole `lib/serialization` tree and
     * every `static deserialize(context)` factory does:
     *
     *   static deserialize(context) {
     *     const obj = new CssModule({ ... });
     *     obj.deserialize(context);   // ← not attacker-controlled
     *     return obj;
     *   }
     *
     * A rule that cannot see the protocol cannot judge it, and 33 of 35 corpus
     * findings were exactly this shape.
     */
    // oxlint-disable-next-line consistent-function-scoping
    const isInsideDeserializerImplementation = (
      node: TSESTree.Node,
    ): boolean => {
      const DESERIALIZER_NAMES = new Set([
        'deserialize',
        'unserialize',
        'fromJSON',
        'fromBuffer',
      ]);
      let current: TSESTree.Node | undefined = node.parent as
        | TSESTree.Node
        | undefined;
      while (current) {
        if (
          current.type === 'FunctionDeclaration' ||
          current.type === 'FunctionExpression' ||
          current.type === 'ArrowFunctionExpression'
        ) {
          const fn = current as
            | TSESTree.FunctionDeclaration
            | TSESTree.FunctionExpression
            | TSESTree.ArrowFunctionExpression;
          if ('id' in fn && fn.id?.name && DESERIALIZER_NAMES.has(fn.id.name))
            return true;
          const owner = fn.parent as TSESTree.Node | undefined;
          if (
            owner?.type === 'MethodDefinition' &&
            owner.key.type === 'Identifier' &&
            DESERIALIZER_NAMES.has(owner.key.name)
          )
            return true;
          if (
            owner?.type === 'Property' &&
            owner.key.type === 'Identifier' &&
            DESERIALIZER_NAMES.has(owner.key.name)
          )
            return true;
          if (
            owner?.type === 'VariableDeclarator' &&
            owner.id.type === 'Identifier' &&
            DESERIALIZER_NAMES.has(owner.id.name)
          )
            return true;
        }
        current = current.parent as TSESTree.Node | undefined;
      }
      return false;
    };

    /**
     * A sink from {@link ALWAYS_UNSAFE_MODULES}, reached through a resolved
     * import. These report without the untrusted-input gate — see that
     * constant for why the provenance question does not arise for them.
     */
    const isAlwaysUnsafeSink = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const scope = sourceCode.getScope(node.callee);
      const binding = resolveModuleBinding(node.callee, scope);
      // A payload the file fixes itself — `unserialize('{"a":1}')`, or a
      // const bound to one — is authored code, not untrusted data: there is no
      // attacker to hand it a function. Any argument the file cannot pin keeps
      // the sink unconditionally unsafe.
      return (
        binding !== undefined &&
        ALWAYS_UNSAFE_MODULES.has(binding.module) &&
        node.arguments.some((arg) => !isStaticExpression({ node: arg, scope }))
      );
    };

    /**
     * Does this identifier resolve to the GLOBAL of that name, rather than to an
     * import, a local, or a parameter that merely shares the spelling?
     *
     * An unresolved identifier IS the global — that is what "declared nowhere in
     * this file" means for `Function`.
     */
    const isGlobalBinding = (identifier: TSESTree.Identifier): boolean => {
      let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(identifier);
      while (scope) {
        const found = scope.variables.find((v) => v.name === identifier.name);
        if (found) return found.defs.length === 0;
        scope = scope.upper;
      }
      return true;
    };

    /** Does a package (not a relative file) reach this node? */
    const isPropertyName = (n: TSESTree.Node): boolean => {
      const parent = n.parent;
      return (
        (parent?.type === 'MemberExpression' &&
          parent.property === n &&
          !parent.computed) ||
        (parent?.type === 'Property' &&
          parent.key === n &&
          parent.value !== n &&
          !parent.computed)
      );
    };
    const reachesAPackage = (n: TSESTree.Node): boolean => {
      // `local.serialize` and `{ serialize: 1 }` name a property; they do not
      // read the import that happens to be called `serialize`.
      if (
        (n.type === 'Identifier' && !isPropertyName(n)) ||
        n.type === 'CallExpression'
      ) {
        const bound = resolveModuleBinding(n, sourceCode.getScope(n));
        if (bound !== undefined && !bound.module.startsWith('.')) return true;
      }
      return Object.keys(n).some((key) => {
        if (key === 'parent') return false;
        const value = (n as unknown as Record<string, unknown>)[key];
        return (Array.isArray(value) ? value : [value]).some(
          (child) =>
            child !== null &&
            typeof child === 'object' &&
            typeof (child as TSESTree.Node).type === 'string' &&
            reachesAPackage(child as TSESTree.Node),
        );
      });
    };

    /**
     * Does the class fill `this.<field>` from a package? Through a constructor
     * assignment (`this.codec = serialize`) or a field initializer
     * (`codec = serialize`).
     */
    const classFillsFieldFromPackage = (
      cls: TSESTree.Node,
      field: string,
    ): boolean => {
      const visit = (n: TSESTree.Node): boolean => {
        if (
          n.type === 'AssignmentExpression' &&
          n.left.type === 'MemberExpression' &&
          n.left.object.type === 'ThisExpression' &&
          // `this[k] = serialize` writes a field the rule cannot name, so it
          // may be this one. A private `this.#x` is a different field.
          (propertyName(n.left) === field ||
            (n.left.computed && propertyName(n.left) === null)) &&
          reachesAPackage(n.right)
        ) {
          return true;
        }
        if (
          n.type === 'PropertyDefinition' &&
          objectKeyName(n) === field &&
          n.value !== null &&
          reachesAPackage(n.value)
        ) {
          return true;
        }
        return Object.keys(n).some((key) => {
          if (key === 'parent') return false;
          const value = (n as unknown as Record<string, unknown>)[key];
          return (Array.isArray(value) ? value : [value]).some(
            (child) =>
              child !== null &&
              typeof child === 'object' &&
              typeof (child as TSESTree.Node).type === 'string' &&
              visit(child as TSESTree.Node),
          );
        });
      };
      return visit(cls);
    };

    /** Is the class of `new X()` code the project owns, not a package's? */
    const isOwnedConstructor = (callee: TSESTree.Node): boolean => {
      const bound = resolveModuleBinding(callee, sourceCode.getScope(callee));
      if (bound !== undefined) return bound.module.startsWith('.');
      if (callee.type !== 'Identifier') return true;
      for (
        let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(callee);
        scope;
        scope = scope.upper
      ) {
        const found = scope.variables.find((v) => v.name === callee.name);
        if (found) {
          const def = found.defs[0];
          // A class this file declares may keep a package's sink in a field.
          return def?.type !== 'ClassName' || !reachesAPackage(def.node);
        }
      }
      return true;
    };

    /** Does this module import or require `@trpc/*` or `superjson`? */
    const loadsTransformerPackage = (): boolean => {
      const isTransformerPackage = (specifier: unknown): boolean =>
        typeof specifier === 'string' &&
        (specifier.startsWith('@trpc/') ||
          specifier === 'superjson' ||
          specifier.startsWith('superjson/'));
      return sourceCode.ast.body.some((statement) => {
        if (statement.type === 'ImportDeclaration') {
          return isTransformerPackage(statement.source.value);
        }
        return (
          statement.type === 'VariableDeclaration' &&
          statement.declarations.some(
            (declarator) =>
              declarator.init?.type === 'CallExpression' &&
              declarator.init.callee.type === 'Identifier' &&
              declarator.init.callee.name === 'require' &&
              declarator.init.arguments[0]?.type === 'Literal' &&
              isTransformerPackage(declarator.init.arguments[0].value),
          )
        );
      });
    };

    /**
     * Is this receiver an object the surrounding code owns: a `this.<field>` the
     * class does not fill from a package, or a binding made once with `new X()`
     * where `X` is the project's own class? A sink that lives in a package is
     * reached through an import, which `MODULE_SINKS` resolves on its own, and
     * the two cases above must not let a package in through a field or a
     * constructor.
     */
    const isProjectOwnedReceiver = (receiver: TSESTree.Node): boolean => {
      let root: TSESTree.Node = receiver;
      let nearest: TSESTree.MemberExpression | null = null;
      while (root.type === 'MemberExpression') {
        nearest = root;
        root = root.object;
      }
      if (root.type === 'ThisExpression') {
        // A bare `this.deserialize(...)` is exempted before this point, so the
        // receiver always has a member that reads the field straight off `this`.
        const field = propertyName(nearest as TSESTree.MemberExpression);
        if (field === null) return false;
        let cls: TSESTree.Node | null | undefined = receiver.parent;
        while (cls && cls.type !== 'ClassBody') cls = cls.parent;
        return !cls || !classFillsFieldFromPackage(cls, field);
      }
      if (root.type !== 'Identifier') return false;
      let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(root);
      while (scope) {
        const found = scope.variables.find((v) => v.name === root.name);
        if (found) {
          if (found.defs.length !== 1) return false;
          const [def] = found.defs;
          const init =
            def.type === 'Variable'
              ? (def.node as TSESTree.VariableDeclarator).init
              : null;
          return (
            init?.type === 'NewExpression' &&
            found.references.filter((r) => r.isWrite()).length === 1 &&
            isOwnedConstructor(init.callee) &&
            // `c.unserialize = serialize.unserialize` plants a package's sink on
            // the instance; it is a member write, not a binding write.
            !found.references.some((reference) => {
              const member = reference.identifier.parent;
              const write = member?.parent;
              return (
                member?.type === 'MemberExpression' &&
                member.object === reference.identifier &&
                write?.type === 'AssignmentExpression' &&
                write.left === member &&
                reachesAPackage(write.right)
              );
            })
          );
        }
        scope = scope.upper;
      }
      return false;
    };

    const checkCallExpression = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ) => {
      // Check CallExpressions (timer strings, unserialize, yaml, etc.)
      if (
        isDangerousDeserialization(node) &&
        !isInsideDeserializerImplementation(node)
      ) {
        const args: TSESTree.CallExpressionArgument[] = node.arguments;
        const hasUntrustedInput =
          args.some((arg): boolean => isUntrustedInput(arg)) ||
          isAlwaysUnsafeSink(node);

        if (hasUntrustedInput) {
          // Basic safety check
          const safe = safetyChecker.isSafe(node, context);

          if (!safe) {
            // Determine message ID
            let messageId: MessageIds = 'unsafeDeserialization';
            // Check specifically for YAML
            const calleeText = sourceCode.getText(node.callee);
            if (calleeText.includes('yaml') || calleeText.includes('YAML')) {
              messageId = 'unsafeYamlParsing';
            }

            // Check for generic dangerous functions
            if (
              node.callee.type === 'Identifier' &&
              ['setTimeout', 'setInterval'].includes(node.callee.name)
            ) {
              messageId = 'dangerousEvalUsage';
            }

            context.report({
              node,
              messageId,
              data: {
                severity: 'HIGH',
                safeAlternative:
                  'Use JSON.parse() or validated safe deserialization libraries',
              },
              suggest:
                messageId === 'dangerousEvalUsage'
                  ? [
                      {
                        messageId: 'useSafeDeserializer' as const,
                        fix: (fixer: TSESLint.RuleFixer) => {
                          return fixer.replaceText(
                            node,
                            `JSON.parse(${sourceCode.getText(node.arguments[0])})`,
                          );
                        },
                      },
                    ]
                  : undefined,
            });
          }
        }
      }

      // A SAFE deserializer receiving untrusted input is not a finding.
      //
      // This branch used to report `JSON.parse(x)` whenever `x` looked
      // untrusted, under the comment "Even JSON.parse can be unsafe if used
      // on complex objects that get eval'd later". That is speculation about
      // a different sink: if something later evals the result, the eval is
      // the finding, and `dangerousEvalUsage` reports it.
      //
      // JSON.parse cannot instantiate objects, invoke constructors or
      // execute code — it is the REMEDIATION this rule's own message text
      // recommends ("Use JSON.parse() or safe deserialization libraries").
      // Reporting it as CWE-502 at CVSS 9.8 told people to replace the fix
      // with itself. It was 31 of this rule's 33 corpus findings, every one
      // of them a false positive, most on plain `parseJSON(jsonString)`
      // utilities.
      //
      // The same argument covered the rest of what used to be the
      // `safeLibraries` option — yaml.safeLoad, protobuf, msgpack — which
      // were on that list precisely because they do not execute their input.
      // That option has been removed: `create()` never read it, so a
      // consumer registering their own non-executing parser changed nothing.
      // The safe set is the hard-coded exclusion here, and `dangerousFunctions`
      // is the option that actually moves the sink set.
    };

    return {
      before() {
        const options = context.options[0] || {};
        ({
          dangerousFunctions = [
            'setTimeout',
            'setInterval',
            'unserialize',
            'deserialize',
            'parseUnsafe',
          ],
          trustedSanitizers = [],
          trustedAnnotations = [],
          strictMode = false,
          safeYamlSchemas = DEFAULT_SAFE_YAML_SCHEMAS,
          additionalSafeYamlSchemas = [],
          nonExecutingPackages = DEFAULT_NON_EXECUTING_PACKAGES,
          additionalNonExecutingPackages = [],
        } = options);

        safeSchemas = new Set([
          ...safeYamlSchemas,
          ...additionalSafeYamlSchemas,
        ]);
        inertPackages = new Set([
          ...nonExecutingPackages,
          ...additionalNonExecutingPackages,
        ]);

        sourceCode = context.sourceCode;

        // Create safety checker for false positive detection
        safetyChecker = createSafetyChecker({
          trustedSanitizers,
          trustedAnnotations,
          trustedOrmPatterns: [],
          strictMode,
        });

        // Track variables that contain untrusted data
        untrustedVariables = new Set<string>();
      },
      // Track variable assignments from untrusted sources
      VariableDeclaration(node: TSESTree.VariableDeclaration) {
        for (const declarator of node.declarations) {
          if (declarator.id.type === 'Identifier' && declarator.init) {
            // Check if the initializer comes from an untrusted source
            if (isUntrustedInput(declarator.init)) {
              untrustedVariables.add(declarator.id.name);
            }

            // `fs.readFileSync(…)` needs no arm of its own: `isUntrustedInput`
            // already treats a readFile/readFileSync call as untrusted, so the
            // line above records it. A second, name-keyed arm (`fs.` only) and
            // a `literalPathFileVars` set nothing ever read used to sit here.
          }
        }
      },

      // Track assignment expressions
      AssignmentExpression(node: TSESTree.AssignmentExpression) {
        if (node.left.type === 'Identifier' && isUntrustedInput(node.right)) {
          untrustedVariables.add(node.left.name);
        }
      },

      // Check dangerous function calls
      CallExpression(node: TSESTree.CallExpression) {
        checkCallExpression(node);
      },
      NewExpression(node: TSESTree.NewExpression) {
        checkCallExpression(node);
      },

      // `validationFunctions` used to feed a `validatedVariables` set from a
      // VariableDeclarator visitor here. Nothing ever read the set, so the
      // option has never changed a verdict; it stays in the schema only so
      // existing configurations keep validating.
      //
      // A second reporting path for `require`d libraries used to live here.
      //
      // It walked the declared variable's references and reported any
      // `.unserialize` / `.deserialize` / `.load` / `.parse` call on it,
      // WITHOUT asking whether the argument was untrusted, and at CRITICAL.
      // Two defects followed, both reproduced on the corpus:
      //
      //   const serialize = require('node-serialize');
      //   serialize.unserialize(req.cookies.session);   // reported TWICE,
      //   // once here and once from checkCallExpression, at the same range —
      //   // one defect, two findings, two suppression comments to write.
      //
      //   const YAML = require('yaml');
      //   const cfg = YAML.parse(readFileSync('./defaults.yaml', 'utf8'));
      //   // reported at CRITICAL with no untrusted input anywhere: a pure
      //   // YAML 1.2 parser, on a file that ships inside the bundle.
      //
      // Everything it caught that was real is caught by `checkCallExpression`
      // via MODULE_SINKS, which resolves the same `require` through scope
      // analysis and additionally requires untrusted input to reach the sink.
    };
  },
});
