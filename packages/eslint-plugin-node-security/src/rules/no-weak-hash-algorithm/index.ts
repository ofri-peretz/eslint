/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-weak-hash-algorithm
 * Detects use of weak hash algorithms (MD5, SHA1, MD4)
 * CWE-327: Use of a Broken or Risky Cryptographic Algorithm
 *
 * @see https://cwe.mitre.org/data/definitions/327.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  createRule,
  AST_NODE_TYPES,
  isTestFilePath,
  objectKeyName,
  propertyName,
} from '@interlace/eslint-devkit';
import { makeNameTest } from '../../utils/names';
import { resolveConstantString } from '../../utils/const-value';

type MessageIds =
  | 'weakHashAlgorithm'
  | 'weakPasswordHash'
  | 'useSha256'
  | 'useSha512'
  | 'useSha3';

export interface Options {
  /** Additional weak algorithms to detect. Default: [] */
  additionalWeakAlgorithms?: string[];
  /** Allow weak hashes in test files. Default: false */
  allowInTests?: boolean;
  /**
   * Names that mark a hash as an identifier rather than a security control.
   * Default: `['sha', 'etag', 'cachekey', 'cachebuster']`, matched
   * case-insensitively with `_` and `-` stripped.
   */
  nonCryptographicNames?: string[];

  /**
   * Names that mark a hash as a security control, matched as whole words of
   * the identifier. Default: see DEFAULT_SECURITY_USE_NAMES.
   */
  securityUseNames?: string[];

  /**
   * Report a weak hash whose purpose cannot be determined from the surrounding
   * names. Default: `false`.
   *
   * `true` restores the pre-inversion behaviour: every MD5/SHA-1 call is a
   * CRITICAL CWE-327. Measured on an 8-repo corpus that produced 6 findings,
   * all of them content digests.
   */
  reportUnclassifiedHashes?: boolean;
}

type RuleOptions = [Options?];

/**
 * Weak hash patterns and the algorithm a suggestion replaces them with
 */
interface WeakHashPattern {
  /** Regex pattern to match (case-insensitive) */
  pattern: RegExp;
  /** Algorithm name for display */
  name: string;
  /** Replacement algorithm */
  replacement: string;
}

const WEAK_HASH_PATTERNS: WeakHashPattern[] = [
  {
    // Node also ships this digest as 'md5WithRSAEncryption' (and 'RSA-MD5',
    // which the hyphen already made reachable). '5'->'W' is word-char to
    // word-char, so /\bmd5\b/ could not see the suffixed alias even though it
    // digests byte-identically to bare md5. Same defect class as RIPEMD below.
    pattern: /\bmd5(?:withrsaencryption)?\b/i,
    name: 'MD5',
    replacement: 'sha256',
  },
  {
    pattern: /\bmd4\b/i,
    name: 'MD4',
    replacement: 'sha256',
  },
  {
    // As MD5 above: 'sha1WithRSAEncryption' is a real `crypto.getHashes()`
    // name digesting byte-identically to bare sha1.
    // Node also accepts 'sha-1' / 'SHA-1' for the same digest.
    pattern: /\bsha-?1(?:withrsaencryption)?\b/i,
    name: 'SHA-1',
    replacement: 'sha256',
  },
  {
    // Node ships this digest under five names: 'ripemd', 'ripemd160',
    // 'rmd160', 'RSA-RIPEMD160' and 'ripemd160WithRSA'. /\bripemd\b/ has no
    // word boundary between 'd' and '1', so it caught only the bare alias.
    pattern: /\b(?:ripemd(?:160(?:withrsa)?)?|rmd160)\b/i,
    name: 'RIPEMD',
    replacement: 'sha256',
  },
];

/**
 * Names whose value is a content identifier, not a security control.
 *
 * `redis/ioredis` `lib/Script.ts:15` is the archetype:
 *
 * ```ts
 * this.sha = createHash("sha1").update(lua).digest("hex");
 * ```
 *
 * SHA-1 *is* used, so the detection is correct — but this is the EVALSHA
 * script identifier the Redis wire protocol mandates. The algorithm is not the
 * maintainer's choice, and no attack on SHA-1's collision resistance buys
 * anything: the value indexes a script the server already holds. A maintainer
 * reading `CWE-327 | CRITICAL` here correctly concludes the tool does not
 * understand their code.
 *
 * The same shape covers HTTP ETags, content-addressed caches, and cache
 * busting. Matched case-insensitively with `_` and `-` stripped, so `cache_key`
 * and `cacheKey` are the same name.
 */
