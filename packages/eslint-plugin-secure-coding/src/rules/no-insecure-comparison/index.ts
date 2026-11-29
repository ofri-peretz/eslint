/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-insecure-comparison
 * Detects insecure comparison operators (==, !=) that can lead to type coercion vulnerabilities
 * CWE-697: Incorrect Comparison
 *
 * @see https://cwe.mitre.org/data/definitions/697.html
 * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  formatLLMMessage,
  MessageIcons,
  isTestFilePath,
  propertyName,
  objectKeyName,
  staticString,
} from '@interlace/eslint-devkit';
import { createRule, createModuleEvidence } from '@interlace/eslint-devkit';

/**
 * Whether this file loads an AST-manipulation library.
 *
 * Through the devkit probe, not a `Program.body` scan for `ImportDeclaration`.
 * This is a *suppression* gate, so a spelling it cannot read fails in the
 * false-positive direction: `const ts = require('typescript')` in a CommonJS
 * codemod lost the exemption and every `node.key === 'foo'` in it reported a
 * hardcoded-secret comparison, while the identical ESM file was silent.
 */
const fileUsesAstTooling = createModuleEvidence({
  packages: [
    '@babel/types',
    '@babel/traverse',
    '@babel/generator',
    '@babel/parser',
    'recast',
    'jscodeshift',
    'estree-walker',
    'unist-util-visit',
    '@typescript-eslint/utils',
    '@typescript-eslint/typescript-estree',
    'typescript',
    'ts-morph',
    'eslint',
  ],
});

/**
 * Last words that make a field an identifier or a label of its record rather
 * than its content: `userId`, `familyId`, `purpose`, `kind`, `type`, `status`,
 * `createdAt`. Exact segments, compared against the field's last word only.
 */
const RECORD_METADATA_TAILS: readonly string[] = [
  'id',
  'ids',
  'purpose',
  'kind',
  'type',
  'status',
  'at',
];

function isRecordMetadataField(
  name: string,
  tails: ReadonlySet<string>,
): boolean {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  const last = words.at(-1)?.toLowerCase();
  return last !== undefined && tails.has(last);
}

type MessageIds =
  | 'insecureComparison'
  | 'useStrictEquality'
  | 'useTimingSafeEqual'
  | 'timingUnsafeComparison';

export interface Options {
  /** Allow insecure comparison in test files. Default: false */
  allowInTests?: boolean;

  /** Additional patterns to ignore. Default: [] */
  ignorePatterns?: string[];

  /**
   * Report plain loose equality — `==` between operands that are not secrets.
   * Default: true, which is the behaviour this rule has always had.
   *
   * Turning it off keeps the part of this rule only a security plugin does —
   * `==` or `===` on a token, password or signature, where coercion or an early
   * return is an authentication bypass — and leaves generic type-coercion to
   * `eqeqeq`, which is what most projects already run it under.
   *
   * The option exists because the two findings are not the same claim.
   * IGNF/cartes.gouv.fr-entree-carto suppressed this rule fifteen times, every
   * one annotated "comparaison de clefs metier, pas de secret" — a team reading
   * a CWE-697 HIGH on `if (key == filename)` and correctly judging that their
   * business keys are not credentials. Across 158 scanned repositories the two
   * largest shapes were `if (key == filename)` and
   * `if (e.code == 'MODULE_NOT_FOUND')`: 140 findings about a filename and an
   * error code.
   */
  reportLooseEquality?: boolean;

  /**
   * Last words of a field name that make it an identifier or a label of its
   * record, so `token.userId` is judged by `userId` alone and not by the
   * container's name. Default: `RECORD_METADATA_TAILS` (`id`, `ids`,
   * `purpose`, `kind`, `type`, `status`, `at`). Replace it when a codebase
   * stores a secret under one of those words.
   */
  recordMetadataTails?: string[];
}

type RuleOptions = [Options?];

