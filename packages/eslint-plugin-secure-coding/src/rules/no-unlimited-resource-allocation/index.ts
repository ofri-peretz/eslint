/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-unlimited-resource-allocation
 * Detects unlimited resource allocation vulnerabilities (CWE-770)
 *
 * Unlimited resource allocation can cause denial of service by exhausting
 * system resources like memory, file handles, or network connections.
 * This rule detects patterns where resources are allocated without limits.
 *
 * False Positive Reduction:
 * This rule uses security utilities to reduce false positives by detecting:
 * - Safe resource allocation patterns
 * - Proper resource limits
 * - JSDoc annotations (@limited-resource, @safe-allocation)
 * - Resource cleanup patterns
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  AST_NODE_TYPES,
  createRule,
  isStaticExpression,
  namesOneOf,
  memberPropertyName,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';
import { formatLLMMessage, MessageIcons } from '@interlace/eslint-devkit';
import {
  createSafetyChecker,
  type SecurityRuleOptions,
} from '@interlace/eslint-devkit';

type MessageIds =
  | 'unlimitedBufferAllocation'
  | 'unlimitedFileOperations'
  | 'unlimitedMemoryAllocation'
  | 'userControlledResourceSize'
  | 'resourceAllocationInLoop';

/**
 * The property a value exposes its magnitude on.
 *
 * `length`, `size` and `byteLength` are the language's and Node's. `count` is
 * not — it is a convention, here because a bounded read often checks one. Kept
 * as a default and made replaceable rather than quietly asserted.
 */
const DEFAULT_SIZE_PROPERTIES = [
  'length',
  'size',
  'byteLength',
  'count',
] as const;

/**
 * The option key a library accepts to cap an operation.
 *
 * `maxOutputLength` is zlib's. `maxSize` and `limit` are conventions shared by
 * body-parser, multer and a dozen others — exactly the kind of guess that
 * belongs behind an option rather than in the rule.
 */
const DEFAULT_LIMIT_OPTION_NAMES = [
  'maxOutputLength',
  'maxSize',
  'limit',
] as const;

/**
 * Constructors that reserve exactly the number of bytes they are handed.
 *
 * @protocol-constant ECMAScript's `ArrayBuffer` and `SharedArrayBuffer`. Like
 * `Buffer.alloc`, the size argument IS the allocation; there is no content
 * overload to tell apart.
 */
const BYTE_BUFFER_CONSTRUCTORS: ReadonlySet<string> = new Set([
  'ArrayBuffer',
  'SharedArrayBuffer',
]);

export interface Options extends SecurityRuleOptions {
  /**
   * Property names that carry a magnitude, used to recognise a bounded read.
   * REPLACES the default. Default: `DEFAULT_SIZE_PROPERTIES`.
   */
  sizeProperties?: readonly string[];
  /**
   * Option keys a library accepts to cap an operation, used to recognise an
   * already-bounded call. REPLACES the default.
   * Default: `DEFAULT_LIMIT_OPTION_NAMES`.
   */
  limitOptionNames?: readonly string[];
  /** Maximum allowed resource size for static analysis */
  maxResourceSize?: number;

  /** Variables that contain user input */
  userInputVariables?: string[];

  /** Safe resource allocation functions */
  safeResourceFunctions?: string[];

  /** Require resource validation */
  requireResourceValidation?: boolean;
}

type RuleOptions = [Options?];

export const noUnlimitedResourceAllocation = createRule<
  RuleOptions,
  MessageIds