const DEFAULT_NON_CRYPTOGRAPHIC_NAMES = [
  'sha',
  'etag',
  'cachekey',
  'cachebuster',
  // A certificate THUMBPRINT is a protocol identifier, and SHA-1 is what the
  // protocol says. Azure AD / MSAL client-certificate auth sends the SHA-1
  // thumbprint as the JWS `x5t` header (RFC 7515 §4.1.7); picking SHA-256
  // there does not harden anything, it just fails to authenticate.
  // ahaenggli/AzureAD-LDAP-wrapper `src/graph.auth.js:43` is the measured
  // case — `const thumbprint = createHash('sha1').update(certBuffer)…`, where
  // the input name `certBuffer` is what promoted it to a security use.
  //
  // `thumbprint` and `x5t` only. NOT `fingerprint`, which is the broader word
  // — a PGP key fingerprint, a TLS/JA3 fingerprint and a device fingerprint
  // are all spelled that way and none of them is protocol-pinned to SHA-1.
  // `certFingerprint` stays a finding, and has its own lock.
  'thumbprint',
  'x5t',
];

/**
 * Words that make a hash a SECURITY control rather than an identifier.
 *
 * The deny-list above could only ever chase names one at a time, and the corpus
 * showed why that loses: the six remaining findings were `fileHash(buff)`,
 * `hashString(str)`, `nonRandomUUID(subject)` and three `md5(content)` calls
 * inside `calculateChecksum` — content digests, every one. None is named
 * `etag` or `cacheKey`, and no list of "not a security use" names would have
 * caught them, because there is no bound on the ways to spell "checksum".
 *
 * So the question is asked the other way round. MD5 over a file to detect a
 * change is not CWE-327; MD5 over a password, a signature or a token is. The
 * rule now reports when it can SEE the security use, and
 * `reportUnclassifiedHashes` restores the sweep for projects that want every
 * weak-hash call listed.
 */
const DEFAULT_SECURITY_USE_NAMES = [
  'password',
  'passwd',
  'secret',
  'secrets',
  'token',
  'tokens',
  'signature',
  'signing',
  'signed',
  'sign',
  'hmac',
  'credential',
  'credentials',
  'certificate',
  'cert',
  'certs',
  'apikey',
  'privatekey',
  'secretkey',
  'signingkey',
  'encryptionkey',
  'session',
  'csrf',
  'salt',
  'jwt',
  'nonce',
  'integrity',
  'auth',
  'authorization',
  'authenticate',
  // Added 2026-08-23 after an adversarial wave hashed 17 common credential
  // spellings with MD5 and found 12 of them silent. Every one is CWE-327.
  //
  // Chosen against `makeNameTest`'s mechanics rather than by feel: an entry
  // under 6 characters matches WHOLE WORDS only, and entries of 6 or more also
  // match as a substring of the joined identifier — which is why the compound
  // spellings are listed whole, `pincode` rather than `pin`.
  'otp',
  'mfa',
  'totp',
  'passphrase',
  'pincode',
  'mnemonic',
  'seedphrase',
  'masterkey',
  'securityanswer',
  'recoverycode',
  'backupcode',
];

/**
 * Deliberately NOT here: `pwd`, `pass` and `pin`.
 *
 * `pwd` was added and then removed the same day. It is the commonest short
 * spelling of "password" and it looked like the most valuable entry — but in
 * Node it is also `pwd` the working directory, and a wider FP control caught
 * `pwdDirectory`, `pwdPath` and `currentPwd` all reporting CWE-327 over
 * ordinary filesystem code. `password` has no second meaning; `pwd` does, in
 * exactly the ecosystem this plugin targets.
 *
 * Both are under six characters, so they would match whole words — and both
 * are ordinary words in code that has nothing to do with credentials. A test
 * `pass`, a loop `pass`, a `pin` on a map or a pinned tab. The compound forms
 * that DO mean a credential are covered above by their full spelling, which is
 * the same trade the list already makes for `cert` versus `certificate`.
 */