export const noInsecureComparison = createRule<RuleOptions, MessageIds>({
  name: 'no-insecure-comparison',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    // NOT deprecated, and the pointer that said otherwise was losing users a
    // whole weakness class.
    //
    // This rule reported two things: CWE-208 (comparing a secret with an
    // operator that short-circuits, leaking timing) and CWE-697 (`==` coercing
    // types before it compares). It was marked `deprecated` with
    // `replacedBy: ['node-security/no-timing-unsafe-compare']`, which covers the
    // FIRST of those and nothing else — probed: `no-timing-unsafe-compare` is
    // QUIET on `if (userRole == "admin")`.
    //
    // And this is the ONLY rule in the ecosystem carrying CWE-697 — verified by
    // grepping every plugin. So a user who did as they were told, disabled this
    // and enabled the replacement, silently lost type-coercion detection
    // entirely, with the deprecation notice reassuring them nothing was missing.
    // A wrong `replacedBy` is worse than none: it converts a considered
    // migration into a coverage hole.
    //
    // The CWE-208 half does overlap `node-security/no-timing-unsafe-compare`,
    // which is the better implementation of it. That is a real partition
    // question, but it is answered by narrowing this rule's timing head, not by
    // retiring the only owner of a different weakness. Recorded in
    // RULE-QUALITY-PROGRAM.md.
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-insecure-comparison.md',
      description:
        'Detects insecure comparison operators (==, !=) that can lead to type coercion vulnerabilities',
      cwe: 'CWE-697',
      cvss: 5.3,
    },
    // No `fixable`: this rule emits suggestions only. Rewriting `==` to `===`
    // is not guaranteed to preserve behaviour, so it must not run under
    // `--fix`.
    hasSuggestions: true,
    messages: {
      insecureComparison: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Insecure Comparison',
        cwe: 'CWE-697',
        description:
          'Insecure comparison operator ({{operator}}) detected - can lead to type coercion vulnerabilities',
        severity: 'HIGH',
        fix: 'Use strict equality ({{strictOperator}}) instead: {{example}} — Not a finding if the comparison is against null, which tests null and undefined together on purpose',
        documentationLink: 'https://cwe.mitre.org/data/definitions/697.html',
      }),
      useStrictEquality: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use Strict Equality',
        description: 'Use strict equality operator',
        severity: 'LOW',
        fix: 'Replace == with === and != with !== — Not a finding if the comparison is the idiomatic `x == null` nullish test',
        documentationLink:
          'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Strict_equality',
      }),
      /**
       * The timing finding's own suggestion, because reusing `useStrictEquality`
       * for it mislabelled the rewrite. That suggestion's fix replaces the
       * comparison with `crypto.timingSafeEqual(...)`, but its text said "Use
       * strict equality operator / Replace == with ===" — so a user was told to
       * do the very thing the finding above it warns about (`===` is what leaks
       * the timing), and the code they actually got was something else entirely.
       * A mislabelled rewrite on a security rule is worse than no suggestion.
       */
      useTimingSafeEqual: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use A Constant-Time Comparison',
        description:
          'Compare secrets in constant time, not with an operator that short-circuits',
        severity: 'LOW',
        fix: 'Rewrite as crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)) — Not a finding if neither side is a secret the caller can guess one character at a time',
        documentationLink:
          'https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b',
      }),
      timingUnsafeComparison: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Timing Attack Risk',
        cwe: 'CWE-208',
        description:
          'Secret comparison with {{operator}} can leak timing information',
        severity: 'HIGH',
        fix: 'Use crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)) — Not a finding if the compared value is public, such as an id or a status',
        documentationLink:
          'https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: {
            type: 'boolean',
            default: false,
            description: 'Allow insecure comparison in test files',
          },
          ignorePatterns: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Additional patterns to ignore',
          },
          reportLooseEquality: {
            type: 'boolean',
            default: true,
            description:
              'Report `==` between non-secret operands. Turn off to keep only the secret-comparison findings and leave generic type coercion to eqeqeq.',
          },
          recordMetadataTails: {
            type: 'array',
            items: { type: 'string' },
            default: [...RECORD_METADATA_TAILS],
            description:
              'Last words of a field name (`userId`, `purpose`) that make it a label of its record, judged by its own name rather than its container’s.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  // NOT `skipTestFiles: true`, unlike its siblings, and the seal probe's §B1
  // therefore fails here on purpose.
  //
  // This rule already owns the question through `allowInTests`, which a
  // concurrent hardening pass deliberately defaulted to FALSE: a test that
  // compares an API key with `===` is demonstrating the bug the rule exists to
  // find, and several repositories keep real fixtures in `__tests__`. Setting
  // `skipTestFiles` would make that option dead code — it is checked at line
  // 266, and the devkit gate runs first — and would silently flip the default
  // the option was given.
  //
  // Whoever reconciles §B1 with `allowInTests` across the plugin should do it
  // in one pass, not by half-overriding one rule.
  defaultOptions: [
    {
      allowInTests: false,
      ignorePatterns: [],
      reportLooseEquality: true,
      recordMetadataTails: [...RECORD_METADATA_TAILS],
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let allowInTests: boolean;
    let ignorePatterns: string[];
    let reportLooseEquality: boolean;
    let metadataTails: ReadonlySet<string>;
    let isTestFile: boolean;
    let sourceCode: Readonly<TSESLint.SourceCode>;
    let isCodemodFile: boolean;

    /**
     * Check if a string matches any ignore pattern
     */
    // oxlint-disable-next-line consistent-function-scoping
    function matchesIgnorePattern(text: string, patterns: string[]): boolean {
      return patterns.some((pattern) => {
        try {
          const regex = new RegExp(pattern, 'i');
          return regex.test(text);
        } catch {
          // Invalid regex - treat as literal string match
          return text.toLowerCase().includes(pattern.toLowerCase());
        }
      });
    }

    /**
     * `null` literal, ignoring parentheses.
     */
    function isNullLiteral(node: TSESTree.Node): boolean {
      return node.type === 'Literal' && node.raw === 'null';
    }

    /**
     * Check BinaryExpression for insecure comparison operators
     */
    /**
     * Is this operand provably a string at the comparison?
     *
     * A string literal, a template literal, or a name bound once to either. The
     * single-write check is what makes the binding provable — a variable written
     * twice can hold anything by the time the comparison runs.
     */
    function isStringTyped(
      node: TSESTree.Node,
      seen = new Set<string>(),
    ): boolean {
      if (node.type === AST_NODE_TYPES.Literal)
        return typeof node.value === 'string';
      if (node.type === AST_NODE_TYPES.TemplateLiteral) return true;
      // `typeof x` always evaluates to a string, so `"function" == typeof x`
      // compares two strings and coerces nothing.
      if (node.type === AST_NODE_TYPES.UnaryExpression) {
        return node.operator === 'typeof';
      }
      if (node.type !== AST_NODE_TYPES.Identifier) return false;
      // `var a = b; var b = a;` resolves forever without this — a stack overflow that
      // takes the whole ESLint run down, not just the rule. A cycle proves nothing about
      // the type, so it answers "not provably a string".
      if (seen.has(node.name)) return false;
      seen.add(node.name);

      for (
        let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(node);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.variables.find((v) => v.name === node.name);
        if (!variable) continue;
        // EVERY write, not "exactly one write". The single-write rule was a proxy for
        // "provably a string", and it is the wrong proxy for the commonest shape there
        // is — `let mode = 'animated'; if (x) mode = 'static';`. Both writes are string
        // literals, so `mode == 'static'` cannot coerce, yet the binding has two writes
        // and the exemption was refused. Reading the writes themselves answers the
        // actual question, and a binding with no writes at all (a parameter, an import)
        // still proves nothing and still returns false.
        const writes = variable.references.filter((ref) => ref.isWrite());
        if (writes.length === 0) return false;
        // `writeExpr` is absent for a write with no inspectable expression and
        // is typed as nullable, so `!== undefined` alone does not narrow it.
        // A write we cannot read proves nothing, which is a refusal.
        return writes.every((ref) => {
          const written = ref.writeExpr;
          // A destructured binding records the WHOLE initializer as its write
          // (`const { length: size } = typeof input` makes `size` a number), so
          // only a binding written directly can take the initializer's type.
          const writer = ref.identifier.parent?.type;
          const direct =
            writer === AST_NODE_TYPES.VariableDeclarator ||
            writer === AST_NODE_TYPES.AssignmentExpression;
          return direct && written != null && isStringTyped(written, seen);
        });
      }
      return false;
    }

    function checkBinaryExpression(node: TSESTree.BinaryExpression) {
      if (isTestFile) {
        return;
      }

      // Skip codemod / AST-walker contexts — `node.key === '...'` style
      // comparisons there are AST identifier checks, not secret comparisons.
      if (isCodemodFile) {
        return;
      }

      // Word-level, not substring-level. The bare keywords `key`, `auth` and
      // `mac` used to be matched as substrings of the whole expression's source
      // text, which made `if (key === "__non_webpack_require__")` a "timing
      // attack" and swept in `monkey`, `keyword`, `machine`, `author`. A secret
      // is named by a *word*, so match words.
      const secretKeywords = new Set([
        'secret',
        'secrets',
        'token',
        'tokens',
        'password',
        'passwd',
        'pwd',
        'apikey',
        'api_key',
        'secretkey',
        'secret_key',
        'privatekey',
        'private_key',
        'signature',
        'hmac',
        'digest',
        'checksum',
        'nonce',
        'otp',
        'passwordhash',
        'password_hash',
        'hashedpassword',
        'hashed_password',
        'credential',
        'credentials',
      ]);

      /**
       * Split an identifier-ish name into lowercase word segments:
       * `expectedPassword` → ['expected', 'password'], `api_key` → ['api','key'].
       * The joined form is kept too so `apiKey` also matches the `apikey` entry.
       */
      // oxlint-disable-next-line consistent-function-scoping
      const nameSegments = (name: string): string[] => {
        const parts = name
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .split(/[^A-Za-z0-9]+/)
          .filter(Boolean)
          .map((p) => p.toLowerCase());
        // ADJACENT PAIRS. A two-word secret name only matched when the whole
        // identifier was exactly those two words: `apiKey` hit the `apikey` entry,
        // but `SERVICE_API_KEY` split to ['service','api','key'] and matched
        // nothing — `key` alone is deliberately not a secret word, so the most
        // literally-named credential in the corpus went unreported. Joining
        // neighbouring segments finds `api`+`key` wherever it sits in the name,
        // and the keyword set stays closed, so this widens the match without
        // widening what counts as a secret.
        // Underscore-joined only: every two-word entry in `secretKeywords` is
        // listed in both spellings (`apikey`/`api_key`, `secretkey`/…), so the
        // bare concatenation would find nothing the underscore form does not.
        const pairs: string[] = [];
        for (let i = 0; i + 1 < parts.length; i += 1) {
          pairs.push(`${parts[i]}_${parts[i + 1]}`);
        }
        return [
          ...parts,
          ...pairs,
          parts.join(''),
          parts.join('_'),
          name.toLowerCase(),
        ];
      };

      /**
       * Every name the VALUE of an expression is known by — including the names it
       * carried one binding ago.
       *
       * The comparison site is not where a secret is named. `const expected =
       * config.callback.token; if (presented !== expected)` writes no secret word at
       * the `!==`, and reading only that line missed it; so did `const { token: t } =
       * session; t === presented`, and so did the computed-key spelling
       * `req.headers['x-api-key']`. All three are the same secret, written the way
       * real code writes it. Each hop below is a resolution through the SCOPE — the
       * binding's own writes, the destructuring key that produced it, the string
       * literal that is the property name — never a guess from the spelling at hand.
       */
      const scopeAtNode = sourceCode.getScope(node);

      /**
       * Nodes a binding identifier can sit inside within one pattern.
       *
       * @protocol-constant ESTree's complete set of destructuring node types. A
       * consumer cannot add a pattern shape the parser does not produce.
       */
      const PATTERN_PARTS: ReadonlySet<string> = new Set([
        'Property',
        'ObjectPattern',
        'ArrayPattern',
        'AssignmentPattern',
        'RestElement',
      ]);

      /** The key names a destructuring pattern binds `target` under, e.g. `{ token: t }` → 'token'. */
      // oxlint-disable-next-line consistent-function-scoping
      const destructuringKeys = (
        pattern: TSESTree.Node,
        target: TSESTree.Node,
      ): string[] => {
        const keys: string[] = [];
        const walkPattern = (n: TSESTree.Node): void => {
          if (n.type === 'ObjectPattern') {
            for (const property of n.properties) {
              if (property.type !== 'Property') continue;
              // `{ token: t }`, `{ token: t = '' }` and `{ 'token': t }` all
              // bind `t` under the key `token`.
              const bound =
                property.value.type === 'AssignmentPattern'
                  ? property.value.left
                  : property.value;
              const key = objectKeyName(property);
              if (bound === target && key !== null) keys.push(key);
              walkPattern(property.value);
            }
          } else if (n.type === 'ArrayPattern') {
            for (const element of n.elements) if (element) walkPattern(element);
          } else if (n.type === 'AssignmentPattern') {
            walkPattern(n.left);
          }
        };
        walkPattern(pattern);
        return keys;
      };

      const namesIn = (expr: TSESTree.Node): string[] => {
        const out: string[] = [];
        const visited = new Set<TSESTree.Node>();
        const walk = (n: TSESTree.Node): void => {
          if (visited.has(n)) return;
          visited.add(n);
          if (n.type === 'Identifier') {
            out.push(n.name);
            resolveIdentifier(n);
          } else if (n.type === 'MemberExpression') {
            // `token.userId` is the user's id, a different value from the token,
            // as `const { kind } = token` is below. A field whose last word says
            // it is an identifier or a label of its record is named by that
            // field alone: nestjs/authentication compares `token.userId` and
            // `record.userId` (a row of `this.tokens`) with a user id.
            const fieldName = propertyName(n);
            if (
              fieldName !== null &&
              isRecordMetadataField(fieldName, metadataTails)
            ) {
              out.push(fieldName);
              return;
            }
            walk(n.object);
            // `req.headers['x-api-key']` names the same property as
            // `req.headers.xApiKey`, just spelled with brackets — so both
            // spellings contribute a name, and anything the AST cannot name is
            // walked as an expression instead.
            const key = propertyName(n);
            if (key !== null) out.push(key);
            else walk(n.property);
          } else if (n.type === 'CallExpression') {
            walk(n.callee);
          } else if (n.type === 'ConditionalExpression') {
            // Either branch can be the secret, so both count.
            walk(n.consequent);
            walk(n.alternate);
          } else if (
            n.type === 'TSAsExpression' ||
            n.type === 'TSSatisfiesExpression' ||
            n.type === 'TSNonNullExpression'
          ) {
            walk(n.expression);
          }
        };

        /** Follow an identifier to what it was bound from, one binding at a time. */
        function resolveIdentifier(identifier: TSESTree.Identifier): void {
          for (
            let scope: TSESLint.Scope.Scope | null = scopeAtNode;
            scope;
            scope = scope.upper
          ) {
            const variable = scope.variables.find(
              (v) => v.name === identifier.name,
            );
            if (!variable) continue;
            const writes = variable.references.filter((ref) => ref.isWrite());
            // `const { kind } = token` binds `token.kind`, a DIFFERENT value from `token`.
            // Walking the initializer whole would hand the container's name to every
            // property pulled off it, which is how an argv token's `kind` and an SGR
            // token's `code` became secrets. The hop that belongs here is the
            // destructuring key, taken below — `const { token: t } = session` still
            // resolves, through `token`, not through `session`.
            // OBJECT patterns only. `destructuringKeys` collects the KEY a value was
            // bound under, which is the replacement hop for an object destructure —
            // but an array pattern has no key, so excluding it here would drop the
            // container's name and put nothing back: `const [expected] = tokenCandidates`
            // would stop resolving `tokenCandidates` and lose the finding.
            const isObjectDestructured = variable.defs.some(
              (def) =>
                def.type === 'Variable' &&
                def.node.id.type === AST_NODE_TYPES.ObjectPattern,
            );
            // More than one write and the value at the comparison is not knowable from
            // any single initializer, so nothing is claimed.
            if (
              !isObjectDestructured &&
              writes.length === 1 &&
              writes[0].writeExpr
            ) {
              walk(writes[0].writeExpr);
            }
            // The destructuring key, for a declaration AND for a parameter:
            // `function verify({ token: t }, presented)` binds `t` under
            // `token` exactly as `const { token: t } = session` does. Walk out
            // from the bound name to the whole pattern it sits in.
            for (const def of variable.defs) {
              let pattern: TSESTree.Node = def.name;
              while (
                pattern.parent !== undefined &&
                PATTERN_PARTS.has(pattern.parent.type)
              ) {
                pattern = pattern.parent;
              }
              for (const key of destructuringKeys(pattern, def.name)) out.push(key);
            }
            return;
          }
        }

        walk(expr);
        return out;
      };

      /**
       * Does this operand name a secret?
       *
       * REMOVED, deliberately: an `isSecurityContext` escalation that walked up to the
       * enclosing function or method, tested its NAME against
       * `/security|auth|crypto|hash|token|secret|insecure|verify|validate/`, and — if it
       * matched — promoted the generic words `provided`, `expected`, `actual`, `input`,
       * `value` and `data` to secrets. Two names, both generic, decided a CWE-208
       * finding between them, with no evidence from the values at all. The same
       * comparison reported or stayed silent purely on the enclosing function's
       * spelling:
       *
       *   function validateAddress(value) { return value === 'US'; }   // reported
       *   function normalizeAddress(value) { return value === 'US'; }  // silent
       *
       * `validate` is the single commonest verb in application code — every Zod
       * refinement, every schema method, every form checker — and `value` is the single
       * commonest parameter name, so the pair fires on ordinary business logic. It cost
       * three false positives in this rule's corpus (a country-code validator, an
       * order-state machine, an asset-hash helper) and bought nothing: a real credential
       * is named by its own word, and `secretKeywords` already matches those. The rule's
       * own test suite asserted this behaviour as correct; those cases are now `valid`.
       *
       * See CLAUDE.md, "A rule decides by evidence. Never by a name."
       */
      /** The single-write binding a name was initialised with, if any. */
      const singleInit = (
        identifier: TSESTree.Identifier,
      ): TSESTree.Expression | null => {
        for (
          let scope: TSESLint.Scope.Scope | null = scopeAtNode;
          scope;
          scope = scope.upper
        ) {
          const variable = scope.variables.find(
            (v) => v.name === identifier.name,
          );
          if (!variable) continue;
          const writes = variable.references.filter((ref) => ref.isWrite());
          const def = variable.defs[0];
          if (
            variable.defs.length !== 1 ||
            writes.length !== 1 ||
            def.type !== 'Variable' ||
            def.node.id.type !== AST_NODE_TYPES.Identifier
          ) {
            return null;
          }
          return def.node.init;
        }
        return null;
      };

      /** The variable a name resolves to from the comparison's scope. */
      const variableOf = (
        identifier: TSESTree.Identifier,
      ): TSESLint.Scope.Variable | null => {
        for (
          let scope: TSESLint.Scope.Scope | null = scopeAtNode;
          scope;
          scope = scope.upper
        ) {
          const variable = scope.variables.find(
            (v) => v.name === identifier.name,
          );
          if (variable) return variable;
        }
        return null;
      };

      /**
       * Can a property of this binding change? `parts.signature = x` changes
       * what `parts.signature` reads without reassigning `parts`, and so can a
       * write through an alias: once the object is handed anywhere other than
       * a property read (`const alias = parts`, `mutate(parts)`), its fields
       * are no longer ours to vouch for.
       */
      const propertyWritten = (variable: TSESLint.Scope.Variable): boolean =>
        variable.references.some((ref) => {
          if (ref.isWrite()) return false;
          let top: TSESTree.Node = ref.identifier;
          while (
            top.parent.type === AST_NODE_TYPES.MemberExpression &&
            top.parent.object === top
          ) {
            top = top.parent;
          }
          const holder = top.parent;
          // The bare binding, read as a value: it escapes. Unless the read only
          // tests it: `if (!record) return false` (nestjs/authentication's MFA
          // confirm) hands the object to nothing, and neither does `typeof`
          // or a comparison. A logical operand is NOT a test: `a || record`
          // is a value, and can become an alias.
          if (top === ref.identifier) {
            return !(
              (holder.type === AST_NODE_TYPES.UnaryExpression &&
                (holder.operator === '!' || holder.operator === 'typeof')) ||
              (holder.type === AST_NODE_TYPES.BinaryExpression &&
                ['===', '!==', '==', '!='].includes(holder.operator))
            );
          }
          return (
            (holder.type === AST_NODE_TYPES.AssignmentExpression &&
              holder.left === top) ||
            holder.type === AST_NODE_TYPES.UpdateExpression ||
            (holder.type === AST_NODE_TYPES.UnaryExpression &&
              holder.operator === 'delete')
          );
        });

      /**
       * Does this expression read the same value wherever it is written in the
       * function? A parameter never assigned, or a binding written once, and
       * fixed property reads from one. Equal source text is not enough on its
       * own: `presented = expected` between two reads makes them differ.
       */
      const isStableValue = (
        expr: TSESTree.Node,
        readThrough = false,
      ): boolean => {
        switch (expr.type) {
          case AST_NODE_TYPES.Literal:
            return true;
          case AST_NODE_TYPES.ChainExpression:
            return isStableValue(expr.expression, readThrough);
          case AST_NODE_TYPES.MemberExpression:
            return (
              (!expr.computed ||
                expr.property.type === AST_NODE_TYPES.Literal) &&
              isStableValue(expr.object, true)
            );
          case AST_NODE_TYPES.Identifier: {
            const variable = variableOf(expr);
            if (!variable || variable.defs.length !== 1) return false;
            const writes = variable.references.filter((ref) =>
              ref.isWrite(),
            ).length;
            // Read through a property, the property must not be written either.
            if (readThrough && propertyWritten(variable)) return false;
            return variable.defs[0].type === 'Parameter'
              ? writes === 0
              : writes === 1;
          }
          default:
            return false;
        }
      };

      const unwrapChainNode = (n: TSESTree.Node): TSESTree.Node =>
        n.type === AST_NODE_TYPES.ChainExpression ? n.expression : n;

      /** A static string argument's value (`'hex'` or `` `hex` ``), or null. */
      const stringArg = (n: TSESTree.Node): string | null => staticString(n);

      /**
       * `encoded` is `decoded.toString(enc)` where `decoded` was written once as
       * `Buffer.from(original, enc)`, and `original` is the same value at both
       * places: a round trip through one encoding, which can only test whether
       * `original` was already in canonical form.
       */
      const reEncodes = (
        encoded: TSESTree.Expression,
        original: TSESTree.Expression,
      ): boolean => {
        const call = unwrapChainNode(encoded);
        if (call.type !== AST_NODE_TYPES.CallExpression) return false;
        const callee = unwrapChainNode(call.callee);
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          propertyName(callee) !== 'toString' ||
          callee.object.type !== AST_NODE_TYPES.Identifier ||
          call.arguments.length !== 1
        ) {
          return false;
        }
        const encoding = stringArg(call.arguments[0]);
        const init = singleInit(callee.object);
        if (
          encoding === null ||
          init?.type !== AST_NODE_TYPES.CallExpression ||
          init.callee.type !== AST_NODE_TYPES.MemberExpression ||
          init.callee.object.type !== AST_NODE_TYPES.Identifier ||
          init.callee.object.name !== 'Buffer' ||
          propertyName(init.callee) !== 'from' ||
          init.arguments.length !== 2 ||
          stringArg(init.arguments[1]) !== encoding
        ) {
          return false;
        }
        // The buffer must reach this comparison untouched: any other read of
        // it could have changed its bytes (`decoded.set(other)`) or handed it
        // to code that does. Source order is not execution order (a loop runs
        // a later line first), so every other read counts.
        const usedBefore = variableOf(callee.object)?.references.some(
          (ref) => !ref.isWrite() && ref.identifier !== callee.object,
        );
        return (
          usedBefore === false &&
          sourceCode.getText(init.arguments[0]) ===
            sourceCode.getText(original) &&
          isStableValue(original)
        );
      };

      /** A call whose receiver and arguments are the same values at every read. */
      const isRepeatableCall = (call: TSESTree.CallExpression): boolean => {
        let callee: TSESTree.Node = unwrapChainNode(call.callee);
        let throughMember = false;
        while (callee.type === AST_NODE_TYPES.MemberExpression) {
          if (callee.computed) return false;
          throughMember = true;
          callee = unwrapChainNode(callee.object);
        }
        // `stores.totp = other` between two `stores.totp.get()` reads swaps
        // the receiver, so a receiver read through properties must not have
        // them written.
        return (
          (callee.type === AST_NODE_TYPES.ThisExpression ||
            isStableValue(callee, throughMember)) &&
          call.arguments.every((arg) => isStableValue(arg))
        );
      };

      /**
       * Every `await <call>` this operand's value comes from, with the field
       * path read from its result, or null when any part of it comes from
       * something else.
       */
      const awaitedSources = (
        expr: TSESTree.Node,
        comparison: TSESTree.Node,
      ): { call: string; path: string }[] | null => {
        const sources: { call: string; path: string }[] = [];
        // A choice whose condition also guards the comparison takes the branch
        // the comparison sits in: in `c ? x === pick : y === pick` with
        // `pick = c ? a : b`, the first comparison only ever sees `a`.
        const sameCondition = (test: TSESTree.Node) => {
          // Equal text is the same value only if nothing can change it in
          // between: `useSecret = true` after the choice breaks the link.
          if (!isStableValue(test)) return null;
          const text = sourceCode.getText(test).replace(/\?\./g, '.');
          let child: TSESTree.Node = comparison;
          for (let up = comparison.parent; up; up = up.parent) {
            if (
              (up.type === AST_NODE_TYPES.ConditionalExpression ||
                up.type === AST_NODE_TYPES.IfStatement) &&
              child !== up.test &&
              sourceCode.getText(up.test).replace(/\?\./g, '.') === text
            ) {
              return child === up.consequent ? 'consequent' : 'alternate';
            }
            child = up;
          }
          return null;
        };
        const visit = (
          n: TSESTree.Node,
          path: string,
          depth: number,
        ): boolean => {
          // A binding chain this deep is a cycle or not worth following.
          if (depth > 16) return false;
          switch (n.type) {
            case AST_NODE_TYPES.ChainExpression:
              return visit(n.expression, path, depth + 1);
            case AST_NODE_TYPES.MemberExpression: {
              const name = propertyName(n);
              return (
                name !== null && visit(n.object, `.${name}${path}`, depth + 1)
              );
            }
            case AST_NODE_TYPES.ConditionalExpression: {
              const branch = sameCondition(n.test);
              if (branch !== null) return visit(n[branch], path, depth + 1);
              return (
                visit(n.consequent, path, depth + 1) &&
                visit(n.alternate, path, depth + 1)
              );
            }
            case AST_NODE_TYPES.Identifier: {
              const init = singleInit(n);
              return init !== null && visit(init, path, depth + 1);
            }
            case AST_NODE_TYPES.AwaitExpression:
              if (
                n.argument.type !== AST_NODE_TYPES.CallExpression ||
                !isRepeatableCall(n.argument)
              ) {
                return false;
              }
              sources.push({ call: sourceCode.getText(n.argument), path });
              return true;
            default:
              return false;
          }
        };
        return visit(expr, '', 0) && sources.length > 0 ? sources : null;
      };

      const isPotentialSecret = (expr: TSESTree.Expression): boolean =>
        namesIn(expr)
          .flatMap(nameSegments)
          .some((segment) => secretKeywords.has(segment));

      // Timing-safe comparison for secrets even with strict equality
      if (
        (node.operator === '===' || node.operator === '!==') &&
        (isPotentialSecret(node.left) || isPotentialSecret(node.right))
      ) {
        // SKIP: Length comparisons are safe - they're actually required before timingSafeEqual
        const isLengthComparison = (expr: TSESTree.Expression): boolean => {
          return (
            expr.type === AST_NODE_TYPES.MemberExpression &&
            propertyName(expr) === 'length'
          );
        };

        if (isLengthComparison(node.left) || isLengthComparison(node.right)) {
          return; // Length checks are safe and recommended
        }

        // SKIP: comparison against a literal written in the source. A timing attack needs
        // the attacker to vary one side a character at a time, and a constant in the file
        // cannot be varied — `verifyToken(t).valid === true` is a boolean check, and
        // `token === '--'` is a parser reading the option terminator. Comparing a secret
        // to a hardcoded string IS a finding, but a hardcoded-credential one (CWE-798),
        // which this rule deliberately does not make — see the split at the top.
        // A `const` bound to a literal in this file is that literal with a name:
        // `const NOT_FOUND = 'NEXT_NOT_FOUND'; error.digest === NOT_FOUND` compares
        // against text the source already contains, which is no more a secret than
        // the same text written inline. A `let`, a value read from the environment
        // or a call result is not decided here, so those still report.
        const isConstLiteral = (id: TSESTree.Identifier): boolean => {
          for (
            let scope: TSESLint.Scope.Scope | null = scopeAtNode;
            scope;
            scope = scope.upper
          ) {
            const variable = scope.variables.find((v) => v.name === id.name);
            if (!variable) continue;
            const def = variable.defs[0];
            return (
              variable.defs.length === 1 &&
              def.type === 'Variable' &&
              def.parent.kind === 'const' &&
              // A destructured binding keeps the whole declarator as its
              // definition: `const { token = process.env.T } = ''` is not `''`.
              def.node.id.type === AST_NODE_TYPES.Identifier &&
              def.node.init !== null &&
              (def.node.init.type === AST_NODE_TYPES.Literal ||
                (def.node.init.type === AST_NODE_TYPES.TemplateLiteral &&
                  def.node.init.expressions.length === 0))
            );
          }
          return false;
        };

        const isNonSecretLiteral = (expr: TSESTree.Expression): boolean =>
          expr.type === AST_NODE_TYPES.Literal ||
          (expr.type === AST_NODE_TYPES.Identifier && isConstLiteral(expr)) ||
          (expr.type === AST_NODE_TYPES.TemplateLiteral &&
            expr.expressions.length === 0) ||
          (expr.type === AST_NODE_TYPES.UnaryExpression &&
            expr.argument.type === AST_NODE_TYPES.Literal) ||
          (expr.type === AST_NODE_TYPES.Identifier &&
            expr.name === 'undefined');

        if (isNonSecretLiteral(node.left) || isNonSecretLiteral(node.right)) {
          return;
        }

        // SKIP: one value against a re-encoding of itself. nestjs/authentication
        // `jws.util.ts:306` decodes a JWS signature segment and checks that it
        // re-encodes to the same text (`Buffer.from(parts[2], 'base64url')
        // .toString('base64url') !== parts[2]`): a canonical-form check on the
        // token the caller sent, with no second value to discover.
        if (
          reEncodes(node.left, node.right) ||
          reEncodes(node.right, node.left)
        ) {
          return;
        }

        // SKIP: one value against a method of itself. nestjs/webhooks rejects
        // a configured secret with stray whitespace by `secret.trim() !==
        // secret`. Both sides are the same secret, so there is nothing for a
        // caller to vary one character at a time. The receiver must be the
        // other operand and hold the same value at both reads, and the call
        // takes literals only.
        const transformsItself = (
          call: TSESTree.Expression,
          other: TSESTree.Expression,
        ): boolean => {
          const inner = unwrapChainNode(call);
          if (inner.type !== AST_NODE_TYPES.CallExpression) return false;
          const callee = unwrapChainNode(inner.callee);
          return (
            callee.type === AST_NODE_TYPES.MemberExpression &&
            sourceCode.getText(callee.object) === sourceCode.getText(other) &&
            isStableValue(other) &&
            // `.trim()`, `.normalize('NFC')`: no argument that could carry
            // a second value into the comparison.
            inner.arguments.every((arg) => arg.type === AST_NODE_TYPES.Literal)
          );
        };
        if (
          transformsItself(node.left, node.right) ||
          transformsItself(node.right, node.left)
        ) {
          return;
        }

        // SKIP: a stored value against a fresh read of the same store. The MFA
        // service reads `await this.store.getTotp(userId)` twice and compares
        // the secret between the reads, to notice a concurrent change. Both
        // sides come from one store call; nothing the caller typed is on
        // either. Only when every source on both sides is that same call.
        // The two sides must also be able to name the same field: `record.secret`
        // against `record.presented` reads one record and compares two values.
        // Each side must resolve to one field, the same one; a choice between
        // fields that no guard settles could compare two different values.
        const leftSources = awaitedSources(node.left, node);
        const rightSources = awaitedSources(node.right, node);
        if (
          leftSources !== null &&
          rightSources !== null &&
          new Set(
            [...leftSources, ...rightSources].map(
              (src) => `${src.call}${src.path}`,
            ),
          ).size === 1
        ) {
          return;
        }

        const leftText = sourceCode.getText(node.left);
        const rightText = sourceCode.getText(node.right);

        // ... rest of logic uses example ...
        const example = `crypto.timingSafeEqual(Buffer.from(${leftText}), Buffer.from(${rightText}))`;

        context.report({
          node,
          messageId: 'timingUnsafeComparison',
          data: {
            operator: node.operator,
            strictOperator: node.operator,
            example: example,
          },
          suggest: [
            {
              messageId: 'useTimingSafeEqual',
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.replaceText(node, example),
            },
          ],
        });
        return;
      }

      // Check for insecure comparison operators
      if (node.operator === '==' || node.operator === '!=') {
        const text = sourceCode.getText(node);

        // Check if it matches any ignore pattern
        if (matchesIgnorePattern(text, ignorePatterns)) {
          return;
        }

        // `x == null` / `x != null` is the idiomatic nullish check: it matches
        // null *and* undefined in one comparison, which is exactly why it is
        // written that way. It is not a type-coercion weakness, and rewriting
        // it to `=== null` silently drops the `undefined` case. Core `eqeqeq`
        // exempts it under the `smart`/`allow-null` options for the same
        // reason. Measured on express/axios/sequelize: 73 of 161 reports from
        // this rule were this pattern.
        if (isNullLiteral(node.left) || isNullLiteral(node.right)) {
          return;
        }

        // Both operands provably strings — `==` and `===` behave identically, so
        // there is no coercion to warn about. `var accessLevel = 'user'; if
        // (accessLevel != 'user')` is a case eslint-plugin-security's own corpus
        // marks valid; we reported it, on the operator alone. The rule's subject is
        // type coercion, and coercion needs two types.
        if (isStringTyped(node.left) && isStringTyped(node.right)) {
          return;
        }

        /*
         * Only decline PLAIN type coercion.
         *
         * The timing-unsafe path above handles `===`/`!==` on a secret, so a
         * secret compared with `==` arrives here instead — and an early version
         * of this option silenced it, turning `if (apiKey == provided)` into a
         * clean file. That is the opposite of the point: loose equality on a
         * credential is worse than strict, not better, because it adds coercion
         * to a comparison that already leaks by short-circuiting.
         */
        const comparesSecret =
          isPotentialSecret(node.left) || isPotentialSecret(node.right);
        if (!reportLooseEquality && !comparesSecret) {
          return;
        }

        const strictOperator = node.operator === '==' ? '===' : '!==';
        const leftText = sourceCode.getText(node.left);
        const rightText = sourceCode.getText(node.right);
        const example = `${leftText} ${strictOperator} ${rightText}`;

        context.report({
          node: node,
          messageId: 'insecureComparison',
          data: {
            operator: node.operator,
            strictOperator,
            example,
          },
          // No `fix` here on purpose: swapping `==` for `===` can change
          // runtime behaviour when the operands differ in type, so it is not
          // safe to run under `--fix`. Offered as a suggestion the author
          // opts into.
          suggest: [
            {
              messageId: 'useStrictEquality',
              fix: (fixer: TSESLint.RuleFixer) => {
                return fixer.replaceText(node, example);
              },
            },
          ],
        });
      }
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        ({
          allowInTests = false,
          ignorePatterns = [],
          reportLooseEquality = true,
        } = options as Options);
        const { recordMetadataTails = RECORD_METADATA_TAILS } =
          options as Options;
        metadataTails = new Set(
          recordMetadataTails.map((word) => word.toLowerCase()),
        );

        const filename = context.filename;
        isTestFile = allowInTests && isTestFilePath(filename);
        sourceCode = context.sourceCode;

        // Codemods and AST-walker tools legitimately compare AST identifiers
        // (`node.key === 'foo'`, `node.name === 'bar'`) — those keys aren't
        // secrets, they're AST property names that happen to share the word
        // "key". Detect codemod context once per file.
        isCodemodFile = (() => {
          if (/\/codemod[s]?\//i.test(filename)) return true;
          if (/codemod\.[mc]?[jt]sx?$/i.test(filename)) return true;
          return fileUsesAstTooling(sourceCode.ast);
        })();
      },
      BinaryExpression: checkBinaryExpression,
    };
  },
});