>({
  name: 'no-unlimited-resource-allocation',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-unlimited-resource-allocation.md',
      description: 'Detects unlimited resource allocation that could cause DoS',
      cwe: 'CWE-770',
    },
    messages: {
      unlimitedBufferAllocation: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unlimited Buffer Allocation',
        cwe: 'CWE-770',
        description: 'Buffer allocated without size limits',
        severity: 'HIGH',
        fix: 'Set maximum buffer size limits — Not a finding if the size is a constant, or already clamped before this line',
        documentationLink: 'https://nodejs.org/api/buffer.html',
      }),
      unlimitedFileOperations: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unlimited File Operations',
        cwe: 'CWE-770',
        description: 'File operations without size limits',
        severity: 'MEDIUM',
        fix: 'Validate file size before operations — Not a finding if the decompressed bytes are counted against a ceiling downstream',
        documentationLink: 'https://nodejs.org/api/fs.html',
      }),
      unlimitedMemoryAllocation: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Unlimited Memory Allocation',
        cwe: 'CWE-770',
        description: 'Memory allocated without limits',
        severity: 'MEDIUM',
        fix: 'Set memory allocation limits — Not a finding if the length comes from data the process already holds',
        documentationLink: 'https://nodejs.org/api/buffer.html',
      }),
      userControlledResourceSize: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'User Controlled Resource Size',
        cwe: 'CWE-770',
        description: 'Resource size controlled by user input',
        severity: 'HIGH',
        fix: 'Validate and limit user-controlled resource sizes — Not a finding if the value is content rather than a byte count',
        documentationLink: 'https://cwe.mitre.org/data/definitions/770.html',
      }),
      resourceAllocationInLoop: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Resource Allocation in Loop',
        cwe: 'CWE-770',
        description: 'Resource allocation inside loop without limits',
        severity: 'HIGH',
        fix: 'Move resource allocation outside loop or add iteration limits — Not a finding if the loop bound is a constant or a collection the process already holds',
        documentationLink: 'https://cwe.mitre.org/data/definitions/770.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          sizeProperties: {
            type: 'array',
            items: { type: 'string' },
            default: [...DEFAULT_SIZE_PROPERTIES],
            description:
              'Property names that carry a magnitude. Replaces the default.',
          },
          limitOptionNames: {
            type: 'array',
            items: { type: 'string' },
            default: [...DEFAULT_LIMIT_OPTION_NAMES],
            description:
              'Option keys a library accepts to cap an operation. Replaces the default.',
          },
          maxResourceSize: {
            type: 'number',
            minimum: 1024,
            default: 1048576, // 1MB
            description:
              'Allocation size in bytes above which a call is reported',
          },
          userInputVariables: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'req',
              'request',
              'body',
              'query',
              'params',
              'input',
              'data',
            ],
            description: 'Variable names treated as user-controlled input',
          },
          safeResourceFunctions: {
            type: 'array',
            items: { type: 'string' },
            default: [
              'validateSize',
              'checkLimits',
              'limitResource',
              'safeAlloc',
            ],
            description: 'Function names that bound an allocation',
          },
          requireResourceValidation: {
            type: 'boolean',
            default: true,
            description: 'Require an explicit size check before allocating',
          },
          trustedSanitizers: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Additional function names to consider as resource validators',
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
        },
        additionalProperties: false,
      },
    ],
  },
  // §B1 — a fixture's oversized `Buffer.alloc` is the fixture's point, and a
  // test's `for (const c of req.body.items)` is a stub, not a handler. Set on
  // the rule so it holds regardless of how a consumer configures the harness.
  skipTestFiles: true,
  defaultOptions: [
    {
      maxResourceSize: 1048576, // 1MB
      userInputVariables: [
        'req',
        'request',
        'body',
        'query',
        'params',
        'input',
        'data',
      ],
      safeResourceFunctions: [
        'validateSize',
        'checkLimits',
        'limitResource',
        'safeAlloc',
      ],
      requireResourceValidation: true,
      trustedSanitizers: [],
      trustedAnnotations: [],
      strictMode: false,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let sizeProperties: Set<string>;
    let limitOptionNames: Set<string>;
    let maxResourceSize: number;
    let userInputVariables: string[];
    let safeResourceFunctions: string[];
    let requireResourceValidation: boolean;
    let trustedSanitizers: string[];
    let trustedAnnotations: string[];
    let strictMode: boolean;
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
    let REQUEST_SURFACE: ReadonlySet<string>;
    let requestRoots: Set<string>;
    /**
     * Local names bound to a decompression module. Populated from imports and
     * requires so an aliased binding (`const unzip = require('unzipper')`)
     * resolves, while an unrelated identifier that merely reads like one does
     * not.
     */
    const ARCHIVE_MODULES =
      /^(unzipper|tar|tar-stream|yauzl|adm-zip|node:zlib|zlib)$/;
    let archiveBindings: Set<string>;
    let ALLOCATORS: ReadonlySet<string>;

    const readsRequestSurface = (node: TSESTree.Node): boolean =>
      // `req['query'].size` reads the same surface `req.query.size` does, so
      // the `!node.computed` guard that used to sit here was the blind spot,
      // not a safeguard. A dynamic `req[k]` still resolves to nothing and is
      // still not a request surface.
      node.type === AST_NODE_TYPES.MemberExpression &&
      namesOneOf(propertyName(node), REQUEST_SURFACE);

    /**
     * The initializer of a local binding, or `undefined`.
     *
     * A PARAMETER deliberately returns `undefined`. A function that takes
     * `data` or `input` proves nothing about its callers — that assumption is
     * what reported mongoose's `website.js` build script and uptime-kuma's
     * base64 encoder. Propagation starts at a binding this file can actually
     * see the value of.
     */
    const initializerOf = (
      id: TSESTree.Identifier,
    ): TSESTree.Expression | undefined => {
      const resolved = context.sourceCode
        .getScope(id)
        .references.find((ref) => ref.identifier === id)?.resolved;
      const def = resolved?.defs[0];
      if (def?.type !== 'Variable') return undefined;
      return def.node.init ?? undefined;
    };

    /** The scope variable a REFERENCE to an identifier resolves to. */
    const variableOf = (
      id: TSESTree.Identifier,
    ): TSESLint.Scope.Variable | null =>
      context.sourceCode
        .getScope(id)
        .references.find((ref) => ref.identifier === id)?.resolved ?? null;

    /**
     * `const { query: { limit } } = req` / `const { body } = req` — a binding
     * destructured straight off a request root, whose OUTERMOST key is a
     * request surface. The initializer is the bare root, which is not itself
     * a surface read, so the pattern's key is the evidence `req.query` would
     * otherwise have been.
     */
    const destructuresRequestSurface = (id: TSESTree.Identifier): boolean => {
      const def = context.sourceCode
        .getScope(id)
        .references.find((ref) => ref.identifier === id)?.resolved?.defs[0];
      if (
        def?.type !== 'Variable' ||
        def.node.init?.type !== AST_NODE_TYPES.Identifier ||
        !requestRoots.has(def.node.init.name.toLowerCase())
      ) {
        return false;
      }
      let outermostKey: string | null = null;
      for (
        let child: TSESTree.Node = def.name;
        child !== def.node.id;
        child = child.parent as TSESTree.Node
      ) {
        const parent = child.parent as TSESTree.Node;
        // The walk starts at a binding, so it only ever reaches a Property
        // through its value, never its key.
        if (parent.type === AST_NODE_TYPES.Property) {
          outermostKey = objectKeyName(parent);
        }
      }
      return namesOneOf(outermostKey, REQUEST_SURFACE);
    };

    /**
     * @param depth Guards against a binding cycle (`var a = b; var b = a;`) and
     * caps the walk.
     *
     * Twelve, not six. The budget is spent by AST depth rather than by hops
     * between bindings, and a single ordinary expression eats most of six:
     *
     *   const url  = new URL(req.url, 'http://localhost');
     *   const size = Number(url.searchParams.get('size'));
     *   Buffer.alloc(size)
     *
     * costs 7 — Identifier, Call, Call, Member, Member, Identifier, New — and
     * at a cap of six the rule missed `benchmarks/corpus/CWE-770/vulnerable/
     * buffer-alloc-user.js` by one level while reporting the same shape
     * written on one line.
     */
    const isInvokerControlled = (node: TSESTree.Node, depth = 0): boolean => {
      if (depth > 12) return false;
      switch (node.type) {
        case AST_NODE_TYPES.Identifier: {
          if (
            requestRoots.has(node.name.toLowerCase()) &&
            readsRequestSurface(node.parent)
          ) {
            return true;
          }
          if (destructuresRequestSurface(node)) return true;
          const init = initializerOf(node);
          return init !== undefined && isInvokerControlled(init, depth + 1);
        }
        case AST_NODE_TYPES.MemberExpression:
          // `process` is deliberately NOT a root here, and that is the same
          // answer `node-security/detect-non-literal-fs-filename` gives.
          //
          // `process.env` and `process.argv` are chosen by whoever started the
          // process — already trusted with it. Treating them as hostile input
          // reported a CLI writing its own pidfile and a build script reading
          // the path it was handed:
          //
          //   fs.writeFileSync(pidFile, process.pid.toString())
          //                                    pm2 lib/ProcessContainer.js:70
          //   fs.readFileSync(path.join(process.env.PM2_HOME, 'agent.json5'))
          //                                    pm2 lib/API/Serve.js:216
          //   fs.readFileSync(file, 'utf8')   // file <- process.argv
          //                             webpack tooling/decode-debug-hash.js:7
          //
          // For CWE-770 the argument is airtight: an operator who can set
          // `MAX_HEAP` can equally just not start the process. There is no
          // denial of service in obeying them.
          return (
            isInvokerControlled(node.object, depth + 1) ||
            (node.computed && isInvokerControlled(node.property, depth + 1))
          );
        case AST_NODE_TYPES.CallExpression:
        case AST_NODE_TYPES.NewExpression:
          return (
            isInvokerControlled(node.callee, depth + 1) ||
            // A SpreadElement falls to `default` below: not followed.
            node.arguments.some((argument) =>
              isInvokerControlled(argument, depth + 1),
            )
          );
        case AST_NODE_TYPES.BinaryExpression:
        case AST_NODE_TYPES.LogicalExpression:
          return (
            isInvokerControlled(node.left as TSESTree.Node, depth + 1) ||
            isInvokerControlled(node.right, depth + 1)
          );
        case AST_NODE_TYPES.ConditionalExpression:
          return (
            isInvokerControlled(node.consequent, depth + 1) ||
            isInvokerControlled(node.alternate, depth + 1)
          );
        case AST_NODE_TYPES.TemplateLiteral:
          return node.expressions.some((e) =>
            isInvokerControlled(e, depth + 1),
          );
        case AST_NODE_TYPES.AwaitExpression:
        case AST_NODE_TYPES.UnaryExpression:
          return isInvokerControlled(node.argument, depth + 1);
        case AST_NODE_TYPES.TSAsExpression:
        case AST_NODE_TYPES.TSNonNullExpression:
          return isInvokerControlled(node.expression, depth + 1);
        default:
          return false;
      }
    };

    const isUserInput = (expression: TSESTree.Expression): boolean =>
      isInvokerControlled(expression);

    /**
     * Could this argument be a SIZE?
     *
     * `Buffer.alloc(x)` and `new Array(x)` always read `x` as a length. The
     * deprecated `new Buffer(x)` does not — it is overloaded, and only a
     * NUMBER makes it reserve `x` bytes. Given a string, array or Buffer it
     * copies, allocating exactly what the caller already holds.
     *
     * The rule ignored that and reported uptime-kuma's base64 encoder:
     *
     *   let dataBase64 = Buffer.isBuffer(data)
     *     ? data.toString('base64')
     *     : new Buffer(data).toString('base64');
     *       uptime-kuma server/image-data-uri.js:45
     *
     * — where the ternary guarding the call is itself the proof that `data` is
     * not a number. A conversion is not an allocation the invoker can size.
     */
    const couldBeASize = (node: TSESTree.Node): boolean => {
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
          return typeof node.value === 'number';
        case AST_NODE_TYPES.BinaryExpression:
          return ['+', '-', '*', '/', '%', '**', '<<', '>>'].includes(
            node.operator,
          );
        case AST_NODE_TYPES.UnaryExpression:
          return (
            node.operator === '+' ||
            node.operator === '-' ||
            node.operator === '~'
          );
        case AST_NODE_TYPES.CallExpression: {
          const callee = node.callee;
          if (callee.type === AST_NODE_TYPES.Identifier) {
            return ['Number', 'parseInt', 'parseFloat', 'BigInt'].includes(
              callee.name,
            );
          }
          return (
            callee.type === AST_NODE_TYPES.MemberExpression &&
            callee.object.type === AST_NODE_TYPES.Identifier &&
            callee.object.name === 'Math'
          );
        }
        case AST_NODE_TYPES.MemberExpression:
          // Same: `body['size']` is the same size property as `body.size`.
          return namesOneOf(propertyName(node), sizeProperties);
        case AST_NODE_TYPES.Identifier: {
          const init = initializerOf(node);
          // A binding this file cannot see the value of is left ALONE rather
          // than assumed numeric: `new Buffer(param)` is a conversion far more
          // often than it is an allocation.
          return init !== undefined && couldBeASize(init);
        }
        case AST_NODE_TYPES.LogicalExpression:
          return (
            couldBeASize(node.left as TSESTree.Node) || couldBeASize(node.right)
          );
        case AST_NODE_TYPES.ConditionalExpression:
          return couldBeASize(node.consequent) || couldBeASize(node.alternate);
        case AST_NODE_TYPES.TSAsExpression:
        case AST_NODE_TYPES.TSNonNullExpression:
          return couldBeASize(node.expression);
        default:
          return false;
      }
    };

    /**
     * Check if resource allocation has size validation
     */
    // All call sites invoke this only after already confirming `args.length > 0`,
    // so the "no arguments" case is unreachable and intentionally not handled here.
    const hasSizeValidation = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const args = node.arguments;

      // Check if size argument is a validated expression
      const sizeArg = args[0];

      // The clamp is almost never written AT the allocation. It is written one
      // line above it:
      //
      //   const size = Math.min(Math.max(requested, 0), MAX_BYTES);
      //   const buf = Buffer.alloc(size);
      //
      // — benchmarks/corpus/CWE-770/safe/buffer-alloc-clamped.js, the fixture
      // that exists to say this MUST NOT be reported. Reading only the text of
      // `sizeArg` sees the four characters `size` and no clamp at all, so once
      // taint began propagating through initializers the safe fixture started
      // reporting. The validation has to follow the binding the taint follows.
      //
      // No `?? sizeArg` fallback on the lookup: every caller reaches here
      // through `isUserInput(sizeArg) && !hasSizeValidation(node)`, and an
      // Identifier is invoker-controlled ONLY through its initializer — a bare
      // root cannot qualify, because the evidence a root needs is a
      // request-surface member access, which would make `sizeArg` the member
      // expression instead. So the binding always resolves here, and a
      // fallback would be a branch no test could enter.
      const sizeText =
        sizeArg.type === AST_NODE_TYPES.Identifier
          ? `${sourceCode.getText(sizeArg)} ${sourceCode.getText(initializerOf(sizeArg)!)}`
          : sourceCode.getText(sizeArg);

      // Look for validation patterns
      return (
        sizeText.includes('Math.min(') ||
        sizeText.includes('Math.max(') ||
        sizeText.includes('Math.clamp(') ||
        safeResourceFunctions.some((func) => sizeText.includes(func))
      );
    };

    /**
     * Does `test` bound `name` from above — `name > MAX`, `name >= MAX`,
     * `MAX < name`, `MAX <= name` — anywhere in an `||` / `&&` chain?
     */
    const testsUpperBound = (test: TSESTree.Node, name: string): boolean => {
      if (test.type === AST_NODE_TYPES.LogicalExpression) {
        return (
          testsUpperBound(test.left, name) || testsUpperBound(test.right, name)
        );
      }
      if (test.type !== AST_NODE_TYPES.BinaryExpression) return false;
      const isName = (side: TSESTree.Node): boolean =>
        side.type === AST_NODE_TYPES.Identifier && side.name === name;
      return (
        ((test.operator === '>' || test.operator === '>=') &&
          isName(test.left)) ||
        ((test.operator === '<' || test.operator === '<=') &&
          isName(test.right))
      );
    };

    /** A statement that never falls through: `throw`, `return`, or a block ending in one. */
    const alwaysExits = (statement: TSESTree.Statement): boolean => {
      const last =
        statement.type === AST_NODE_TYPES.BlockStatement
          ? statement.body.at(-1)
          : statement;
      return (
        last?.type === AST_NODE_TYPES.ThrowStatement ||
        last?.type === AST_NODE_TYPES.ReturnStatement
      );
    };

    /**
     * Is the size checked against a maximum, and rejected, before this
     * allocation runs? The doc's own correct example:
     *
     *   const size = parseInt(req.query.size);
     *   if (size > MAX_SIZE || size <= 0) throw new Error('Invalid size');
     *   const buffer = Buffer.alloc(size);
     *
     * `requireResourceValidation` asks for exactly this check, and the rule
     * reported it anyway: only a `Math.min` clamp or a named validator counted.
     * An earlier `if` in an enclosing block whose test bounds the binding from
     * above and whose body always exits is the guard.
     */
    const hasUpperBoundGuard = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const [sizeArg] = node.arguments;
      if (sizeArg.type !== AST_NODE_TYPES.Identifier) return false;
      // Every ancestor up to the Program; ESLint ends the chain with `null`.
      for (
        let child: TSESTree.Node = node,
          parent: TSESTree.Node | undefined = node.parent;
        parent;
        child = parent, parent = parent.parent
      ) {
        if (
          parent.type !== AST_NODE_TYPES.BlockStatement &&
          parent.type !== AST_NODE_TYPES.Program
        ) {
          continue;
        }
        const statements: readonly TSESTree.Node[] = parent.body;
        if (
          statements
            .slice(0, statements.indexOf(child))
            .some(
              (statement) =>
                statement.type === AST_NODE_TYPES.IfStatement &&
                testsUpperBound(statement.test, sizeArg.name) &&
                alwaysExits(statement.consequent),
            )
        ) {
          return true;
        }
      }
      return false;
    };

    /** Clamped, run through a validator, or rejected above a maximum. */
    const isBounded = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => hasSizeValidation(node) || hasUpperBoundGuard(node);

    /**
     * Estimate resource size from static analysis
     */
    const estimateResourceSize = (
      sizeExpression: TSESTree.Expression,
    ): number | null => {
      if (
        sizeExpression.type === 'Literal' &&
        typeof sizeExpression.value === 'number'
      ) {
        return sizeExpression.value;
      }

      // Handle binary expressions like 1024 * 1024 * 100
      if (sizeExpression.type === 'BinaryExpression') {
        const left = estimateResourceSize(
          sizeExpression.left as TSESTree.Expression,
        );
        const right = estimateResourceSize(
          sizeExpression.right as TSESTree.Expression,
        );

        if (left !== null && right !== null) {
          switch (sizeExpression.operator) {
            case '*':
              return left * right;
            case '+':
              return left + right;
            case '-':
              return left - right;
            case '/':
              return right !== 0 ? left / right : null;
            default:
              return null;
          }
        }
      }

      return null;
    };

    const noteArchiveBinding = (local: string, source: string): void => {
      if (ARCHIVE_MODULES.test(source)) archiveBindings.add(local);
    };

    /**
     * The loop whose body this node sits in, or `undefined`. Reached through
     * the BODY — `for (var e = Array(t), u = 0; …)` runs its init once, however
     * dynamic `t` is.
     */
    const enclosingLoop = (
      node: TSESTree.Node,
    ):
      | TSESTree.ForStatement
      | TSESTree.ForOfStatement
      | TSESTree.ForInStatement
      | TSESTree.WhileStatement
      | TSESTree.DoWhileStatement
      | undefined => {
      let child: TSESTree.Node = node;
      let current: TSESTree.Node | undefined = node.parent;
      // `!= null`, not `!== undefined`: at Program the parent is `null`, and a
      // strict-undefined loop walks straight past it into a TypeError. The
      // corpus fixture crashed the rule on the first run because of it.
      while (current != null) {
        switch (current.type) {
          case AST_NODE_TYPES.ForStatement:
            return current.init === child ? undefined : current;
          case AST_NODE_TYPES.ForOfStatement:
          case AST_NODE_TYPES.ForInStatement:
            return current.right === child ? undefined : current;
          case AST_NODE_TYPES.WhileStatement:
          case AST_NODE_TYPES.DoWhileStatement:
            return current;
          default:
            break;
        }
        child = current;
        current = current.parent;
      }
      return undefined;
    };

    /**
     * An allocation inside a loop THE INVOKER DECIDES THE LENGTH OF.
     *
     * The predicate this replaces asked only: is the callee one of the
     * allocators, is the first argument something other than a numeric
     * literal, and is it inside a loop. That shape is ordinary JavaScript, and
     * it produced 132 of this rule's 173 findings on the 20-repo corpus —
     * 107 of them a single expression:
     *
     *   const sccSet = new Set(scc);                directus build-import-plan.ts:124
     *   sourceTypes = new Set(sourceTypes);         webpack lib/ChunkGraph.js:769
     *   const bd = new Set(pkg.bundleDependencies || [])   npm/cli add-rm-pkg-deps.js:65
     *
     * Not one of them is a resource-exhaustion vulnerability, and the reason is
     * structural rather than a matter of taste. `Set`, `Map`, `WeakSet` and
     * `WeakMap` do not take a SIZE — they take an iterable that the program is
     * already holding in memory. Copying it allocates O(data you already have),
     * which cannot be amplified by anyone. There is no input that makes
     * `new Set(scc)` allocate more than `scc` already costs.
     *
     * What CWE-770 actually describes is an allocation the invoker can make
     * arbitrarily large. Two shapes do that, and the rule already reports the
     * first one (`userControlledResourceSize`): a size argument under the
     * invoker's control. The second is this path's reason to exist and cannot
     * be seen at the allocation at all —
     *
     *   const reportCount = parseInt(req.query.count) || 1;
     *   for (let i = 0; i < reportCount; i++) {
     *     const reportBuffer = Buffer.alloc(1024 * 1024);   // a FIXED 1 MB
     *   }
     *
     * — where every individual allocation is bounded and the TRIP COUNT is not.
     * So the evidence this path requires is on the loop, not on the argument,
     * and a literal size no longer excuses the allocation: a fixed 1 MB taken
     * an invoker-chosen number of times is the finding.
     */
    const isAllocationInLoopBody = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): boolean => {
      const callee = node.callee;
      let name: string | undefined;
      // `Buffer['alloc'](n)` allocates exactly what `Buffer.alloc(n)` does.
      // Resolved once, before the guard, so the dotted name is built from the
      // binding the guard accepted rather than a cast second call.
      const member = memberPropertyName(callee);
      if (callee.type === 'Identifier') {
        name = callee.name;
      } else if (
        callee.type === 'MemberExpression' &&
        callee.object.type === 'Identifier' &&
        member !== null
      ) {
        name = `${callee.object.name}.${member}`;
      }
      if (name === undefined || !ALLOCATORS.has(name)) return false;

      const loop = enclosingLoop(node);
      if (loop === undefined) return false;

      // The bound: what the loop iterates over, or what its test compares
      // against. `for (const x of req.body.items)` and
      // `for (let i = 0; i < count; i++)` are the same finding.
      const bound =
        loop.type === AST_NODE_TYPES.ForOfStatement ||
        loop.type === AST_NODE_TYPES.ForInStatement
          ? loop.right
          : (loop.test ?? undefined);
      return bound !== undefined && isInvokerControlled(bound);
    };

    /**
     * `Array(n)` / `new Array(n)`: an unbounded invoker-supplied length, or a
     * literal length above `maxResourceSize`. Every element costs at least a
     * byte, so a length past the byte budget is past it in bytes as well.
     */
    const checkArrayLength = (
      node: TSESTree.CallExpression | TSESTree.NewExpression,
    ): void => {
      const args = node.arguments;
      if (args.length !== 1) return;
      const sizeArg = args[0];
      if (sizeArg.type === 'SpreadElement') return;
      const unbounded = isUserInput(sizeArg) && !isBounded(node);
      const estimatedSize = estimateResourceSize(sizeArg);
      if (
        !unbounded &&
        (estimatedSize === null || estimatedSize <= maxResourceSize)
      ) {
        return;
      }
      if (safetyChecker.isSafe(node, context)) {
        return;
      }
      context.report({
        node: sizeArg,
        messageId: 'unlimitedMemoryAllocation',
      });
    };

    return {
      before() {
        const options = context.options[0] || {};
        sizeProperties = new Set<string>(
          options.sizeProperties ?? DEFAULT_SIZE_PROPERTIES,
        );
        limitOptionNames = new Set<string>(
          options.limitOptionNames ?? DEFAULT_LIMIT_OPTION_NAMES,
        );
        ({
          maxResourceSize = 1048576,
          userInputVariables = [
            'req',
            'request',
            'body',
            'query',
            'params',
            'input',
            'data',
          ],
          safeResourceFunctions = [
            'validateSize',
            'checkLimits',
            'limitResource',
            'safeAlloc',
          ],
          requireResourceValidation = true,
          trustedSanitizers = [],
          trustedAnnotations = [],
          strictMode = false,
        } = options);

        sourceCode = context.sourceCode;

        // Create safety checker for false positive detection
        safetyChecker = createSafetyChecker({
          trustedSanitizers,
          trustedAnnotations,
          trustedOrmPatterns: [],
          strictMode,
        });

        /**
         * Does this expression carry a value the INVOKER supplies?
         *
         * What this replaces was one line —
         *
         *     const exprText = sourceCode.getText(expression);
         *     return patterns.some(pattern => exprText.includes(pattern));
         *
         * — substring matching over printed source against
         * `['req','request','body','query','params','input','data']`. On the
         * 20-repo corpus it failed in BOTH directions at once:
         *
         *   FP  fs.readFileSync(path.join(Database.dataDir, 'db-config.json'))
         *         'data' inside 'dataDir'
         *         uptime-kuma server/database.js:208
         *   FP  databaseOptions.ssl.ca = fs.readFileSync(queryParams.ca)
         *         'query' inside 'queryParams' — which holds the parsed POSTGRES
         *         CONNECTION URI, supplied by the operator's own configuration
         *         parse-server src/Adapters/Storage/Postgres/PostgresConfigParser.js:30
         *   FP  fs.writeFileSync(entryMetadataPath, JSON.stringify(data.metadata))
         *         'data' inside 'Metadata'
         *         strapi packages/core/data-transfer/.../destination/index.ts:175
         *   FP  fs.readFileSync(path.resolve(cwd, inputFile))
         *         'input' inside 'inputFile'
         *         mongoose scripts/website.js:512
         *
         *   FN  const size = Number(url.searchParams.get('size'));
         *       const buf = Buffer.alloc(size);
         *         'size' contains none of the seven patterns, so the rule did not
         *         report benchmarks/corpus/CWE-770/vulnerable/buffer-alloc-user.js
         *         — ITS OWN FIXTURE. Measured 2026-08-18: the rule detected 0 of
         *         the 2 vulnerable CWE-770 fixtures it was written against while
         *         emitting 173 findings across the corpus.
         *
         * The replacement asks where the value CAME FROM, on the AST. A root the
         * invoker owns, proven by a member access naming a request surface, and
         * propagated through local `const`/`let` initializers so a value that has
         * been through `Number(...)` or `new URL(...)` is still recognised.
         *
         * Deliberately the same shape as `node-security/detect-non-literal-fs-filename`:
         * a value is either invoker-supplied or it is not, and two rules in one
         * ecosystem must not answer that question differently.
         */
        /**
         * @protocol-constant These are framework API surfaces, not a tunable
         * vocabulary: `body`, `query`, `params`, `headers` and `cookies` are
         * Express and Koa's own property names, `url`/`originalUrl`/`rawBody`/
         * `files`/`payload` are the request objects of Node's http, Koa, Fastify
         * and hapi, and `searchParams` is WHATWG `URL`. A framework either has
         * them or is not the framework. Making the set editable would let a
         * consumer delete `body` and silence CWE-770 on
         * `Buffer.alloc(req.body.size)` — the canonical finding this rule exists
         * for — while the rule went on reporting elsewhere and looked healthy.
         * The tunable half of the question is the ROOT, which is
         * `userInputVariables`, and taint reaches any local the root flows into.
         *
         * `node-security/detect-non-literal-fs-filename` holds the same set for
         * the same reason. Two rules in one ecosystem must not disagree about
         * what a request looks like.
         */
        REQUEST_SURFACE = new Set([
          'body',
          'query',
          'params',
          'headers',
          'cookies',
          'url',
          'originalUrl',
          'rawBody',
          'files',
          'payload',
          'searchParams',
        ]);

        /**
         * `userInputVariables` names the ROOTS, matched whole and case-insensitively.
         * `dataDir` is not `data`, and `queryParams` is not `query`.
         */
        requestRoots = new Set(
          userInputVariables.map((name) => name.toLowerCase()),
        );
        archiveBindings = new Set<string>(['zlib']);

        /**
         * A call that actually allocates, sized by something non-constant, inside a
         * loop BODY.
         *
         * Three separate requirements, each of which the old substring heuristic
         * lacked:
         *
         * 1. The callee is an allocation, matched exactly — not text that contains
         *    'Array'. `Buffer.byteLength` and `Array.isArray` are not allocations.
         * 2. There is a size argument and it is not a numeric literal. A zero-arg
         *    `new Set()` allocates a constant, and `Buffer.alloc(512)` is bounded.
         * 3. It is in the loop's BODY, not its init. `for (var e = Array(t), u = 0; …)`
         *    runs once, however dynamic `t` is.
         *
         * @protocol-constant Every entry is a built-in global: the ECMAScript
         * collection constructors (`Array`, `Map`, `Set`, `WeakMap`, `WeakSet`) and
         * Node's `Buffer` allocation API (`Buffer.alloc`, `Buffer.allocUnsafe`,
         * `Buffer.allocUnsafeSlow`, and `Buffer` itself). Those are the only calls
         * in the language that take a size argument and reserve memory for it, so
         * the set is closed by the platform rather than curated from a domain — a
         * consumer's own allocator is a wrapper around one of these, and the
         * wrapped call is where the loop bound is missing. Making it editable would
         * let a consumer delete `Buffer.allocUnsafe` and silence CWE-770 on exactly
         * the unbounded per-iteration allocation the rule exists to find, or add an
         * ordinary factory and report every `new Thing(n)` inside a loop.
         */
        ALLOCATORS = new Set([
          'Buffer.alloc',
          'Buffer.allocUnsafe',
          'Buffer.allocUnsafeSlow',
          'Buffer',
          'Array',
          'Map',
          'Set',
          'WeakMap',
          'WeakSet',
        ]);
      },
      ImportDeclaration(node: TSESTree.ImportDeclaration) {
        for (const spec of node.specifiers) {
          if (
            spec.type === 'ImportDefaultSpecifier' ||
            spec.type === 'ImportNamespaceSpecifier'
          ) {
            noteArchiveBinding(spec.local.name, String(node.source.value));
          }
        }
      },

      VariableDeclarator(node: TSESTree.VariableDeclarator) {
        if (
          node.id.type === 'Identifier' &&
          node.init?.type === 'CallExpression' &&
          node.init.callee.type === 'Identifier' &&
          node.init.callee.name === 'require' &&
          node.init.arguments[0]?.type === 'Literal'
        ) {
          noteArchiveBinding(
            node.id.name,
            String(node.init.arguments[0].value),
          );
        }
      },

      // Check Buffer allocation
      CallExpression(node: TSESTree.CallExpression) {
        const callee = node.callee;
        // No `calleeText` here any more. Printing the callee and testing the
        // string was the last decision in this handler taken on source text
        // rather than structure, and it went with the cache path below.

        // Check for Buffer.alloc() and Buffer.allocUnsafe()
        const isBufferAlloc =
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          callee.object.name === 'Buffer' &&
          (propertyName(callee) === 'alloc' ||
            propertyName(callee) === 'allocUnsafe');

        // `new Buffer(n)` is a NewExpression, handled on that path below.
        if (isBufferAlloc) {
          const args = node.arguments;
          if (args.length > 0) {
            const sizeArg = args[0];

            // Check if size comes from user input (but skip if validated).
            // When `requireResourceValidation` is disabled, callers have opted
            // out of the "must call a validator" requirement entirely, so this
            // branch is skipped regardless of whether validation is present.
            if (
              requireResourceValidation &&
              sizeArg.type !== 'SpreadElement' &&
              isUserInput(sizeArg) &&
              !isBounded(node)
            ) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node: sizeArg,
                messageId: 'userControlledResourceSize',
              });
              return;
            }

            // Check if size exceeds limits
            const estimatedSize =
              sizeArg.type === 'SpreadElement'
                ? null
                : estimateResourceSize(sizeArg);
            if (estimatedSize && estimatedSize > maxResourceSize) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node: sizeArg,
                messageId: 'unlimitedBufferAllocation',
              });
              return;
            }

            // NOTE: a `missingResourceLimits` check previously lived here for
            // "non-literal, user-input sizes with no validation" — but that
            // condition is a strict subset of the userControlledResourceSize
            // check above (same `isUserInput(sizeArg) && !hasSizeValidation(node)`
            // predicate), which already reports and returns first. It was
            // therefore unreachable dead code and has been removed
            // (behavior-neutral: no observable path changes).
          }
        }

        // Check for multer configuration without limits
        if (callee.type === 'Identifier' && callee.name === 'multer') {
          const args = node.arguments;
          if (args.length > 0 && args[0].type === 'ObjectExpression') {
            const props = args[0].properties as TSESTree.ObjectLiteralElement[];

            // Check for valid limits definition
            const hasValidLimits = props.some(
              (prop: TSESTree.ObjectLiteralElement): boolean => {
                if (
                  prop.type !== 'Property' ||
                  prop.key.type !== 'Identifier'
                ) {
                  return false;
                }

                // Direct fileSize (not standard but maybe used?)
                if (prop.key.name === 'fileSize') return true;

                // Limits object
                if (
                  prop.key.name === 'limits' &&
                  prop.value.type === 'ObjectExpression'
                ) {
                  return prop.value.properties.some(
                    (
                      limitProp: TSESTree.ObjectLiteralElement,
                    ): limitProp is TSESTree.Property =>
                      limitProp.type === 'Property' &&
                      limitProp.key.type === 'Identifier' &&
                      limitProp.key.name === 'fileSize',
                  );
                }

                return false;
              },
            );

            if (!hasValidLimits) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node,
                messageId: 'unlimitedFileOperations',
              });
            }
          }
          return;
        }

        // Check for fs writes. A read is left out: a request value in its path
        // picks which file is read, not how big it is. That is path traversal
        // (CWE-22), which node-security/no-arbitrary-file-access reports.
        if (
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          callee.object.name === 'fs' &&
          // @vocabulary Node fs API
          ['writeFile', 'writeFileSync'].includes(propertyName(callee) ?? '')
        ) {
          const args = node.arguments;
          if (args.length > 0) {
            // Check if file path comes from user input
            const pathArg = args[0];

            // A path nothing can steer cannot fill files of an attacker's choosing.
            // This was a bespoke `path.join(__dirname, ...literals)` special case, so
            // `path.resolve`, a `const` holding the path, and
            // `require.resolve('eslint/package.json')` all fell through to the
            // user-input check and reported. `isStaticExpression` covers all of them,
            // and every rule in the ecosystem shares the same answer.
            if (
              pathArg.type !== 'SpreadElement' &&
              isStaticExpression({
                node: pathArg,
                scope: context.sourceCode.getScope(pathArg),
              })
            ) {
              return;
            }

            if (pathArg.type !== 'SpreadElement' && isUserInput(pathArg)) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node: pathArg,
                messageId: 'unlimitedFileOperations',
              });
            }
          }
        }

        // Check for Array constructor with user input
        if (callee.type === 'Identifier' && callee.name === 'Array') {
          checkArrayLength(node);
        }

        // ZIP bomb detection — unlimited decompression.
        //
        // This was `calleeText.includes('unzipper') || calleeText.includes('Extract')`
        // over the callee's printed text, reporting unconditionally. The bare
        // substring 'Extract' matched passport-jwt's standard configuration —
        //
        //   jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken()
        //
        // — so four separate repos in the wild corpus were told their bearer
        // token extractor was an unbounded decompression. Nine findings, none
        // of them touching an archive.
        //
        // Match the decompression APIs on the AST instead: the receiver must
        // be a known archive library, or the callee a known stream factory.
        const isDecompression = (): boolean => {
          if (callee.type !== 'MemberExpression') return false;
          const member = callee as TSESTree.MemberExpression;
          const receiver =
            member.object.type === 'Identifier' ? member.object.name : '';
          // Resolve the receiver to what it was imported from, not to what it
          // is called. `const unzip = require('unzipper')` is the ordinary
          // spelling, and matching the variable name would miss it — the same
          // names-are-not-evidence mistake this fix exists to correct.
          if (!archiveBindings.has(receiver)) return false;
          // `unzipper['Extract']({ path })` is the same factory as
          // `unzipper.Extract({ path })`. Reading `property.name` directly
          // meant the subscript spelling decompressed unbounded, unreported.
          const method = propertyName(member) ?? '';
          return /^(Extract|Parse|extract|createGunzip|createUnzip|createInflate|open)$/.test(
            method,
          );
        };

        /**
         * `zlib.createGunzip({ maxOutputLength: 50 * 1024 * 1024 })` is the
         * fix this report asks for, so a call that already carries it must
         * stop reporting — otherwise the only remedy on offer is the one the
         * author already applied.
         */
        const hasDecompressionLimit = (): boolean =>
          node.arguments.some(
            (argument) =>
              argument.type === 'ObjectExpression' &&
              argument.properties.some(
                (property) =>
                  property.type === 'Property' &&
                  property.key.type === 'Identifier' &&
                  limitOptionNames.has(property.key.name),
              ),
          );

        /**
         * Does the enclosing function COUNT the decompressed bytes and stop?
         *
         * `maxOutputLength` is one way to bound a decompression stream. It is
         * not the only one, and the rule reporting a file that already
         * implements a bound is the failure mode this rule has committed once
         * before (it flagged a size cap as an unbounded allocation).
         *
         * axios pipes the unzip stream and then counts what comes out of it:
         *
         *   streams.push(zlib.createUnzip(zlibOptions));        http.js:1193
         *   …
         *   totalResponseBytes += chunk.length;                 http.js:1241
         *   if (totalResponseBytes > limit) throw new AxiosError(…)
         *
         * That is an output bound, spelled differently. Both axios findings on
         * the 20-repo corpus were this, and the other three sites — nodemailer
         * `lib/fetch/index.js:282`, directus `api/src/services/files.ts:551`,
         * strapi `.../file/providers/source/index.ts:260` — contain no such
         * accumulator anywhere in the file.
         *
         * Matched on the AST, in two halves that must BOTH be present: an
         * accumulator incremented by the length of something, and a relational
         * comparison naming that accumulator. Neither half alone is evidence —
         * `total += x.length` on its own is just a byte count.
         */
        const countsOutputBytes = (): boolean => {
          // `variableScope.block` is the enclosing function, or Program at the
          // top level. Walking `node.parent` by hand needs a "ran off the top"
          // branch that a real tree can never take, and an unreachable branch
          // is a permanent hole in a package held at 100% coverage.
          const scope = context.sourceCode.getScope(node).variableScope.block;

          const accumulators = new Set<string>();
          const compared = new Set<string>();
          const visit = (current: unknown): void => {
            if (current === null || typeof current !== 'object') return;
            if (Array.isArray(current)) {
              for (const item of current) visit(item);
              return;
            }
            const candidate = current as TSESTree.Node;
            if (
              candidate.type === AST_NODE_TYPES.AssignmentExpression &&
              candidate.operator === '+=' &&
              candidate.left.type === AST_NODE_TYPES.Identifier &&
              candidate.right.type === AST_NODE_TYPES.MemberExpression &&
              (propertyName(candidate.right) === 'length' ||
                propertyName(candidate.right) === 'byteLength')
            ) {
              accumulators.add(candidate.left.name);
            }
            if (
              candidate.type === AST_NODE_TYPES.BinaryExpression &&
              ['>', '>=', '<', '<='].includes(candidate.operator)
            ) {
              for (const side of [candidate.left, candidate.right]) {
                if (side.type === AST_NODE_TYPES.Identifier)
                  compared.add(side.name);
              }
            }
            for (const [key, value] of Object.entries(candidate)) {
              if (key === 'parent') continue;
              visit(value);
            }
          };
          visit(scope);
          return [...accumulators].some((name) => compared.has(name));
        };

        /**
         * Is a literal (or a binding to one) an options object that carries a
         * limit key — `{ limit }`, `{ limit: options.limit }`, `{ maxSize }`?
         */
        const carriesLimit = (argument: TSESTree.Node): boolean => {
          let object: TSESTree.Node | undefined = argument;
          if (argument.type === AST_NODE_TYPES.Identifier) {
            const variable = variableOf(argument);
            const definition = variable?.defs[0];
            // A plain `const opts = { ... }` that is never written again. A
            // destructured name holds a PART of its source, not the source, and
            // a reassigned one may no longer hold the literal that was read.
            object =
              variable?.defs.length === 1 &&
              definition?.node.type === AST_NODE_TYPES.VariableDeclarator &&
              definition.node.id.type === AST_NODE_TYPES.Identifier &&
              variable.references.filter((ref) => ref.isWrite()).length === 1
                ? (definition.node.init ?? undefined)
                : undefined;
          }
          return (
            object?.type === AST_NODE_TYPES.ObjectExpression &&
            object.properties.some(
              (property) =>
                property.type === AST_NODE_TYPES.Property &&
                !property.computed &&
                property.key.type === AST_NODE_TYPES.Identifier &&
                limitOptionNames.has(property.key.name),
            )
          );
        };

        /** The variable a value is stored in, for `v = <node>` / `const v = <node>`. */
        const holderOf = (
          value: TSESTree.Node,
        ): TSESLint.Scope.Variable | null => {
          const parent = value.parent;
          if (
            parent?.type === AST_NODE_TYPES.VariableDeclarator &&
            parent.init === value &&
            parent.id.type === AST_NODE_TYPES.Identifier
          ) {
            return context.sourceCode.getDeclaredVariables(
              parent,
            )[0] as TSESLint.Scope.Variable;
          }
          if (
            parent?.type === AST_NODE_TYPES.AssignmentExpression &&
            parent.right === value &&
            parent.left.type === AST_NODE_TYPES.Identifier
          ) {
            return variableOf(parent.left);
          }
          return null;
        };

        /**
         * Is the stream in this variable handed to a call that also receives a
         * limit — `getBody(stream, { limit })`? A decompression stream has no
         * cap of its own; the consumer that reads it is where the cap lives, and
         * `raw-body` destroys the stream when the limit is passed.
         */
        const handedToLimitedConsumer = (
          variable: TSESLint.Scope.Variable,
          createdAt: number,
        ): boolean =>
          variable.references.some((reference) => {
            const call = reference.identifier.parent;
            return (
              call?.type === AST_NODE_TYPES.CallExpression &&
              // A consumer that ran before the stream existed bounds another one.
              call.range[0] >= createdAt &&
              call.arguments.some(
                (argument) => argument === reference.identifier,
              ) &&
              call.arguments.some(
                (argument) =>
                  argument !== reference.identifier && carriesLimit(argument),
              )
            );
          });

        /**
         * Is this stream limited downstream? Two shapes: the stream lands in a
         * local that a limited consumer reads, or it is `return`ed from a local
         * factory (`createDecompressionStream`) whose every call site stores it
         * in such a local. A factory with no call site, or one called without a
         * limited consumer, stays reported.
         */
        const limitedDownstream = (): boolean => {
          const holder = holderOf(node);
          if (holder !== null) {
            return handedToLimitedConsumer(holder, node.range[1]);
          }

          if (node.parent?.type !== AST_NODE_TYPES.ReturnStatement)
            return false;
          // The enclosing function: a `return` cannot sit anywhere else.
          const factory = context.sourceCode.getScope(node).variableScope.block;
          const declarator =
            factory.type === AST_NODE_TYPES.FunctionDeclaration
              ? factory
              : (factory.parent as TSESTree.Node);
          const variable =
            declarator.type === AST_NODE_TYPES.FunctionDeclaration ||
            declarator.type === AST_NODE_TYPES.VariableDeclarator
              ? (context.sourceCode.getDeclaredVariables(
                  declarator,
                )[0] as TSESLint.Scope.Variable)
              : null;
          if (variable === null) return false;
          // Every use of the factory must be a plain call. `const alias = make`
          // or `register(make)` hands out a second way to build the stream that
          // no limited consumer is shown to read.
          const uses = variable.references.filter(
            (reference) => !reference.init,
          );
          const calls = uses
            .map((reference) => reference.identifier.parent)
            .filter(
              (parent): parent is TSESTree.CallExpression =>
                parent?.type === AST_NODE_TYPES.CallExpression &&
                parent.callee.type === AST_NODE_TYPES.Identifier &&
                parent.callee.name === variable.name,
            );
          return (
            calls.length > 0 &&
            calls.length === uses.length &&
            calls.every((call) => {
              const stored = holderOf(call);
              return (
                stored !== null &&
                handedToLimitedConsumer(stored, call.range[1])
              );
            })
          );
        };

        if (
          isDecompression() &&
          !hasDecompressionLimit() &&
          !countsOutputBytes() &&
          !limitedDownstream()
        ) {
          context.report({
            node,
            messageId: 'unlimitedFileOperations',
          });
        }

        // The XML entity-expansion ("billion laughs") path was removed here.
        //
        // It reported `parseString(...)` / `parseStringPromise(...)` on a
        // binding resolved to one of `xml2js`, `fast-xml-parser`, `xmldom`,
        // `libxmljs`. Those method names are the xml2js API and no other, so
        // xml2js was the only library it could ever fire on — 24 findings on
        // the 20-repo corpus, every one of them in n8n.
        //
        // xml2js parses through sax-js, which does not expand custom entities
        // at all. Measured directly against xml2js 0.6.2 / sax 1.6.1 on
        // 2026-08-18, all three payloads answering `Invalid character entity`
        // before any expansion:
        //
        //   <!DOCTYPE d [<!ENTITY a "HELLO">]><d>&a;</d>              ERR
        //   two-level nested entity                                    ERR
        //   <!ENTITY xxe SYSTEM "file:///etc/passwd">                  ERR
        //   nine-level billion laughs        ERR in 1 ms, 0 chars expanded
        //
        // So the finding named a vulnerability that cannot exist in the only
        // parser it matched. Removed rather than narrowed: there is no
        // remaining library in XML_MODULES that this path reaches, and a
        // narrower version of a premise measured false is still false.
        //
        // If an entity-expansion check returns, it belongs to a rule that
        // checks the parser's ACTUAL entity handling — libxmljs `noent: true`
        // is the real sink, and it is a different API on a different module.

        // A "cache with unlimited growth" path was removed here. It was
        //
        //   calleeText.includes('set') && sourceCode.getText(node).includes('Buffer.alloc')
        //
        // — `String.includes('set')` over the printed callee, which matches
        // `offset`, `reset`, `dataset`, `setTimeout` and `unset` as readily as
        // `cache.set`, and a second `includes` scanning the whole call through
        // its comments and string literals. It produced 0 findings on the
        // 20-repo corpus, so nothing is lost by deleting it and nothing was
        // ever gained: `AST, not printed source` is the standing rule, and this
        // was the last site in the file breaking it.

        // Allocation in a loop the invoker decides the length of. `Array(n)`
        // and `Buffer.alloc(n)` are the call spellings of it; the `new Array`
        // / `new Set` spellings are handled on the NewExpression path below.
        if (isAllocationInLoopBody(node)) {
          if (safetyChecker.isSafe(node, context)) {
            return;
          }
          context.report({
            node,
            messageId: 'resourceAllocationInLoop',
          });
        }
      },

      // Check new expressions for resource allocation
      NewExpression(node: TSESTree.NewExpression) {
        const callee = node.callee;

        // Check for new Buffer() / new ArrayBuffer() with user input
        if (
          callee.type === 'Identifier' &&
          (callee.name === 'Buffer' ||
            BYTE_BUFFER_CONSTRUCTORS.has(callee.name))
        ) {
          // `new ArrayBuffer(n)` reserves `n` bytes, exactly as `Buffer.alloc(n)`
          // does, and has no content overload to rule out — its second argument
          // is an options bag, not an encoding.
          const reservesBytes = BYTE_BUFFER_CONSTRUCTORS.has(callee.name);
          const args = node.arguments;
          if (args.length > 0) {
            const sizeArg = args[0];

            // Check if size comes from user input (but skip if validated).
            // Disabling `requireResourceValidation` opts out of this check
            // entirely, mirroring the CallExpression Buffer.alloc() branch.
            // `new Buffer(x, 'utf8')` is the string overload — Node reads the
            // second argument as an encoding, so `x` is content and the call
            // allocates exactly what the caller already has. `+` is in
            // `couldBeASize`'s operator list because it is arithmetic, and it
            // is also string concatenation; the encoding argument is what
            // tells the two apart.
            const hasEncodingArgument = args.length > 1;
            if (
              requireResourceValidation &&
              sizeArg.type !== 'SpreadElement' &&
              (reservesBytes ||
                (!hasEncodingArgument && couldBeASize(sizeArg))) &&
              isUserInput(sizeArg) &&
              !isBounded(node)
            ) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node: sizeArg,
                messageId: 'userControlledResourceSize',
              });
              return;
            }

            // Check if size exceeds limits
            const estimatedSize =
              sizeArg.type === 'SpreadElement'
                ? null
                : estimateResourceSize(sizeArg);
            if (estimatedSize && estimatedSize > maxResourceSize) {
              if (safetyChecker.isSafe(node, context)) {
                return;
              }

              context.report({
                node: sizeArg,
                messageId: 'unlimitedBufferAllocation',
              });
              return;
            }

            // NOTE: same unreachable `missingResourceLimits` pattern as the
            // CallExpression Buffer.alloc handler above — removed for the
            // identical reason (subset of the userControlledResourceSize
            // check, which already reports and returns first).
          }
        }

        // Check for new Array() with user input
        if (callee.type === 'Identifier' && callee.name === 'Array') {
          checkArrayLength(node);
        }

        // Same allocation-in-loop check as the CallExpression path — `new
        // Array(n)` and `new Set(x)` are the constructor spellings of it.
        if (isAllocationInLoopBody(node)) {
          if (safetyChecker.isSafe(node, context)) {
            return;
          }
          context.report({
            node,
            messageId: 'resourceAllocationInLoop',
          });
        }
      },
    };
  },
});