/**
 * Strip separators so `cache_key`, `cache-key` and `cacheKey` unify. Case is
 * `makeNameTest`'s job: it lower-cases every entry it is given.
 */
function normalizeName(name: string): string {
  return name.replaceAll(/[_-]/g, '');
}

/**
 * Where does this hash end up?
 *
 * `createHash('sha1').update(lua).digest('hex')` buries the `createHash` call
 * at the bottom of a member/call chain, so the assignment target is several
 * parents up. Walk out through that chain — and only that chain — then read the
 * name being assigned to.
 *
 * Deliberately conservative: it stops at the first node that is not part of the
 * chain, so a hash passed to a function, returned, or compared is never exempt.
 * Only a hash that is *stored under a non-cryptographic name* qualifies.
 */
function chainTop(node: TSESTree.Node): TSESTree.Node {
  let current: TSESTree.Node = node;
  let parent = current.parent;

  // Climb the `.update(…).digest(…)` chain: each step must have `current` as
  // the *receiver*, never as an argument.
  while (parent) {
    if (
      parent.type === AST_NODE_TYPES.MemberExpression &&
      parent.object === current
    ) {
      current = parent;
      parent = current.parent;
      continue;
    }
    if (
      parent.type === AST_NODE_TYPES.CallExpression &&
      parent.callee === current
    ) {
      current = parent;
      parent = current.parent;
      continue;
    }
    break;
  }
  return current;
}

/** Equality operators: the digest is being matched, not ordered. */
const EQUALITY_OPERATORS: ReadonlySet<string> = new Set([
  '===',
  '==',
  '!==',
  '!=',
]);

/**
 * The name of what this digest is COMPARED against, if anything.
 *
 * `if (signature === createHash('md5').update(body).digest('hex'))` stores
 * nothing — the digest goes straight into `===` — so `assignedName` sees no
 * name and the call was silent. But the comparison is the security decision:
 * a forged body whose MD5 collides passes this check.
 */
function comparedName(node: TSESTree.Node): string | null {
  const current = chainTop(node);
  const parent = current.parent;
  if (
    parent?.type !== AST_NODE_TYPES.BinaryExpression ||
    !EQUALITY_OPERATORS.has(parent.operator)
  ) {
    return null;
  }
  return expressionName(parent.left === current ? parent.right : parent.left);
}

function assignedName(node: TSESTree.Node): string | null {
  const current = chainTop(node);
  const parent = current.parent;

  if (!parent) return null;

  if (
    parent.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.init === current
  ) {
    return parent.id.type === AST_NODE_TYPES.Identifier ? parent.id.name : null;
  }
  if (
    parent.type === AST_NODE_TYPES.AssignmentExpression &&
    parent.right === current
  ) {
    const target = parent.left;
    if (target.type === AST_NODE_TYPES.Identifier) return target.name;
    if (target.type === AST_NODE_TYPES.MemberExpression) {
      // `user['password']` names the same field, and the name is the evidence
      // this rule weighs. A runtime key names nothing to weigh.
      return propertyName(target);
    }
    return null;
  }
  // A class field stores the digest under a name exactly as an object
  // property does: `class Session { token = md5(seed) }`.
  if (
    (parent.type === AST_NODE_TYPES.Property ||
      parent.type === AST_NODE_TYPES.PropertyDefinition) &&
    parent.value === current
  ) {
    // `{ 'cache-key': … }` and `{ ['cache-key']: … }` name the same property
    // as `{ cache_key: … }` — reading only Identifier keys made the exemption
    // depend on quoting. A computed key that is a variable names nothing.
    const named = objectKeyName(parent);
    if (named !== null) return named;
    // `class S { #token = md5(seed) }` — a `#private` field still names the
    // slot, and `objectKeyName` only answers for public keys.
    const { key } = parent;
    return key.type === AST_NODE_TYPES.PrivateIdentifier ? key.name : null;
  }

  return null;
}

/** The readable name of an expression, for name-based judgements. */
function expressionName(node: TSESTree.Node): string | null {
  if (node.type === AST_NODE_TYPES.Identifier) return node.name;
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    return propertyName(node);
  }
  return null;
}

/**
 * Every name fed into this hash: the call's own arguments plus the arguments of
 * every `.update(…)` in the chain hanging off it.
 *
 * `createHash('md5').update(password).digest()` puts the interesting value two
 * calls away from the node being judged, so a check that only read the direct
 * arguments would see `'md5'` and nothing else.
 */
function hashInputNames(node: TSESTree.CallExpression): string[] {
  const names: string[] = [];
  for (const argument of node.arguments) {
    const name = expressionName(argument);
    if (name !== null) names.push(name);
  }

  let current: TSESTree.Node = node;
  let parent = current.parent;
  while (parent) {
    if (
      parent.type === AST_NODE_TYPES.MemberExpression &&
      parent.object === current
    ) {
      current = parent;
      parent = current.parent;
      continue;
    }
    if (
      parent.type === AST_NODE_TYPES.CallExpression &&
      parent.callee === current
    ) {
      for (const argument of parent.arguments) {
        const name = expressionName(argument);
        if (name !== null) names.push(name);
      }
      current = parent;
      parent = current.parent;
      continue;
    }
    break;
  }
  return names;
}

/**
 * Does this name a password itself? `passwordResetToken` names a token, and a
 * fast hash is the right one for a random token.
 */
function isPasswordName(name: string | null): boolean {
  return (
    name !== null && /passw(?:or)?d/i.test(name) && !/token|reset/i.test(name)
  );
}

/**
 * Is a password being hashed here? Reads the same places `hasSecurityUse` does.
 */
function hashesPassword(node: TSESTree.CallExpression): boolean {
  const stored = assignedName(node);
  return (
    [stored, comparedName(node), ...hashInputNames(node)].some(
      isPasswordName,
    ) ||
    (stored === null && isPasswordName(enclosingFunctionName(node)))
  );
}

/** The name of the nearest enclosing function, however it was declared. */
function enclosingFunctionName(node: TSESTree.Node): string | null {
  let current: TSESTree.Node | undefined = node.parent;
  while (current) {
    if (
      current.type === AST_NODE_TYPES.FunctionDeclaration ||
      current.type === AST_NODE_TYPES.FunctionExpression ||
      current.type === AST_NODE_TYPES.ArrowFunctionExpression
    ) {
      if (
        current.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
        current.id
      ) {
        return current.id.name;
      }
      // `const signRequest = () => …`, `{ signRequest() {} }`, `class … { sign() {} }`
      const owner = current.parent;
      if (owner?.type === AST_NODE_TYPES.VariableDeclarator) {
        return owner.id.type === AST_NODE_TYPES.Identifier
          ? owner.id.name
          : null;
      }
      if (
        (owner?.type === AST_NODE_TYPES.Property ||
          owner?.type === AST_NODE_TYPES.MethodDefinition) &&
        !owner.computed
      ) {
        return expressionName(owner.key);
      }
      return null;
    }
    current = current.parent;
  }
  return null;
}

/**
 * Check if a string contains a weak hash algorithm
 */
function findWeakHash(
  value: string,
  additionalPatterns: string[],
): WeakHashPattern | null {
  // Check standard patterns
  for (const pattern of WEAK_HASH_PATTERNS) {
    if (pattern.pattern.test(value)) {
      return pattern;
    }
  }

  // Check additional patterns
  for (const additionalPattern of additionalPatterns) {
    const regex = new RegExp(`\\b${additionalPattern}\\b`, 'i');
    if (regex.test(value)) {
      return {
        pattern: regex,
        name: additionalPattern.toUpperCase(),
        replacement: 'sha256',
      };
    }
  }

  return null;
}

export const noWeakHashAlgorithm = createRule<RuleOptions, MessageIds>({
  name: 'no-weak-hash-algorithm',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-node-security/docs/rules/no-weak-hash-algorithm.md',
      description: 'Disallow weak hash algorithms (MD5, SHA1, MD4)',
      cwe: 'CWE-327',
      cvss: 7.5,
    },
    hasSuggestions: true,
    messages: {
      weakHashAlgorithm: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Weak hash algorithm',
        cwe: 'CWE-327',
        description:
          'Use of weak hash algorithm: {{algorithm}}. {{algorithm}} is cryptographically broken and unsuitable for security purposes.',
        severity: 'CRITICAL',
        fix: 'Replace with {{replacement}}: crypto.createHash("{{replacement}}").update(data). If this hash is an identifier rather than a security control — an EVALSHA key, an ETag, a cache key — store it under one of the nonCryptographicNames instead.',
        documentationLink:
          'https://owasp.org/www-community/vulnerabilities/Weak_Cryptography',
      }),
      // No SHA-2 here and no suggestion: any fast hash is wrong for a password,
      // and swapping the algorithm would silence the rule on code still broken.
      weakPasswordHash: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Weak password hash',
        cwe: 'CWE-327',
        description:
          'Password hashed with {{algorithm}}. {{algorithm}} is fast, so stolen hashes can be guessed offline.',
        severity: 'HIGH',
        fix: 'Use a slow, salted hash: crypto.scrypt(password, salt, 64, callback) with a new crypto.randomBytes(16) salt for each password, or argon2. Compare with crypto.timingSafeEqual. SHA-256 is also too fast for passwords.',
        documentationLink:
          'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
      }),
      useSha256: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use SHA-256',
        description: 'Replace with SHA-256 for secure hashing',
        severity: 'LOW',
        fix: 'crypto.createHash("sha256").update(data)',
        documentationLink:
          'https://nodejs.org/api/crypto.html#cryptocreatehashmethod-options',
      }),
      useSha512: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use SHA-512',
        description: 'Replace with SHA-512 for stronger hashing',
        severity: 'LOW',
        fix: 'crypto.createHash("sha512").update(data)',
        documentationLink:
          'https://nodejs.org/api/crypto.html#cryptocreatehashmethod-options',
      }),
      useSha3: formatLLMMessage({
        icon: MessageIcons.INFO,
        issueName: 'Use SHA-3',
        description: 'Replace with SHA-3 for latest standard',
        severity: 'LOW',
        fix: 'crypto.createHash("sha3-256").update(data)',
        documentationLink:
          'https://nodejs.org/api/crypto.html#cryptocreatehashmethod-options',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          additionalWeakAlgorithms: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Additional weak algorithms to detect',
          },
          allowInTests: {
            type: 'boolean',
            default: false,
            description: 'Allow weak hashes in test files',
          },
          nonCryptographicNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_NON_CRYPTOGRAPHIC_NAMES,
            description:
              'Assignment target names that mark a hash as an identifier rather than a security control',
          },
          securityUseNames: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_SECURITY_USE_NAMES,
            description:
              'Names that mark a hash as a security control (whole-word matched)',
          },
          reportUnclassifiedHashes: {
            type: 'boolean',
            default: false,
            description:
              'Report weak hashes whose purpose cannot be determined. Restores the pre-inversion behaviour.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      additionalWeakAlgorithms: [],
      allowInTests: false,
      nonCryptographicNames: DEFAULT_NON_CRYPTOGRAPHIC_NAMES,
    },
  ],
  createOnce(
    context: TSESLint.RuleContext<MessageIds, RuleOptions>,
    currentOptions,
  ) {
    let additionalWeakAlgorithms: string[];
    let allowInTests: boolean;
    let nonCryptographicNames: string[];
    let securityUseNames: string[];
    let reportUnclassifiedHashes: boolean;
    let isSecurityUse: (name: string) => boolean;
    let isComparedSecurityValue: (name: string) => boolean;
    let isNonCryptographicName: (name: string) => boolean;
    let isTestFile: boolean;

    /** Is this hash stored under a name that marks it as an identifier? */
    function isNonCryptographicUse(node: TSESTree.Node): boolean {
      const stored = assignedName(node);
      if (stored !== null && isNonCryptographicName(stored)) return true;
      // `function calculateThumbprint(cert) { return createHash('sha1')… }`
      // stores nothing, so the name that says what this digest IS lives on the
      // function.
      const enclosing = enclosingFunctionName(node);
      return enclosing !== null && isNonCryptographicName(enclosing);
    }

    /**
     * Can this call be SEEN to feed a security decision?
     *
     * Three places carry the evidence, and any one of them is enough:
     *
     *   1. what the digest is stored as — `const signature = md5(body)`;
     *   2. what is being hashed — `createHash('md5').update(password)`, read
     *      off every `.update(…)` in the chain as well as the call's own
     *      arguments, so both the `md5(x)` and `createHash(…)` spellings work;
     *   3. what function it lives in — `function signRequest() { … }`.
     */
    function hasSecurityUse(node: TSESTree.CallExpression): boolean {
      const stored = assignedName(node);
      if (stored !== null && isSecurityUse(stored)) return true;

      const compared = comparedName(node);
      if (compared !== null && isComparedSecurityValue(compared)) return true;

      for (const argument of hashInputNames(node)) {
        if (isSecurityUse(argument)) return true;
      }

      // The enclosing function's name is the WEAKEST of the three, and it only
      // speaks for a digest whose destination is otherwise invisible. When the
      // digest IS stored somewhere, that name has already been read above and
      // said "not a security control" — the function name then describes the
      // function, not this value.
      //
      // shardeum/json-rpc-server `src/api.ts:1494` is the measured case:
      //
      //   eth_signTransaction: async function (args, callback) {
      //     const ticket = crypto.createHash('sha1')
      //       .update(api_name + Math.random() + Date.now()).digest('hex')
      //     logEventEmitter.emit('fn_start', ticket, api_name, …)
      //
      // `ticket` is a log-correlation id. The only thing that made it a
      // CRITICAL CWE-327 was the word `sign` inside the RPC method's name.
      if (stored !== null) return false;

      const enclosing = enclosingFunctionName(node);
      return enclosing !== null && isSecurityUse(enclosing);
    }

    /**
     * Check if a call expression uses a weak hash
     */
    /**
     * Is this `sha1(...)` call a local wrapper whose body is visible here?
     *
     * The bare-identifier branch exists for `crypto-hash`-style packages that
     * export a digest function under the algorithm's own name. It has no way
     * to tell those apart from a helper the file defines itself — and a
     * locally-defined helper is a name, not an algorithm:
     *
     *   function sha1(data, secret) {
     *     return crypto.createHmac("sha1", secret).update(data).digest("hex");
     *   }
     *
     * That is vercel/example-marketplace-integration's webhook verifier. It
     * computes an HMAC, and HMAC-SHA1 carries none of SHA-1's collision
     * weakness — the CRITICAL CWE-327 report was wrong on the substance, and
     * its suggestion rewrote the call to `sha256(...)`, renaming a function
     * that does not exist under that name and changing no algorithm at all.
     *
     * Skipping the call site loses nothing: whatever the body really uses is
     * reported where it is written, by the `createHash` branch above. An
     * identifier that resolves to nothing local — an import, a global, a
     * `crypto-hash` binding — still reports, so the branch keeps its job.
     */
    function isLocalHmacHelper(callee: TSESTree.Identifier): boolean {
      const scope = context.sourceCode.getScope(callee);
      for (
        let current: TSESLint.Scope.Scope | null = scope;
        current;
        current = current.upper
      ) {
        const variable = current.variables.find((v) => v.name === callee.name);
        if (!variable) continue;
        // An ImportBinding is evidence rather than a name: `import { sha1 }
        // from 'crypto-hash'` really is a bare digest export. Its def node is
        // the import specifier, which holds no call, so it fails this test
        // without a case of its own.
        return variable.defs.some((def) => computesHmac(def.node));
      }
      return false;
    }

    /**
     * Does this definition's body reach `createHmac`?
     *
     * A local binding on its own proves nothing, which the first version of
     * this fix got wrong. It skipped every locally-defined helper, so
     *
     *   function sha1(data) { return crypto.createHash("sha1").update(data).digest(); }
     *   const sessionToken = sha1(secret);
     *
     * lost its finding entirely: the call site was skipped, and the
     * `createHash` inside the helper sees only `data` and the enclosing name
     * `sha1`, so with the default `reportUnclassifiedHashes: false` it exits
     * without reporting either. A weak digest feeding a session token went
     * silent — the opposite of what the fix was for.
     *
     * The evidence that makes the Vercel case safe is not "defined here", it
     * is `createHmac`: HMAC-SHA1 carries none of SHA-1's collision weakness.
     * So look for that call and nothing else. A helper that selects a bare
     * digest keeps reporting at the call site, where the security-use name
     * lives.
     */
    function computesHmac(root: TSESTree.Node): boolean {
      // No visited-set: with `parent` skipped below, an ESTree node graph is a
      // tree, so nothing is reachable twice. A guard that can never fire reads
      // as one that does.
      const stack: TSESTree.Node[] = [root];
      while (stack.length > 0) {
        const node = stack.pop() as TSESTree.Node;
        if (
          node.type === AST_NODE_TYPES.CallExpression &&
          isCreateHmacCall(node)
        ) {
          return true;
        }
        for (const key of Object.keys(node)) {
          // `parent` walks back up and would make this unbounded.
          if (key === 'parent') continue;
          const value = (node as unknown as Record<string, unknown>)[key];
          for (const child of Array.isArray(value) ? value : [value]) {
            if (
              child !== null &&
              typeof child === 'object' &&
              typeof (child as TSESTree.Node).type === 'string'
            ) {
              stack.push(child as TSESTree.Node);
            }
          }
        }
      }
      return false;
    }

    /**
     * `crypto.createHmac(...)`, and the destructured `createHmac(...)`.
     *
     * A computed member is deliberately not matched: `crypto[name]` reads a
     * variable, so the property node says nothing about which function is
     * being called.
     */
    function isCreateHmacCall(node: TSESTree.CallExpression): boolean {
      const callee = node.callee;
      if (callee.type === AST_NODE_TYPES.Identifier) {
        return callee.name === 'createHmac';
      }
      return (
        callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(callee) === 'createHmac'
      );
    }

    function reportPassword(node: TSESTree.Node, weak: WeakHashPattern) {
      context.report({
        node,
        messageId: 'weakPasswordHash',
        data: { algorithm: weak.name },
      });
    }

    /** Is a `sha256` callable wherever this weak helper is? */
    function canCallSha256(callee: TSESTree.Node): boolean {
      const scope = context.sourceCode.getScope(callee);
      const declared = (name: string): boolean => {
        for (
          let current: TSESLint.Scope.Scope | null = scope;
          current;
          current = current.upper
        ) {
          const variable = current.set.get(name);
          if (variable) return variable.defs.length > 0;
        }
        return false;
      };
      return (
        declared('sha256') || !declared((callee as TSESTree.Identifier).name)
      );
    }

    function checkCallExpression(node: TSESTree.CallExpression) {
      if (isTestFile) return;
      if (isNonCryptographicUse(node)) return;
      // Report on a visible security use, not on the algorithm alone.
      if (!reportUnclassifiedHashes && !hasSecurityUse(node)) return;

      // Check for crypto.createHash() pattern
      if (
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        propertyName(node.callee) === 'createHash'
      ) {
        checkHashArgument(node);
      }

      // Check for standalone createHash() pattern
      if (
        node.callee.type === AST_NODE_TYPES.Identifier &&
        node.callee.name === 'createHash'
      ) {
        checkHashArgument(node);
      }

      // Check for crypto-hash package: sha1(), md5()
      //
      // Gated on the identifier actually resolving to one of those packages.
      // The name alone is not evidence: a local `function sha1(data, secret)`
      // that wraps `createHmac('sha1', secret)` is an HMAC, not a bare digest,
      // and HMAC-SHA1 carries none of SHA-1's collision weakness. Reported by
      // name, the suggestion also rewrote the call to `sha256(...)` — renaming
      // a local helper that does not exist under that name, changing no
      // algorithm and breaking the build.
      if (node.callee.type === AST_NODE_TYPES.Identifier) {
        const funcName = node.callee.name.toLowerCase();
        if (
          (funcName === 'sha1' || funcName === 'md5' || funcName === 'md4') &&
          !isLocalHmacHelper(node.callee)
        ) {
          // funcName is one of sha1/md5/md4, each of which always matches a
          // WEAK_HASH_PATTERNS entry, so findWeakHash cannot return null here.
          const weakPattern = findWeakHash(
            funcName,
            additionalWeakAlgorithms,
          ) as WeakHashPattern;
          if (hashesPassword(node)) {
            reportPassword(node, weakPattern);
            return;
          }
          context.report({
            node,
            messageId: 'weakHashAlgorithm',
            data: {
              algorithm: weakPattern.name,
              replacement: weakPattern.replacement,
            },
            // `sha256(...)` only when there is a `sha256` to call. A file
            // that defines or imports `sha1` itself and has no `sha256`
            // beside it would be rewritten to call a function that does not
            // exist. An ambient `sha1`, declared nowhere here, keeps the
            // suggestion: its sibling is as available as it is.
            suggest: canCallSha256(node.callee)
              ? [
                  {
                    messageId: 'useSha256',
                    fix: (fixer: TSESLint.RuleFixer) =>
                      fixer.replaceText(node.callee, 'sha256'),
                  },
                ]
              : [],
          });
        }
      }
    }

    /**
     * Check the algorithm argument passed to createHash
     */
    function checkHashArgument(node: TSESTree.CallExpression) {
      for (const arg of node.arguments) {
        // `const ALGO = 'md5'; createHash(ALGO)` runs MD5 exactly as the inline
        // spelling does. Reading only `arg.type === 'Literal'` made hoisting the
        // algorithm to a module constant a silencer — see `utils/const-value`.
        const resolved = resolveConstantString(context.sourceCode, arg);
        if (resolved === null) continue;
        const weakPattern = findWeakHash(
          resolved.value,
          additionalWeakAlgorithms,
        );
        if (!weakPattern) continue;

        // Report at the call site the reader is looking at; fix at the
        // declaration that decides the value.
        const target = resolved.source;
        if (hashesPassword(node)) {
          reportPassword(arg, weakPattern);
          continue;
        }
        context.report({
          node: arg,
          messageId: 'weakHashAlgorithm',
          data: {
            algorithm: weakPattern.name,
            replacement: weakPattern.replacement,
          },
          suggest: [
            {
              messageId: 'useSha256',
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.replaceText(target, `"sha256"`),
            },
            {
              messageId: 'useSha512',
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.replaceText(target, `"sha512"`),
            },
            {
              messageId: 'useSha3',
              fix: (fixer: TSESLint.RuleFixer) =>
                fixer.replaceText(target, `"sha3-256"`),
            },
          ],
        });
      }
    }

    return {
      before() {
        const [options = {}] = currentOptions();
        ({
          additionalWeakAlgorithms = [],
          allowInTests = false,
          nonCryptographicNames = DEFAULT_NON_CRYPTOGRAPHIC_NAMES,
          securityUseNames = DEFAULT_SECURITY_USE_NAMES,
          reportUnclassifiedHashes = false,
        } = options as Options);
        isSecurityUse = makeNameTest(securityUseNames);
        // What a digest is CHECKED against: the security names plus the two that
        // only mean "authentication tag" in a comparison. `mac` and `digest` are
        // not security names on their own — `const digest = md5(file)` is a
        // content digest — but `digest === md5(body)` is verifying one.
        isComparedSecurityValue = makeNameTest([
          ...securityUseNames,
          'mac',
          'digest',
        ]);
        // Whole-word, exactly as the security list is matched. A superset of the
        // old exact-membership test — `cacheKey` still normalizes to `cachekey` —
        // that additionally reads the compound spellings the corpus produced:
        // `certThumbprint`, `calculateThumbprint`.
        isNonCryptographicName = makeNameTest(
          nonCryptographicNames.map(normalizeName),
        );

        const filename = context.filename;
        isTestFile = allowInTests && isTestFilePath(filename);
      },
      CallExpression: checkCallExpression,
    };
  },
});

export type { Options as NoWeakHashAlgorithmOptions };
