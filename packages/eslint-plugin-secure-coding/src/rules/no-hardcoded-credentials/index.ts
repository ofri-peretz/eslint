/**
 * Copyright (c) 2025 Ofri Peretz
 * Licensed under the MIT License. Use of this source code is governed by the
 * MIT license that can be found in the LICENSE file.
 */

/**
 * ESLint Rule: no-hardcoded-credentials
 * Detects hardcoded passwords, API keys, tokens, and other sensitive credentials
 * CWE-798: Use of Hard-coded Credentials
 *
 * @see https://cwe.mitre.org/data/definitions/798.html
 */
import type { TSESLint, TSESTree } from '@interlace/eslint-devkit';
import {
  formatLLMMessage,
  MessageIcons,
  compileUserPatterns,
  type PatternTest,
  staticString,
  propertyName,
  objectKeyName,
  AST_NODE_TYPES,
  resolveModuleBinding,
} from '@interlace/eslint-devkit';
import {
  createModuleEvidence,
  createRule,
  isTestFilePath,
} from '@interlace/eslint-devkit';

type MessageIds = 'useEnvironmentVariable' | 'useSecretManager';

/**
 * `strategy` used to be declared here and in `meta.schema`, with an enum of
 * `env`/`config`/`vault`/`auto`. `create()` never read it. It selected between
 * the `strategyEnv`/`strategyConfig`/`strategyVault`/`strategyAuto`
 * suggestions, which were themselves never reported and have been removed.
 */
export interface Options {
  /**
   * The variable and property names this project uses for a credential.
   *
   * REPLACES `CREDENTIAL_VARIABLE_NAMES`. `ignorePatterns` already existed and
   * is subtractive — it can silence a name we guessed wrong, and can never add
   * one we never thought of. A project whose secret is called `sigilo`, or
   * `clientSecretV2`, or anything in a language this list is not written in,
   * got nothing from the rule and had no way to ask for it.
   *
   * Compared case-insensitively, and a trailing `s` is tried too, so listing
   * `token` also covers `tokens`.
   *
   * This is the sanctioned exception to the AST-structure rule: the name is
   * NOT a standard anybody publishes — it is this project's convention — so it
   * has to be this project's to state.
   */
  credentialWords?: readonly string[];
  /** Patterns to ignore (regex strings). Default: [] */
  ignorePatterns?: string[];

  /**
   * Allow credentials in test files. Default: true
   *
   * Defaulted to `false` until a corpus scan showed 17 of 18 findings on a real
   * repository were fixtures in `integration/auth.test.js`. The exemption
   * existed and worked; nothing ever turned it on, because `configs.recommended`
   * registers this rule as bare `'error'` with no options. The default
   * configuration therefore reported ~94% noise on any repository with tests.
   *
   * A credential in a test fixture is not an exploitable finding for this rule.
   * Committed real secrets are a secret-scanning concern (gitleaks, trufflehog),
   * which scans history and rotates keys — things a linter cannot do. Set
   * `allowInTests: false` to restore the old behaviour.
   */
  allowInTests?: boolean;

  /** Minimum length for credential detection. Default: 8 */
  minLength?: number;

  /** Detect API keys. Default: true */
  detectApiKeys?: boolean;

  /** Detect passwords. Default: true */
  detectPasswords?: boolean;

  /** Detect tokens. Default: true */
  detectTokens?: boolean;

  /** Detect database connection strings. Default: true */
  detectDatabaseStrings?: boolean;

  /** Custom credential patterns. Default: [] */
  customPatterns?: Array<{
    /** The type of credential (e.g., 'API key', 'token', 'password') */
    type: string;
    /** Regex pattern to match */
    pattern: string;
  }>;

  /** Skip self-evident placeholder values (`<your-secret-here>`, `changeme`, `xxxxxxxx`). Default: true */
  allowPlaceholders?: boolean;

  /**
   * Words that mark a value as a self-evident stand-in rather than a secret,
   * matched as a WHOLE token inside the value. REPLACES the built-in list.
   * Default: DEFAULT_PLACEHOLDER_WORDS
   */
  placeholderWords?: string[];

  /** Extra placeholder words, ON TOP of `placeholderWords`. Default: [] */
  additionalPlaceholderWords?: string[];

  /**
   * Secrets copied from a README or tutorial that are reported in a session
   * middleware's signing slot even when `allowPlaceholders` is on. REPLACES the
   * built-in list. Default: DEFAULT_KNOWN_SESSION_SECRETS
   */
  knownSessionSecrets?: string[];
}

type RuleOptions = [Options?];

/**
 * Common credential patterns
 */
const CREDENTIAL_PATTERNS = {
  // An `apiKey` pattern used to lead this table. Nothing read it — every API-key
  // shape is decided further down, in `looksLikeCredential` — so it was deleted.

  // JWT Tokens (three base64 parts separated by dots)
  jwtToken: /^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,

  // OAuth tokens
  oauthToken: /^(?:ghp_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9]{36,}$/,

  // AWS Access Keys
  awsAccessKey: /^AKIA[0-9A-Z]{16}$/,

  // Database connection strings with credentials
  databaseString: /^(?:mysql|postgres|mongodb|redis):\/\/[^:]+:[^@]+@/,

  // Generic password patterns (common weak passwords) - no length requirement
  commonPassword:
    /^(?:password|admin|123456|qwerty|letmein|welcome|monkey|1234567890|12345678|password123|root|test|guest)$/i,

  // Secret keys (base64-like or hex strings). Hex is a subset of the base64
  // alphabet, so a separate `[A-Fa-f0-9]{32,}` alternative could never match
  // anything the first one did not.
  secretKey: /^[A-Za-z0-9+/]{32,}={0,2}$/,
};

/**
 * Identifier names that imply the surrounding string is a credential.
 * Used to require a *credential-typed* context for ambiguous regex matches
 * (generic 32+-char alphanumeric, common passwords) — without this gate the
 * rule fires on TS union-type literals, error class names, and test prompts
 * (verified on vercel/ai: 807 ours-only findings, top samples are
 * `'experimental_onToolExecutionStart'`, `'AI_ToolCallNotFoundForApprovalError'`,
 * `'test'`).
 */
const CREDENTIAL_VARIABLE_NAMES = new Set<string>([
  'apikey',
  'api_key',
  'apiKey',
  'secret',
  'secretkey',
  'secret_key',
  'secretKey',
  'clientsecret',
  'client_secret',
  'clientSecret',
  'token',
  'authtoken',
  'auth_token',
  'authToken',
  'accesstoken',
  'access_token',
  'accessToken',
  'refreshtoken',
  'refresh_token',
  'refreshToken',
  'idtoken',
  'id_token',
  'idToken',
  'password',
  'passwd',
  'pass',
  'pwd',
  'privatekey',
  'private_key',
  'privateKey',
  'credentials',
  'creds',
  'authorization',
  'auth',
  'connectionstring',
  'connection_string',
  'connectionString',
  'connectionuri',
  'connectionURI',
  'dburl',
  'db_url',
  'dbUrl',
  'databaseurl',
  'database_url',
  'databaseUrl',
]);

/**
 * ---------------------------------------------------------------------------
 * VALUE-SHAPE HEURISTICS
 * ---------------------------------------------------------------------------
 * The rule decides on the *value*, never on the key name alone. A
 * credential-shaped name (`password`, `apiKey`, `secret`) is treated as a
 * necessary-but-not-sufficient signal: it can promote an ambiguous value, but
 * it can never make a message constant into a finding.
 *
 * This exists because name-only matching produced a 50% false-positive rate on
 * a 1,470-file corpus (webpack, lodash, eslint-plugin-import, two NestJS
 * boilerplates): 5 of 10 findings were i18n error constants such as
 * `errors: { password: 'incorrectPassword' }`, while the genuine 50-character
 * committed API secret in the same corpus was found by *shape*, not name.
 */

/** Shannon entropy in bits per character. */
function shannonEntropy(value: string): number {
  const freq = new Map<string, number>();
  for (const ch of value) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

interface CharClasses {
  lower: boolean;
  upper: boolean;
  digit: boolean;
  symbol: boolean;
}

/**
 * Classify the characters present in a string. Word separators (`_ - . ` and
 * space) are deliberately NOT counted as symbols — `snake_case_names` and
 * `kebab-case-names` are identifiers, not passwords.
 *
 * Callers reject whitespace-bearing strings before reaching here, so no
 * whitespace class is tracked.
 */
function charClasses(value: string): CharClasses {
  // Four independent presence tests. A per-character `>= 'a' && <= 'z'` ladder
  // stood here; it said the same thing in five boundary comparisons.
  return {
    lower: /[a-z]/.test(value),
    upper: /[A-Z]/.test(value),
    digit: /[0-9]/.test(value),
    symbol: /[^A-Za-z0-9_\-. ]/.test(value),
  };
}

function classCount(classes: CharClasses): number {
  return (
    Number(classes.lower) +
    Number(classes.upper) +
    Number(classes.digit) +
    Number(classes.symbol)
  );
}

/**
 * A token is "pronounceable" if it has a vowel and no long consonant run.
 *
 * "Long" is five. Four consonants in a row is ordinary English: `unsubscribe`
 * (`bscr`), `subscribe`, `construct`, `abstract`, `transcript`, `instruct`.
 * With the limit at four, the template key `token: 'unsubscribeUrl'` read as a
 * 14-character high-entropy blob and was reported as a hard-coded credential
 * (stamhoofd/stamhoofd EmailBuilder.ts:503, :786, :847). Five in a row is what
 * a random string produces and a word almost never does (`strengths`).
 */
function isPronounceable(token: string): boolean {
  const lower = token.toLowerCase();
  if (!/[aeiouy]/.test(lower)) return false;
  if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(lower)) return false;
  return true;
}

/**
 * Type names a schema or DTO writes as the VALUE of a field to describe it:
 * `enableAuth: 'boolean?'` declares an optional boolean flag, and the slot name
 * is what opened the credential gate.
 *
 * @protocol-constant These are the names of the ECMAScript and TypeScript
 * built-in types themselves, a closed language surface rather than a vocabulary.
 */
const TYPE_TAG_NAMES: ReadonlySet<string> = new Set([
  'string',
  'number',
  'boolean',
  'bigint',
  'object',
  'array',
  'date',
]);

/** A type tag, optionally marked optional: `boolean`, `boolean?`. */
function isTypeTag(value: string): boolean {
  const bare = value.endsWith('?') ? value.slice(0, -1) : value;
  return TYPE_TAG_NAMES.has(bare);
}

/**
 * A namespaced translation key, `apostrophe:enterPassword`: a lowercase
 * namespace, one colon, and a camelCase key. The camelCase boundary is the
 * evidence; `admin:hunter2` and `user:secret` are credential pairs and have none.
 */
function isNamespacedKey(value: string): boolean {
  const match = /^([a-z][a-z0-9-]*):([a-z][a-z0-9]*[A-Z][A-Za-z0-9]*)$/.exec(
    value,
  );
  return match !== null && isNaturalWordString(match[2] as string);
}

/**
 * A slash-namespaced error code, `infra_token/invalid_token`: two or more
 * lowercase snake or kebab parts, no digits, each one words. Hoppscotch's
 * backend declares every error this way, and a part ending in `token` opens
 * the credential-context gate. A generated secret carries digits or mixed
 * case; a code is written to be read and to be matched by a client.
 */
function isSlashNamespacedCode(value: string): boolean {
  // A value with no slash is one part: it is decided by isNaturalWordString
  // before this runs, so no length check is needed here.
  return value
    .split('/')
    .every(
      (part) =>
        /^[a-z]+(?:[_-][a-z]+)*$/.test(part) && isNaturalWordString(part),
    );
}

/**
 * A single word of another language: letters only, at most a leading capital,
 * at least one letter outside ASCII (`Contraseña`, `Lösenord`). A translated
 * label for the slot, never a generated secret, which mixes classes and digits.
 */
function isForeignWord(value: string): boolean {
  return /^\p{Lu}?\p{Ll}+$/u.test(value) && /\P{ASCII}/u.test(value);
}

/**
 * Bullet glyphs a UI uses to MASK a stored secret (`••••••••7f2a`). A run of
 * them is the display of a credential, never the credential.
 *
 * @protocol-constant U+2022 and U+25CF are two Unicode code points, characters
 * rather than words, so there is no vocabulary here for a project to tune.
 */
const MASK_GLYPHS: readonly string[] = ['•', '●'];

function isMaskedDisplay(value: string): boolean {
  return MASK_GLYPHS.some((glyph) => value.includes(glyph.repeat(4)));
}

/**
 * A module whose own basename is `tests` (`plugins/x/tests.js`): the suite
 * entry point several frameworks use instead of a `*.test.js` suffix.
 */
function isTestsModule(filename: string): boolean {
  return /(^|[\\/])tests\.(?:[cm]?[jt]s)$/.test(filename);
}

/**
 * True when the string is made purely of dictionary-ish words joined by word
 * separators or camelCase — i.e. an identifier, an i18n key, or an error
 * message constant. No digits, no symbols, every ≥3-character token
 * pronounceable.
 *
 * `incorrectPassword` → true   (the corpus false positive)
 * `SessionCacheProvider` → true
 * `experimental_onToolExecutionStart` → true
 * `authorizedRepresentative1FirstName` → true  (numbered form field)
 * `aaAA@123` → false  (symbols)
 * `qbp7LmCxYUTHFwKvHnxGW1aTyjSNU6ytN21etK89MaP2Dj2KZP` → false
 *
 * Digits used to disqualify a string outright, which cost 18 of this rule's
 * 21 corpus findings: twilio's compliance API declares form fields like
 * `authorizedRepresentative1FirstName`, and the ordinal that distinguishes
 * representative 1 from representative 2 pushed a 34-character English
 * identifier into the high-entropy tier — reported at CVSS 9.8 as a
 * hardcoded credential. Identifiers are numbered (`address2`, `sha256Hash`,
 * `oauth2Token`); secrets are not numbered, they are dense. So digits are
 * allowed but kept sparse, and every alphabetic token must still read as a
 * word — which is what rejects the random blob above (`qbp` has no vowel).
 */
/**
 * A migration class name: words, then the epoch timestamp the generator
 * appended (`AddMfaColumnsToUsers1784073600000`). TypeORM and MikroORM write
 * 13 digits (milliseconds); some generators write 10 (seconds).
 *
 * ToolJet lists about sixty of these as plain strings to order its upgrades,
 * and each one passed every shape test for a random key: mixed case, digits,
 * no ascending run, past the 32-character bar for context-free reporting. All
 * were reported at CWE-798 / CVSS 9.8.
 *
 * The timestamp must fall between 2000 and 2100, and everything before it
 * must read as words. A key with digits at the end has digits elsewhere too,
 * or a prefix that does not read as words.
 */
const EPOCH_2000_S = 946_684_800;
const EPOCH_2100_S = 4_102_444_800;

function isTimestampedName(value: string): boolean {
  const match = /^([A-Za-z]+)(\d{13}|\d{10})$/.exec(value);
  if (!match) return false;
  const [, name, stamp] = match;
  const seconds = stamp.length === 13 ? Number(stamp) / 1000 : Number(stamp);
  // The floor matters only for a stamp with leading zeros (`0938475610`):
  // the smallest 10-digit number without one is already September 2001.
  if (seconds < EPOCH_2000_S || seconds > EPOCH_2100_S) return false;
  return isNaturalWordString(name);
}

export function isNaturalWordString(raw: string): boolean {
  // One trailing colon is how a key prefix is written (`huly-table-metadata:`,
  // a clipboard marker an adopter had to disable). It is a namespace, not a
  // `user:secret` pair: nothing follows the colon, and what precedes it still
  // has to read as words. A colon anywhere else keeps the value out.
  const value = raw.length > 1 && raw.endsWith(':') ? raw.slice(0, -1) : raw;
  if (!/^[A-Za-z][A-Za-z0-9_\-. ]*$/.test(value)) return false;
  const digits = value.replace(/[^0-9]/g, '').length;
  // Sparse: an ordinal or a well-known numeric suffix, not encoded entropy.
  if (digits / value.length > 0.2 || /[0-9]{4,}/.test(value)) return false;
  // Empty pieces from the split are under three letters, so the length filter
  // drops them with every other short piece.
  const meaningful = value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z]+/)
    .filter((t) => t.length >= 3);
  if (meaningful.length === 0) return false;
  if (meaningful.every(isPronounceable)) return true;

  // A short vowel-less token is an abbreviation, not entropy — `mtls`, `jwt`,
  // `xhr`, `sql`, `ssh`. auth0/express-openid-connect declares
  // `MTLS_INCOMPATIBLE_CLIENT_AUTH: 'mtls_incompatible_client_auth'`, an error
  // code whose every token but `mtls` is a dictionary word. That one token
  // failed the vowel test and the value was reported as a CRITICAL CVSS 9.8
  // hard-coded credential tagged SOC2 / PCI-DSS / HIPAA / GDPR.
  //
  // The allowance lives HERE and not in `isPronounceable`, because a token
  // cannot see enough to be safe. Waiving the vowel per-token accepted `zdp`
  // inside `vnd_live_7dQ82JmXzKvNbRt4Wy6Lp3Fa` and skipped a real Stripe key —
  // caught by the true-positive probe before it shipped.
  //
  // The whole string decides: a value carrying ANY digit is a key shape, not an
  // identifier, and keeps its vowel requirement. `mtls_…` has none;
  // `sk_live_4eC39…` does.
  if (/[0-9]/.test(value)) return false;

  // The allowance is for the ODD abbreviation inside a phrase, and a digit-free
  // key shape can still abuse it. `vnd_live_aBcdEfGhIjKlMnOpQrStUvWxYz` splits
  // into `vnd`, `live`, `Bcd` — two of the three are waived by length alone, so
  // `every` passed and a key was suppressed with no digit to catch it.
  //
  // What separates a phrase from a key is that the waived tokens are a MINORITY
  // carried by real words: `mtls` is one of four, the rest dictionary, where
  // `vnd` and `Bcd` are two of three.
  const waived = meaningful.filter((token) => !isPronounceable(token));
  if (waived.some((token) => token.length > 4)) return false;
  return waived.length * 2 <= meaningful.length;
}

/**
 * True when the string contains a monotonically ascending run of `min`
 * characters (`abcdef`, `012345`). Charset constants — the alphabets that
 * random-string generators and hash encoders declare inline — have maximal
 * entropy while being the opposite of a secret. webpack's
 * `lib/util/hash/hash-digest.js` and ack-nestjs-boilerplate's
 * `helper.service.ts` each declare several.
 */
function hasSequentialRun(value: string, min = 5): boolean {
  let run = 1;
  for (let i = 1; i < value.length; i++) {
    run = value.charCodeAt(i) === value.charCodeAt(i - 1) + 1 ? run + 1 : 1;
    if (run >= min) return true;
  }
  return false;
}

/**
 * High-confidence random blob: a contiguous alphanumeric token, mixed case,
 * containing digits, high per-character entropy, and not a charset constant.
 * That is the shape of a real committed API secret.
 *
 * The charset is deliberately strict (`[A-Za-z0-9]` only). Every non-secret
 * that reached this tier on the corpus failed exactly here: generated-code
 * strings (`installedChunkData[1](error);`), comma-separated keyword lists,
 * and Postgres constraint names (`PK_b36bcfe02fc8de3c57a8b2391c2`) all carry
 * punctuation that no API key does. JWTs and dotted identifiers are excluded
 * for the same reason and handled by their own, more specific tier.
 */
export function looksRandom(value: string): boolean {
  if (value.length < 20) return false;
  if (!/^[A-Za-z0-9]+$/.test(value)) return false;
  const classes = charClasses(value);
  if (!classes.lower || !classes.upper || !classes.digit) return false;
  if (hasSequentialRun(value)) return false;
  // A string made of English words is not random, whatever its entropy.
  // camelCase identifiers clear every test above — mixed case by construction,
  // alphanumeric, no ascending run — and a long one clears the entropy bar too.
  // `authorizedRepresentative1FirstName` (34 chars, twilio's compliance API)
  // scored as a random blob and was reported at CVSS 9.8: 18 of this rule's 21
  // corpus findings, all one field name.
  if (isNaturalWordString(value)) return false;
  if (isTimestampedName(value)) return false;
  return shannonEntropy(value) >= 3.5;
}

/**
 * Length at which a random-looking blob is reported with NO naming context.
 * Below it the shape is still required, but so is a credential-named slot:
 * `CreateUser1715028537217` (a TypeORM migration class name, 23 chars) passes
 * every shape test there is, and only the absence of a credential-named slot
 * separates it from a 25-character API key.
 */
const CONTEXT_FREE_RANDOM_LENGTH = 32;

/**
 * Shape gate for the "assigned to a credential-named binding" path. The name
 * says *what the slot is for*; this says *whether the value is plausibly a
 * secret rather than a message, label, or identifier*.
 */
/**
 * A URL, or an absolute path — the address of a thing rather than the secret
 * that opens it.
 *
 * Deliberately narrow. A single leading slash is a path; `scheme://` is a URL.
 * A value with an embedded `user:pass@` is neither, so connection strings never
 * take this exit even if they reach it.
 *
 * Whitespace is not re-tested here. The only caller is {@link isSecretShaped},
 * which rejects anything containing whitespace two lines earlier — a guard
 * repeated here would be unreachable, and an unreachable guard reads as a
 * check that runs.
 */
/**
 * CSS syntax — a style token, not a secret.
 *
 * Reported at CWE-798 / CVSS 9.8 on `pass: "text-[var(--success)]"`, a
 * Tailwind class map in ofri-peretz/blog's engage app (#943). `pass` is a
 * credential-shaped key and the value cleared the shape guards, so the name
 * promoted it — the same "gap in the value guards, not the name gate" as
 * `mtls_incompatible_client_auth` and `<rootDir>/…`.
 *
 * A secret is written to be unreadable. Every marker below is the opposite:
 * it exists so a human or a stylesheet can read it.
 *
 *   var(--success)          a CSS custom-property reference
 *   --container-prose       a custom-property name
 *   text-[var(--warning)]   a Tailwind arbitrary value
 *   bg-[#0a0a0a]            …including a colour literal inside one
 *
 * Only ONE call site: Command not found: looksRandom
Did you mean one of these? is unreachable for these values because
 * the gate below returns first, and the package is gated at 100% coverage —
 * which is how the speculative second call was caught.
 *
 * Deliberately NOT matching a bare `#0a0a0a`: a six-hex-digit string with no
 * CSS context around it is exactly the shape of a short key, and this rule's
 * job is to keep finding those.
 */
export function isStyleToken(value: string): boolean {
  // `var(--x)` / `env(--x)` — a property reference anywhere in the string.
  if (/\b(?:var|env)\(\s*--[\w-]+/.test(value)) return true;
  // A custom-property NAME, alone or leading a declaration.
  if (/^--[a-z][\w-]*$/i.test(value)) return true;
  // A Tailwind arbitrary value: `utility-[…]`, where the utility is a
  // hyphenated word run. The bracket is what makes it unambiguous — a
  // credential does not carry one.
  if (/^[a-z][\w-]*-\[[^\]]+\]$/i.test(value)) return true;
  return false;
}

/**
 * Is this the name of a dependency-injection token, `SCREAMING_SNAKE(qualifier)`?
 *
 * `nestjs/bull` `get-shared-config-token.util.ts`:
 *
 *   export const BULL_CONFIG_DEFAULT_TOKEN = 'BULLMQ_CONFIG(default)';
 *
 * The slot ends in `TOKEN` and the value mixes upper case with punctuation, so
 * the shape gate passed it. It is the string a container uses to look a
 * provider up, written to be read in a stack trace. The shape that gives it
 * away is a call: an upper-case word run with an underscore in it, then a
 * parenthesised qualifier that is itself a plain word. A credential is not
 * written as a function call, and the qualifier test (a natural word, so
 * `default`, `primary`, `reports`) keeps `STRIPE_KEY(Xk9mP2vQ8zL4nR7w)` out.
 *
 * Only the shape is read, not the slot name — a DI token is written the same
 * way wherever it is stored. The one exception is a slot whose OWN inferred
 * category is `password`: nothing stores a real DI token there, so the shape
 * match is far more likely to be a badly generated password that happens to
 * look like a call (#1686). `isSecretShaped`'s caller passes that category
 * through for exactly this check.
 */
export function isInjectionTokenName(value: string): boolean {
  const match = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\(([A-Za-z][A-Za-z.-]*)\)$/.exec(
    value,
  );
  return match !== null && isNaturalWordString(match[1] as string);
}

function isUrlOrPath(value: string): boolean {
  if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value)) {
    return !/^[^/]*\/\/[^/@]*:[^/@]*@/.test(value);
  }
  /*
   * A substituted root token is still a path root. Jest writes module paths
   * against `<rootDir>/…`; webpack and Rollup write `[name]/…`. Either way the
   * leading token is not a path segment this function can parse —
   *
   *   const OktaAuth = '<rootDir>/build/cjs/exports/default.js'
   *
   * — and the binding is named `OktaAuth`, which opens the credential-context
   * gate. Without this the value fails the leading-slash test below, clears the
   * two-character-class test on its slashes, dots and mixed case, and a jest
   * `moduleNameMapper` entry is reported as a CRITICAL hard-coded credential.
   * That was one of the two findings in okta/okta-auth-js.
   *
   * Only the ROOT token is stripped, and only when the remainder is rooted: the
   * segment test below still has to pass, so this widens what counts as a path
   * root without widening what counts as a path.
   */
  const rooted = value.replace(
    /^(?:<[A-Za-z_$][\w$]*>|\[[A-Za-z_$][\w$]*\])(?=\/)/,
    '',
  );
  if (rooted !== value) return isUrlOrPath(rooted);
  if (!value.startsWith('/') || value.startsWith('//')) return false;

  // A leading slash alone is not enough. `/` is in the base64 alphabet, so a
  // real secret can start with one, and the first version of this guard would
  // have suppressed `const clientSecret = '/K2n8Qv4xRtL9pWmZ3yBc7Hd5Fj1Ns6Ae0Ug'`
  // outright — its test only passed because the value also matches the
  // structural base64 pattern, which returns before shape is ever consulted.
  //
  // A route is made of route-shaped segments. One opaque high-entropy segment
  // is a credential that happens to start with a slash.
  const path = value.split(/[?#]/)[0] as string;
  const segments = path.slice(1).split('/');
  // A substituted token is a route segment wherever it stands, not only at the
  // root: `/auth/[provider]/token` (a Next.js dynamic segment) is the address
  // of a token as much as `/oauth2/token` is, and it was reported as one.
  // An OpenAPI path template writes the same slot as `{id}`: Teable's
  // openapi package declares `GET_ACCESS_TOKEN = '/access-token/{id}'`.
  if (
    !segments.every((segment) =>
      /^(?:[A-Za-z0-9._~%:@-]*|<[A-Za-z_$][\w$]*>|\[[A-Za-z_$][\w$]*\]|\{[A-Za-z_$][\w$]*\})$/.test(
        segment,
      ),
    )
  ) {
    return false;
  }
  // A lone segment is the ambiguous case: `/token` is a route, `/aB3xK9mQ2vL8`
  // is a secret. Route segments are written to be read — they do not mix case
  // AND digits the way a generated key does. Anything with a second slash is
  // unambiguous and keeps the permissive rule.
  const looksGenerated = (segment: string): boolean =>
    /[a-z]/.test(segment) && /[A-Z]/.test(segment) && /[0-9]/.test(segment);

  if (segments.length === 1) {
    return !looksGenerated(segments[0] as string);
  }

  // A second slash used to make the path unambiguous on its own. It does not:
  // `<rootDir>/K2n8Qv4xRtL9pWmZ3yBc7Hd5Fj1Ns6Ae0Ug/default.js` strips to a
  // two-segment path and rode straight through. A route segment is written to
  // be read and stays short; 16+ characters mixing all three classes is a
  // generated token wearing a path.
  //
  // The length floor is what keeps hashed build output out of this: a segment
  // like `main.a3F9x2.js` mixes classes too, and only the run length tells the
  // two apart.
  return !segments.some(
    (segment) => segment.length >= 16 && looksGenerated(segment),
  );
}

/**
 * Is this value just its own slot's name, respelled?
 *
 * `MTLS_INCOMPATIBLE_CLIENT_AUTH: 'mtls_incompatible_client_auth'` is the
 * error-code idiom every codebase writes, and the key ends in `auth`, which
 * opens the credential-context gate. The value then clears the two-class test
 * on its letters and underscores and a CVSS 9.8 finding lands on an enum. That
 * was one of the two findings in auth0/express-openid-connect.
 *
 * A secret is never its own key's name: whoever generated it did not consult
 * the variable it would be stored in. Comparing with separators and case
 * stripped covers the SCREAMING_SNAKE, kebab and camel spellings at once.
 */
function echoesItsOwnSlotName(value: string, slotName: string): boolean {
  // An empty slot name folds to '' and only a value made purely of separators
  // folds to that — and such a value is never credential-shaped.
  const fold = (text: string): string =>
    text.replace(/[-_.\s]/g, '').toLowerCase();
  return fold(value) === fold(slotName);
}

export function isSecretShaped(
  value: string,
  minLength: number,
  category?: 'password' | 'token' | 'database' | 'apikey' | 'other',
): boolean {
  if (value.length < minLength) return false;
  // Sentences and phrases are messages, never credentials.
  if (/\s/.test(value)) return false;
  // An endpoint is not a secret. Every OAuth client names its route constants
  // after the thing they reach —
  //
  //   const authPaths = { handoverToken: '/oauth2/token', hmppsToken: '/oauth/token' }
  //
  // — and the name ends in `token`, which opens the credential-context gate.
  // The value then clears the two-character-class test on its slashes and
  // digits, and a route path is reported as a CRITICAL CVSS 9.8 hard-coded
  // credential tagged SOC2 / PCI-DSS / HIPAA / GDPR. Both findings in
  // ministryofjustice/hmpps-arns-assessment-platform-ui's authentication
  // middleware were paths.
  //
  // Connection strings keep reporting: `postgres://user:pass@host` is matched
  // structurally by `looksLikeCredential` and returns before shape is ever
  // consulted, and `isUrlOrPath` rejects a URL carrying userinfo regardless.
  if (isUrlOrPath(value)) return false;
  // CSS is written to be read; see isStyleToken.
  if (isStyleToken(value)) return false;
  // A DI token name is a lookup key written to be read; see isInjectionTokenName.
  // Not when the slot's own category is `password` — see that function's note.
  if (category !== 'password' && isInjectionTokenName(value)) return false;
  // Pure word strings are identifiers / i18n keys / message constants.
  if (isNaturalWordString(value)) return false;
  if (isNamespacedKey(value) || isForeignWord(value)) return false;
  // Not for a password slot: a passphrase may be words joined by a slash.
  if (category !== 'password' && isSlashNamespacedCode(value)) return false;
  if (isTypeTag(value) || isMaskedDisplay(value)) return false;
  // A credential mixes at least two character classes, or — for single-charset
  // secrets like a 21-character lowercase blob — is long and high-entropy.
  if (classCount(charClasses(value)) >= 2) return true;
  return value.length >= 20 && shannonEntropy(value) >= 3.0;
}

/**
 * Words that only ever appear in a value a developer expects to replace.
 * Matched as whole words inside the string, so `changeme`, `change-me`,
 * `YOUR_API_KEY`, and `<your-secret-here>` are all covered.
 *
 * Fifteen English words deciding whether a finding is suppressed, so this is a
 * DEFAULT rather than a fixed surface: a house convention spelled differently
 * (`fillmein`, `nopass`) is added through `additionalPlaceholderWords`, and a
 * codebase where `sample` or `example` names a real value drops it through
 * `placeholderWords`. Neither changes that the comparison is whole-token.
 */
const DEFAULT_PLACEHOLDER_WORDS = [
  'changeme',
  'change',
  'replaceme',
  'replace',
  'yours',
  'your',
  'placeholder',
  'example',
  'sample',
  'dummy',
  'todo',
  'tbd',
  'redacted',
  'notreal',
  'xxx',
];

/**
 * True when the value is a self-evident stand-in rather than a secret.
 *
 * Three shapes, each unambiguous on its own:
 *   1. Bracketed template slots — `<your-secret-here>`, `{{API_KEY}}`,
 *      `${SECRET}`, `[token]`, `__PYTHON#%0True__`. No real credential is
 *      delimited this way, and the delimiters are what push the string past
 *      `isSecretShaped`'s two-character-class gate in the first place.
 *
 *      The dunder form is the same argument one delimiter over, and it is how
 *      code generators mark a slot they will substitute later:
 *      postmanlabs/postman-code-generators declares `trueToken`, `falseToken`
 *      and `nullToken` as `__PYTHON#%0True__` and friends, seven CWE-798
 *      findings across three of its `parseBody.js` files. The name ends in
 *      `token`, so the credential-context gate opens; the value is a sentinel
 *      the generator swaps for a Python literal.
 *   2. A placeholder word standing as its own token — `changeme`,
 *      `YOUR_API_KEY`, `example.com`. Substring matching is deliberately
 *      avoided: a real key may contain `bar` by chance.
 *   3. One character repeated — `xxxxxxxxxxxx`, `********`, `00000000`.
 *
 * Verified against benchmarks/corpus/CWE-798/safe/test-placeholder-values.js,
 * where `secret: '<your-secret-here>'` was reported at CVSS 9.8.
 */
export function isPlaceholderValue(
  value: string,
  words: ReadonlySet<string>,
): boolean {
  // A blank value needs no early exit: it matches no slot pattern, is too
  // short to be filler, and splits into no words.
  const trimmed = value.trim();

  // 1. Bracketed template slots.
  if (/^(?:<.*>|\{\{.*\}\}|\$\{.*\}|\[.*\])$/.test(trimmed)) return true;

  // The dunder form code generators use — but the delimiters alone are not
  // enough. `__.+__` would exempt `__<forty random chars>__`, suppressing a
  // real CWE-798 finding on punctuation, and would accept `__ __` as well.
  // The inner text has to look like a NAME rather than a secret, which is the
  // same question `looksRandom` already answers for the rest of this rule.
  const dunder = /^__(.+)__$/.exec(trimmed);
  if (dunder !== null) {
    const inner = dunder[1] as string;
    const candidate = inner.trim();
    // `looksRandom` alone is not enough: it needs 20 characters before it
    // consults entropy at all, so `__aaAA@123__` — a password with delimiters
    // around it — would read as a name.
    //
    // Shape cannot separate a short password from a short marker; convention
    // can. A substitution sentinel SHOUTS the language or type it stands for,
    // ahead of anything else: `__PYTHON#%0True__`, `__RUBY#%0NULL__`,
    // `__JAVA#%0nil__`. A credential is not written that way. Requiring the
    // caps run keeps postman-code-generators' seven findings suppressed and
    // reports `__aaAA@123__`, which starts lowercase.
    return /^[^A-Za-z]*[A-Z]{3,}/.test(candidate) && !looksRandom(candidate);
  }

  // 3. One character repeated (4+).
  if (trimmed.length >= 4 && new Set(trimmed).size === 1) return true;

  // 2. Placeholder word as a whole token.
  const tokens = trimmed
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return tokens.some((token) => words.has(token));
}

/**
 * ---------------------------------------------------------------------------
 * PUBLISHABLE KEYS — a key that must ship to a browser to work is not a secret
 * ---------------------------------------------------------------------------
 * Some vendor keys are *designed* to be public. A Bugsnag notifier API key, a
 * Sentry DSN, a Stripe `pk_live_`, a PostHog project key: each is compiled into
 * the client bundle of every application that uses it, is served to every
 * visitor, and is documented by its vendor as client-side. They are addresses
 * with write-only, rate-limited ingest behind them — not credentials. Rotating
 * one changes nothing about who can read your data, because nobody could.
 *
 * The pair that made this concrete, both the same 32-hex Bugsnag notifier key:
 *   - Shopify/cli `bin/update-bugsnag.js:15`      (`const apiKey = '…'`)
 *   - Shopify/cli `packages/cli-kit/src/private/node/constants.ts:83`
 *     (`export const bugsnagApiKey = '…'`)
 * The predicate at fault is `CREDENTIAL_PATTERNS.secretKey` — 32+ hex chars —
 * promoted to a finding by the identifier `apiKey`. Both signals are correct;
 * the conclusion is not. That key ships in every published copy of the Shopify
 * CLI, on npm, right now.
 *
 * THE LINE THIS DRAWS, and it is not "keys named apiKey are fine":
 *   - Publishable by VALUE — the prefix is registered to the publishable half
 *     of a key pair (`pk_`, `phc_`, a Sentry DSN). No context needed.
 *   - Publishable by VENDOR + SLOT — the file loads the vendor's SDK, or the
 *     slot names the vendor, AND the slot is the one that holds that vendor's
 *     *publishable* key. `bugsnagApiKey` qualifies; `bugsnagAuthToken` does not.
 *
 * Nothing on the secret side is weakened. `sk_live_`, `rk_live_`, `ghp_`,
 * AWS `AKIA…`, PEM private keys, JWTs and DB connection strings are vetoed by
 * value before either path is consulted, and any slot naming a secret
 * (`…secret`, `…private…`, `…password`) is vetoed by name. A vendor whose
 * publishable key is `apiKey` does not thereby make its `apiSecret` publishable.
 */

/** Value shapes that are publishable by construction — the prefix says so. */
export function isPublishableKeyValue(value: string): boolean {
  // Stripe publishable key. `sk_` (secret) and `rk_` (restricted) are NOT here:
  // https://docs.stripe.com/keys — "Publishable keys ... can be publicly
  // accessible in your web or mobile app's client-side code."
  if (/^pk_(?:live|test)_[A-Za-z0-9_-]{8,}$/.test(value)) return true;
  // PostHog project API key: written into every page that loads posthog-js.
  // `phx_` (personal) and `phs_` (secret) are NOT here.
  if (/^phc_[A-Za-z0-9]{20,}$/.test(value)) return true;
  // A Sentry DSN. The pair used to have a secret half; Sentry removed it in
  // 2016 precisely because the DSN has to reach the browser.
  if (/^https?:\/\/[A-Za-z0-9]+@[A-Za-z0-9.-]+(?::\d+)?\/\d+$/.test(value)) {
    return true;
  }
  // An EVM account address: `0x` + exactly 40 hex characters. It is the public
  // half by construction — every transaction that account has ever sent
  // publishes it, and block explorers index it. Reported at CVSS 9.8 as a
  // "Hard-coded Secret key" on shardeum/json-rpc-server `src/api.ts:1770`,
  // where `0x2041B9176A4839dAf7A4DcC6a97BA023953d9ad9` is the default `from`
  // used to simulate `eth_call`.
  //
  // The length is the whole guard, so it is exact rather than `{40,}`: an EVM
  // PRIVATE key is `0x` + 64 hex, and a transaction hash is 64 too. Neither is
  // exempted here.
  if (/^0x[A-Fa-f0-9]{40}$/.test(value)) return true;
  return false;
}

/**
 * Is this a JWT whose own claims say `role: "anon"`?
 *
 * Supabase issues one such token per project, the `anon` key, and ships it to
 * every browser: it carries no privilege beyond what row-level security grants
 * an unauthenticated caller. The role is read from the token's payload, not
 * guessed from the slot name, so a `service_role` token, a value that does not
 * decode, and a JWT with any other role keep reporting.
 */
export function isAnonRoleJwt(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload: unknown = JSON.parse(
      Buffer.from(parts[1] as string, 'base64url').toString('utf8'),
    );
    return (
      typeof payload === 'object' &&
      payload !== null &&
      (payload as { role?: unknown }).role === 'anon'
    );
  } catch {
    return false;
  }
}

/**
 * Values that are secret whatever slot they sit in. Checked before any
 * allowlist path, so no vendor context can ever exempt one.
 */
const SECRET_SIDE_VALUE =
  /^(?:sk|rk)_(?:live|test)_|^sk-[A-Za-z0-9]|^gh[pousr]_|^ph[xs]_|^sntry[su]_|^xox[baprs]-|^AKIA[0-9A-Z]{16}$|^ey[A-Za-z0-9_-]+\.ey|-----BEGIN|^(?:mysql|postgres|mongodb|redis):\/\//;

/**
 * Vendors whose primary key is designed to ship to a client.
 *
 * `slots` deliberately lists only the *publishable* slot for each vendor. Every
 * one of these vendors also issues a server-side credential — Bugsnag has a
 * personal auth token, Sentry an auth token, PostHog a personal API key — and
 * those live in differently-named slots that these patterns do not match.
 *
 * @protocol-constant Each entry restates one vendor's published contract — the
 * npm specifiers that prove their SDK is loaded, and the slot name that vendor
 * documents as safe to ship to a browser (Sentry's DSN, Segment's write key,
 * Firebase's web API key). It is a set of third-party API facts rather than a
 * word list about a domain, and it exists to close a false positive: these keys
 * ARE hard-coded in client code on purpose. A consumer who could edit it gets
 * both failure directions at once — deleting an entry re-asserts the very false
 * positive it was written to close, and adding one turns the allowlist into a
 * way to name any vendor and have a genuine server-side secret in a
 * `<vendor>Key` slot go unreported. Widening it is a change to the plugin, made
 * against the vendor's own documentation, not a consumer setting.
 */
const PUBLISHABLE_VENDORS: ReadonlyArray<{
  vendor: string;
  packages?: readonly string[];
  scopes?: readonly string[];
  /** The vendor's name as it appears inside an identifier. */
  named: RegExp;
  /** Slot names that hold this vendor's publishable key. */
  slots: RegExp;
}> = [
  {
    vendor: 'Bugsnag',
    packages: [
      'bugsnag',
      'bugsnag-js',
      'bugsnag-build-reporter',
      'bugsnag-sourcemaps',
    ],
    scopes: ['@bugsnag'],
    named: /bugsnag/,
    slots: /^(?:bugsnag)?(?:notifier)?(?:api)?key$/,
  },
  {
    vendor: 'Sentry',
    scopes: ['@sentry'],
    named: /sentry/,
    slots: /^(?:sentry)?dsn$/,
  },
  {
    vendor: 'PostHog',
    packages: ['posthog-js', 'posthog-node'],
    named: /posthog/,
    slots: /^(?:posthog)?(?:project)?(?:api)?key$/,
  },
  {
    vendor: 'Segment',
    packages: ['analytics-node'],
    scopes: ['@segment'],
    named: /segment/,
    slots: /^(?:segment)?write(?:key|token)$/,
  },
  {
    vendor: 'Amplitude',
    packages: ['amplitude-js'],
    scopes: ['@amplitude'],
    named: /amplitude/,
    slots: /^(?:amplitude)?(?:api)?key$/,
  },
  {
    vendor: 'Mixpanel',
    packages: ['mixpanel', 'mixpanel-browser'],
    named: /mixpanel/,
    slots: /^(?:mixpanel)?(?:project)?token$/,
  },
  {
    vendor: 'Firebase',
    packages: ['firebase'],
    scopes: ['@firebase'],
    named: /firebase/,
    slots: /^(?:firebase)?(?:web)?apikey$/,
  },
];

/** One module probe per vendor, built once at module load. */
const VENDOR_PROBES = PUBLISHABLE_VENDORS.map((entry) => ({
  entry,
  loadsSdk: createModuleEvidence({
    packages: entry.packages,
    scopes: entry.scopes,
  }),
}));

/**
 * The node whose name says what a literal is for: its parent, or — for an
 * array element — whatever holds the array. `const passwords = ['…']` names
 * every element.
 */
function slotOf(parent: TSESTree.Node | undefined): TSESTree.Node | undefined {
  let slot = parent;
  while (slot?.type === 'ArrayExpression') slot = slot.parent;
  return slot;
}

/**
 * The identifier a literal is being assigned to, lowercased.
 *
 * Shared by the credential-type inference and the publishable-key allowlist so
 * the two can never disagree about which name they are reading.
 */
function slotNameOf(parent: TSESTree.Node): string {
  switch (parent.type) {
    case 'VariableDeclarator':
      return parent.id.type === 'Identifier'
        ? parent.id.name.toLowerCase()
        : '';
    case 'Property': {
      // `{ password: '…' }`, `{ 'password': '…' }`, `{ ['password']: '…' }`
      // and ``{ [`password`]: '…' }`` declare the same slot. A key chosen at
      // runtime — `{ [field]: '…' }` — names no slot, exactly as `this[field]`
      // does below; reading the variable's name would be guessing.
      const named = objectKeyName(parent);
      return named === null ? '' : named.toLowerCase();
    }
    case 'AssignmentExpression': {
      // `password = '…'` and `this.password = '…'` write the same slot name.
      // `this['password'] = '…'` names it too, and a minifier writes that form.
      // A key chosen at runtime names no slot to match against the vocabulary.
      const left = parent.left;
      const named =
        left.type === 'Identifier'
          ? left.name
          : left.type === 'MemberExpression'
            ? propertyName(left)
            : null;
      return named === null ? '' : named.toLowerCase();
    }
    default:
      return '';
  }
}

/**
 * Result of credential pattern matching.
 * - `structural` matches (JWT, OAuth, AWS-key, DB connection string) are
 *   unambiguous — the string's shape only fits one purpose; report immediately.
 * - `ambiguous` matches (32+-char alphanumeric, common-password keywords) need
 *   a credential-named context to avoid firing on identifier-shaped literals.
 */
type CredentialConfidence = 'structural' | 'ambiguous';

/**
 * Check if a string literal looks like a hardcoded credential.
 * Returns `confidence: 'ambiguous'` when only a permissive pattern matched —
 * the caller MUST verify the surrounding identifier is credential-named.
 */
function looksLikeCredential(
  value: string,
  options: Required<
    Pick<
      Options,
      | 'minLength'
      | 'detectApiKeys'
      | 'detectPasswords'
      | 'detectTokens'
      | 'detectDatabaseStrings'
      | 'customPatterns'
    >
  >,
  ignorePatterns: readonly PatternTest[],
): { isCredential: boolean; type: string; confidence: CredentialConfidence } {
  const NONE = {
    isCredential: false,
    type: '',
    confidence: 'ambiguous' as const,
  };

  // Check ignore patterns first
  if (ignorePatterns.some((pattern) => pattern.test(value))) return NONE;

  // Custom patterns are user-defined → trust them, treat as structural
  for (const customPattern of options.customPatterns) {
    try {
      const regex = new RegExp(customPattern.pattern);
      if (regex.test(value)) {
        return {
          isCredential: true,
          type: customPattern.type,
          confidence: 'structural',
        };
      }
    } catch {
      // An invalid user pattern cannot match anything; try the next one.
    }
  }

  // Common-password keyword match — AMBIGUOUS. Strings like "test", "admin",
  // "guest" appear in test fixtures, error messages, and identifiers all the
  // time. The caller must verify a credential-named context.
  if (
    options.detectPasswords &&
    CREDENTIAL_PATTERNS.commonPassword.test(value)
  ) {
    return {
      isCredential: true,
      type: 'Common password',
      confidence: 'ambiguous',
    };
  }

  // Structural: DB connection strings have unambiguous shape
  // `protocol://user:pass@host` — no FP risk.
  if (
    options.detectDatabaseStrings &&
    CREDENTIAL_PATTERNS.databaseString.test(value)
  ) {
    return {
      isCredential: true,
      type: 'Database connection string',
      confidence: 'structural',
    };
  }

  if (value.length < options.minLength) return NONE;

  // Structural: JWT format (3 base64 parts dot-separated)
  if (options.detectTokens && CREDENTIAL_PATTERNS.jwtToken.test(value)) {
    return { isCredential: true, type: 'JWT token', confidence: 'structural' };
  }
  // Structural: OAuth tokens have provider prefixes (ghp_, gho_, ...)
  if (options.detectTokens && CREDENTIAL_PATTERNS.oauthToken.test(value)) {
    return {
      isCredential: true,
      type: 'OAuth token',
      confidence: 'structural',
    };
  }

  // Secret keys (base64/hex 32+) — context-required. Long base64 / hex
  // strings appear in source maps, generated IDs, hash digests; without
  // a credential-named context they're FPs. Word-shaped strings are excluded
  // outright: `experimental_onToolExecutionStart` is 33 chars of [A-Za-z_]
  // and matches the charset, but it is an identifier, not a key.
  // Structural: AWS access key has a fixed prefix
  if (options.detectApiKeys && CREDENTIAL_PATTERNS.awsAccessKey.test(value)) {
    return {
      isCredential: true,
      type: 'AWS access key',
      confidence: 'structural',
    };
  }

  // Structural: Stripe-style keys (sk_live_, sk_test_, pk_live_, pk_test_,
  // rk_live_, rk_test_) are unambiguous — the prefix is registered to
  // Stripe and never appears in unrelated contexts. Type label is kept
  // as the generic 'API key' to match existing test expectations and
  // ensure the suggestion templates remain stable for callers.
  if (
    options.detectApiKeys &&
    /^(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9_-]{16,}$/.test(value)
  ) {
    return { isCredential: true, type: 'API key', confidence: 'structural' };
  }

  // Structural by SHAPE, not by name: a long, mixed-case, digit-bearing,
  // high-entropy blob with no separators is a random secret whatever the
  // slot it sits in. This is the tier that finds the genuine 50-character
  // API secret committed in ack-nestjs-boilerplate's migration seed data —
  // and it also finds the 25-character `key:` next to it, which the old
  // name-driven logic missed because `key` was not on the allowlist.
  if (options.detectApiKeys && looksRandom(value)) {
    return {
      isCredential: true,
      type: 'Secret key',
      confidence:
        value.length >= CONTEXT_FREE_RANDOM_LENGTH ? 'structural' : 'ambiguous',
    };
  }

  if (
    CREDENTIAL_PATTERNS.secretKey.test(value) &&
    !isNaturalWordString(value)
  ) {
    return { isCredential: true, type: 'Secret key', confidence: 'ambiguous' };
  }

  // Generic 32+-char alphanumeric — AMBIGUOUS. This is the FP source on
  // vercel/ai's TS union types and error class names. Caller must verify
  // a credential-named context, and the value must not be word-shaped.
  if (
    options.detectApiKeys &&
    /^[A-Za-z0-9_-]{32,}$/.test(value) &&
    !isNaturalWordString(value)
  ) {
    return { isCredential: true, type: 'API key', confidence: 'ambiguous' };
  }

  return NONE;
}

// Note: isCredentialVariableName is reserved for future use when we want to
// check variable names in addition to values
// @coverage-note: Not currently used, reserved for future enhancement

/**
 * Wallet SDKs whose mnemonic importers take the seed phrase as argument 0.
 *
 * @protocol-constant these are module specifiers and export names of third-party wallet SDK APIs, fixed by those packages; no consumer vocabulary can change what they export.
 */
const MNEMONIC_MODULES: ReadonlySet<string> = new Set([
  'ethers',
  'viem/accounts',
  'tronweb',
]);
/**
 * Export names of the mnemonic importers above.
 *
 * @protocol-constant these are the SDKs' own export names, resolved through the module binding, not words matched against user identifiers.
 */
const MNEMONIC_IMPORTERS: ReadonlySet<string> = new Set([
  'fromPhrase',
  'fromMnemonic',
  'mnemonicToAccount',
]);

/**
 * Is this the phrase argument of a blockchain wallet's mnemonic importer
 * (`ethers.Wallet.fromPhrase`, `viem/accounts`' `mnemonicToAccount`,
 * `tronweb`'s `fromMnemonic`)? Decided by the module the callee RESOLVES to,
 * never by the spelling of the method alone.
 */
function isMnemonicPhraseArgument(
  call: TSESTree.CallExpression,
  scope: TSESLint.Scope.Scope,
): boolean {
  const bound = resolveModuleBinding(call.callee, scope);
  if (bound === undefined || !MNEMONIC_MODULES.has(bound.module)) return false;
  return MNEMONIC_IMPORTERS.has(bound.path[bound.path.length - 1] ?? '');
}

/**
 * Packages whose `secret` option signs session cookies.
 *
 * @protocol-constant npm package names whose documented options define the signing slot; they identify an API, not English words a project could extend.
 */
const SESSION_PACKAGES: ReadonlySet<string> = new Set([
  'express-session',
  'cookie-session',
  '@fastify/session',
  'fastify-session',
]);

/** Fastify loads session plugins with `fastify.register(plugin, { secret })`. */
const REGISTERED_SESSION_PACKAGES: ReadonlySet<string> = new Set([
  '@fastify/session',
  'fastify-session',
]);

/**
 * Secrets copied from a README or a tutorial into real configuration. In a session
 * middleware's signing slot these are not documentation: they are the value every
 * other deployment that copied the same line is signing with, so they are reported
 * even with `allowPlaceholders` on. Configurable through `knownSessionSecrets`. Bracketed templates (`<your-secret>`) are not
 * here and stay placeholders.
 */
const DEFAULT_KNOWN_SESSION_SECRETS: string[] = [
  'keyboard cat',
  'secret',
  'changeme',
  'change-me',
  'change_me',
  'your-secret-key',
  'your_secret_key',
  'your-secret',
  'yoursecret',
  'mysecret',
  'my-secret',
  'supersecret',
  'super-secret',
  'shhhhh',
  'session secret',
  'secret key',
];

export const noHardcodedCredentials = createRule<RuleOptions, MessageIds>({
  name: 'no-hardcoded-credentials',
  meta: {
    interop: { runtimes: ['eslint', 'oxlint'] },
    type: 'problem',
    docs: {
      url: 'https://github.com/ofri-peretz/eslint/blob/main/packages/eslint-plugin-secure-coding/docs/rules/no-hardcoded-credentials.md',
      description:
        'Detects hardcoded passwords, API keys, tokens, and other sensitive credentials',
      cwe: 'CWE-798',
      cvss: 9.8,
      confidence: 'medium',
    },
    fixable: 'code',
    hasSuggestions: true,
    messages: {
      useEnvironmentVariable: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Hard-coded Credential',
        cwe: 'CWE-798',
        description: 'Hard-coded {{credentialType}} detected',
        severity: 'CRITICAL',
        fix: 'Use environment variable: process.env.{{envVarName}} or secret management service',
        documentationLink: 'https://cwe.mitre.org/data/definitions/798.html',
      }),
      useSecretManager: formatLLMMessage({
        icon: MessageIcons.SECURITY,
        issueName: 'Use Secret Manager',
        cwe: 'CWE-798',
        description: 'Use secure secret management service',
        severity: 'HIGH',
        fix: 'Use AWS Secrets Manager, HashiCorp Vault, Azure Key Vault, or similar',
        documentationLink: 'https://cwe.mitre.org/data/definitions/798.html',
      }),
    },
    schema: [
      {
        type: 'object',
        properties: {
          credentialWords: {
            type: 'array',
            items: { type: 'string' },
            default: [...CREDENTIAL_VARIABLE_NAMES],
            description:
              'Variable and property names this project uses for a credential. REPLACES the default list.',
          },
          ignorePatterns: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description: 'Regex patterns to ignore',
          },
          allowInTests: {
            type: 'boolean',
            default: true,
            description: 'Allow credentials in test files',
          },
          minLength: {
            type: 'number',
            default: 8,
            description: 'Minimum length for credential detection',
          },
          detectApiKeys: {
            type: 'boolean',
            default: true,
            description: 'Detect API keys',
          },
          detectPasswords: {
            type: 'boolean',
            default: true,
            description: 'Detect passwords',
          },
          detectTokens: {
            type: 'boolean',
            default: true,
            description: 'Detect tokens',
          },
          detectDatabaseStrings: {
            type: 'boolean',
            default: true,
            description: 'Detect database connection strings',
          },
          customPatterns: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  description:
                    'The type of credential (e.g., "API key", "token")',
                },
                pattern: {
                  type: 'string',
                  description: 'Regex pattern to match',
                },
              },
              required: ['type', 'pattern'],
              additionalProperties: false,
            },
            default: [],
            description: 'Custom credential patterns to detect',
          },
          allowPlaceholders: {
            type: 'boolean',
            default: true,
            description:
              'Skip self-evident placeholder values (`<your-secret-here>`, `changeme`, `xxxxxxxx`)',
          },
          placeholderWords: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_PLACEHOLDER_WORDS,
            description:
              'Words that mark a value as a self-evident stand-in rather than a secret, matched as a WHOLE token inside the value and never as a substring. Replaces the built-in list. Read only when `allowPlaceholders` is true.',
          },
          additionalPlaceholderWords: {
            type: 'array',
            items: { type: 'string' },
            default: [],
            description:
              'Extra placeholder words, on top of `placeholderWords`.',
          },
          knownSessionSecrets: {
            type: 'array',
            items: { type: 'string' },
            default: DEFAULT_KNOWN_SESSION_SECRETS,
            description:
              'Secrets copied from a README or tutorial (`keyboard cat`, `changeme`) that are reported as the signing secret of a session middleware even when `allowPlaceholders` is true. Matched case-insensitively against the whole value. Replaces the built-in list.',
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignorePatterns: [],
      allowInTests: true,
      minLength: 8,
      detectApiKeys: true,
      detectPasswords: true,
      detectTokens: true,
      detectDatabaseStrings: true,
      customPatterns: [],
      allowPlaceholders: true,
      placeholderWords: DEFAULT_PLACEHOLDER_WORDS,
      additionalPlaceholderWords: [],
      knownSessionSecrets: DEFAULT_KNOWN_SESSION_SECRETS,
    },
  ],
  createOnce(context: TSESLint.RuleContext<MessageIds, RuleOptions>) {
    let credentialWords: Set<string>;
    let ignorePatterns: string[];
    let allowInTests: boolean;
    let minLength: number;
    let detectApiKeys: boolean;
    let detectPasswords: boolean;
    let detectTokens: boolean;
    let detectDatabaseStrings: boolean;
    let customPatterns: { type: string; pattern: string }[];
    let allowPlaceholders: boolean;
    let placeholderWords: string[];
    let knownSessionSecrets: string[];
    let knownSessionSecretSet: Set<string>;
    let additionalPlaceholderWords: string[];
    let placeholderWordSet: ReadonlySet<string>;
    let isTestFile: boolean;
    let compiledIgnorePatterns: ReturnType<typeof compileUserPatterns>;
    let detectionOptions: {
      minLength: number;
      detectApiKeys: boolean;
      detectPasswords: boolean;
      detectTokens: boolean;
      detectDatabaseStrings: boolean;
      customPatterns: { type: string; pattern: string }[];
    };
    let loadedVendors: ReadonlySet<string> | null;

    /**
     * Is this literal UI text that merely MENTIONS a credential?
     *
     * Consulted only for a non-structural value, and a non-structural value is
     * reported only from a credential-named slot (both report paths below
     * require `isCredentialContext`). So the only label shapes that can change
     * a verdict are the ones that coexist with such a slot — which is why the
     * function is this short:
     *
     *   { RECOVERY_TYPE_PASSWORD: 'PASSWORD' }        // value restates its key
     *   const fieldLabels = { password: '…' }         // a table of UI text
     *   const placeholder = [{ password: '…' }]       // …or a list of them
     *
     * It used to also recognise `const label = …`, `input.type = …`,
     * `setAttribute('type', …)`, `<input type="…">` and keys such as `type` or
     * `aria-label`. None of those slots is credential-named under the
     * vocabulary, so the credential gate already said no to every one of them
     * and the label check could not change an outcome. Removed rather than
     * covered with synthetic ASTs that no parser produces.
     */
    function isLabelContext(value: string, parent?: TSESTree.Node): boolean {
      if (parent?.type !== 'Property') return false;
      const key = parent.key;
      // `RECOVERY_TYPE_PASSWORD: 'PASSWORD'` — an enum whose value restates a
      // word of its own key is a label for a kind of thing, not an instance
      // of one. A real secret never spells out the name of its slot.
      const keyText = key.type === 'Identifier' ? key.name : staticString(key);
      if (
        keyText !== null &&
        keyText
          .replace(/([a-z])([A-Z])/g, '$1_$2')
          .toUpperCase()
          .split(/[^A-Z0-9]+/)
          .includes(value.toUpperCase())
      ) {
        return true;
      }
      // Otherwise the enclosing binding may say the whole table is UI text:
      // `const labels = { password: 'Enter password' }`. A Property's parent is
      // its object; arrays of such objects are walked through.
      let container: TSESTree.Node | undefined = parent.parent.parent;
      while (container?.type === 'ArrayExpression') {
        container = container.parent;
      }
      if (
        container?.type !== 'VariableDeclarator' ||
        container.id.type !== 'Identifier'
      ) {
        return false;
      }
      const name = container.id.name.toLowerCase();
      return (
        name.endsWith('label') ||
        name.endsWith('labels') ||
        name.endsWith('name') ||
        name.endsWith('placeholder')
      );
    }

    /**
     * Map a credential-context to its category so the detection-disable
     * options can gate the context-positive code path. `password` covers
     * password-like names, `token` covers JWT / OAuth / session tokens,
     * `database` covers DB connection strings, `apikey` covers API key /
     * secret-key style names. Anything else falls back to `other`, which
     * the options never gate (e.g. `credentials`, `auth`).
     */
    function inferCredentialTypeFromContext(
      // Non-optional: the sole caller only reaches here after
      // isCredentialContext(value, parent) has already returned true, which
      // requires a truthy parent.
      parent: TSESTree.Node,
    ): 'password' | 'token' | 'database' | 'apikey' | 'other' {
      // The category is read from the slot `isCredentialContext` read, array
      // elements included. Reading `parent` directly gave `const passwords =
      // ['…']` no name, so it fell to `other` and `detectPasswords: false`
      // could not silence it.
      const name = slotNameOf(slotOf(parent)!);
      // `s?`: a plural names the same credential — `passwords` is a password
      // list, as `isCredentialContext` already reads it.
      if (/(?:^|[_-])(password|passwd|pass|pwd)s?$/.test(name))
        return 'password';
      if (
        /(?:^|[_-])(token|authtoken|auth_token|accesstoken|access_token|refreshtoken|refresh_token|idtoken|id_token)s?$/.test(
          name,
        )
      )
        return 'token';
      if (
        /(?:^|[_-])(dburl|db_url|databaseurl|database_url|connectionstring|connection_string|connectionuri)s?$/.test(
          name,
        )
      )
        return 'database';
      if (
        /(?:^|[_-])(apikey|api_key|secretkey|secret_key|privatekey|private_key|secret|key|clientsecret|client_secret)s?$/.test(
          name,
        )
      )
        return 'apikey';
      return 'other';
    }

    /**
     * Returns true when the string sits in a slot that names a credential —
     * a credential-named variable, property, or assignment target, directly or
     * as an element of an array held there. Required for ambiguous matches
     * (generic 32+-char alphanumeric, common-password keywords) which would
     * otherwise fire on identifier-shaped literals (TS union types, error
     * class names, test prompts).
     */
    function isCredentialContext(
      value: string,
      parent?: TSESTree.Node,
    ): boolean {
      const slot = slotOf(parent);
      if (slot === undefined) return false;
      // The same reading of the slot's name the publishable-key allowlist and
      // the echo check use, so the three can never disagree about it.
      const name = slotNameOf(slot);

      // Bare `key` / `keys` is a WEAK credential name: it labels cache keys,
      // map keys, i18n keys and object keys far more often than API keys
      // (`const key = "memCache2"` in webpack's Compilation.js). It counts as
      // credential context only when the value is already a random blob by
      // shape — which is what makes `{ key: 'fyFGb7ywyM37TqDY8nuhAmGW5' }`
      // (ack-nestjs-boilerplate's seeded API key) reportable.
      if (name === 'key' || name === 'keys') return looksRandom(value);

      // A name ENDING in a credential word, or its plural, is that credential:
      // `adminPassword`, `githubToken`, `passwords`. An exact match is the
      // zero-length-prefix case of the same test, so it needs no check of its
      // own.
      return [...credentialWords].some(
        (word) => name.endsWith(word) || name.endsWith(`${word}s`),
      );
    }
    function vendorsInFile(): ReadonlySet<string> {
      if (loadedVendors === null) {
        const found = new Set<string>();
        for (const { entry, loadsSdk } of VENDOR_PROBES) {
          if (loadsSdk(context.sourceCode.ast)) found.add(entry.vendor);
        }
        loadedVendors = found;
      }
      return loadedVendors;
    }

    /**
     * Is this literal a sample value inside an API description?
     *
     * `example` and `examples` are the keywords OpenAPI, JSON Schema and
     * `@nestjs/swagger` decorators (`@ApiProperty({ example: '...' })`) use to
     * show a reader what a field looks like, and `.example('...')` is the Joi
     * spelling. A literal anywhere under one of them is rendered in generated
     * documentation; the field it illustrates holds a real value at run time.
     */
    function isDocumentedExample(node: TSESTree.Node): boolean {
      let child: TSESTree.Node = node;
      for (let up = node.parent; up !== undefined; up = up.parent) {
        if (
          up.type === AST_NODE_TYPES.Property &&
          up.value === child &&
          (objectKeyName(up) === 'example' || objectKeyName(up) === 'examples')
        ) {
          return true;
        }
        if (
          up.type === AST_NODE_TYPES.CallExpression &&
          up.callee.type === AST_NODE_TYPES.MemberExpression &&
          propertyName(up.callee) === 'example' &&
          up.arguments.includes(child as TSESTree.CallExpressionArgument)
        ) {
          return true;
        }
        // Only properties, objects and arrays nest inside a sample value.
        if (
          up.type !== AST_NODE_TYPES.Property &&
          up.type !== AST_NODE_TYPES.ObjectExpression &&
          up.type !== AST_NODE_TYPES.ArrayExpression
        ) {
          return false;
        }
        child = up;
      }
      return false;
    }

    /**
     * Is this value a key its vendor intends to publish?
     *
     * Two independent paths, and a veto in front of both — see the PUBLISHABLE
     * KEYS note at the top of this file.
     */
    function isPublishableKey(value: string, parent: TSESTree.Node): boolean {
      // Public by what the value itself says, ahead of the secret-side veto
      // that would otherwise match their shape.
      if (isAnonRoleJwt(value)) {
        return true;
      }
      // Secret-side by value: no vendor context can exempt these.
      if (SECRET_SIDE_VALUE.test(value)) return false;
      if (isPublishableKeyValue(value)) return true;

      const slot = slotNameOf(parent);
      // Secret-side by NAME needs no check of its own. A `SECRET_SIDE_SLOT`
      // veto (`secret|private|signing|password|…`) stood here and could never
      // fire: every `slots` pattern below is anchored at both ends and spells
      // only a publishable name, so `stripeSecretKey` or `bugsnagPrivateToken`
      // matches none of them. An empty slot matches none of them either.

      for (const { entry } of VENDOR_PROBES) {
        // The vendor is identified either by the slot naming it
        // (`bugsnagApiKey`, constants.ts:83) or by the file loading its SDK
        // (`const apiKey = …` in bin/update-bugsnag.js, which imports
        // `@bugsnag/source-maps` and `bugsnag-build-reporter`).
        if (!entry.named.test(slot) && !vendorsInFile().has(entry.vendor)) {
          continue;
        }
        if (entry.slots.test(slot)) return true;
      }
      return false;
    }

    /**
     * Which session-middleware package does this callee load?
     *
     * `session({ secret })` is a call on a name the author chose, so the NAME
     * proves nothing. What proves it is where the name comes from: an import of
     * (or `require` of) `express-session` / `cookie-session`, resolved through
     * the scope manager so a local function that merely happens to be called
     * `session` is not mistaken for the middleware.
     */
    function sessionPackageOf(
      callee: TSESTree.Node,
      from: TSESTree.Node,
    ): string | null {
      const requiredPackage = (n: TSESTree.Node | null | undefined) =>
        n?.type === 'CallExpression' &&
        n.callee.type === 'Identifier' &&
        n.callee.name === 'require' &&
        n.arguments[0]?.type === 'Literal' &&
        typeof n.arguments[0].value === 'string' &&
        SESSION_PACKAGES.has(n.arguments[0].value)
          ? (n.arguments[0].value as string)
          : null;

      // `require('express-session')({ secret })` inline.
      if (callee.type === 'CallExpression') return requiredPackage(callee);
      if (callee.type !== 'Identifier') return null;

      for (
        let scope: TSESLint.Scope.Scope | null =
          context.sourceCode.getScope(from);
        scope;
        scope = scope.upper
      ) {
        const variable = scope.set.get(callee.name);
        if (!variable) continue;
        const def = variable.defs[0];
        if (def?.type === 'ImportBinding') {
          // An ImportBinding comes from TWO declarations: `import x from 'm'`
          // (an ImportDeclaration, which has a `source`) and TypeScript's
          // `import x = require('m')` (a TSImportEqualsDeclaration, which has a
          // `moduleReference` instead and no `source` at all). Reading `.source`
          // off the second threw and ended the whole eslint run.
          const declaration = def.parent as
            | TSESTree.ImportDeclaration
            | TSESTree.TSImportEqualsDeclaration;
          const source =
            declaration.type === 'ImportDeclaration'
              ? declaration.source.value
              : declaration.moduleReference.type === 'TSExternalModuleReference'
                ? declaration.moduleReference.expression.value
                : null;
          return source !== null && SESSION_PACKAGES.has(source)
            ? source
            : null;
        }
        if (def?.type === 'Variable') {
          return requiredPackage(
            (def.node as TSESTree.VariableDeclarator).init,
          );
        }
        return null;
      }
      return null;
    }

    /**
     * Which session package receives this options object?
     *
     *   session({ secret })                       the object is the first argument
     *   const opts = { secret }; session(opts)   a const holding it, passed on
     *   fastify.register(fastifySession, { secret })   the plugin form
     */
    function sessionPackageOfOptions(
      options: TSESTree.ObjectExpression,
    ): string | null {
      const holder = options.parent;
      if (holder?.type === 'CallExpression') {
        if (holder.arguments[0] === options) {
          return sessionPackageOf(holder.callee, holder);
        }
        const plugin = holder.arguments[0];
        if (
          holder.arguments[1] === options &&
          plugin?.type === 'Identifier' &&
          holder.callee.type === 'MemberExpression' &&
          propertyName(holder.callee) === 'register'
        ) {
          const pkg = sessionPackageOf(plugin, holder);
          return pkg !== null && REGISTERED_SESSION_PACKAGES.has(pkg)
            ? pkg
            : null;
        }
        return null;
      }
      if (
        holder?.type === 'VariableDeclarator' &&
        holder.init === options &&
        holder.id.type === 'Identifier' &&
        holder.parent.kind === 'const'
      ) {
        // An identifier-named declarator declares exactly one variable.
        const [variable] = context.sourceCode.getDeclaredVariables(holder);
        // `opts.secret = process.env.S` replaces the literal before the middleware
        // sees it. A `const` binding does not freeze its properties, so any
        // property write on the binding withdraws the claim.
        const replaced = variable.references.some((reference) => {
          const member = reference.identifier.parent;
          return (
            member?.type === 'MemberExpression' &&
            member.object === reference.identifier &&
            member.parent?.type === 'AssignmentExpression' &&
            member.parent.left === member
          );
        });
        if (replaced) return null;
        for (const reference of variable.references) {
          const use = reference.identifier.parent;
          if (
            use?.type === 'CallExpression' &&
            use.arguments[0] === reference.identifier
          ) {
            const pkg = sessionPackageOf(use.callee, use);
            if (pkg !== null) return pkg;
          }
        }
      }
      return null;
    }

    /**
     * Is this literal the signing secret handed to a session middleware?
     *
     *   app.use(session({ secret: 'keyboard cat' }))
     *   app.use(cookieSession({ keys: ['a', 'b'] }))
     *
     * The rest of this rule reads the VALUE, because a name alone is a weak
     * signal. Here the slot is not a name guess: the call was resolved to the
     * package that defines `secret` as the key cookies are signed with, so any
     * literal in it is a hardcoded signing key whatever its shape. `keyboard
     * cat` is prose, and prose is exactly what the shape tests (correctly)
     * refuse everywhere else.
     *
     * `process.env.S`, config lookups and `process.env.S || 'dev'` are not
     * Literals in this slot, so they are never reached.
     */
    function isSessionSecretLiteral(
      node: TSESTree.Literal,
      parent: TSESTree.Node | undefined,
    ): boolean {
      // The literal is the VALUE, not a quoted key: `{ 'secret': … }` has a
      // string Literal for a key too.
      let held: TSESTree.Node = node;
      let property: TSESTree.Node | undefined = parent;
      if (property?.type === 'ArrayExpression') {
        held = property;
        property = property.parent;
      }
      if (property?.type !== 'Property' || property.value !== held) {
        return false;
      }
      // Every spelling of the same key: `secret`, `'secret'`, `['secret']`.
      const key = objectKeyName(property);
      if (key === null) return false;

      // A literal value can only sit in an object EXPRESSION; a pattern's values
      // are binding targets.
      const options = property.parent as TSESTree.ObjectExpression;
      const pkg = sessionPackageOfOptions(options);
      if (pkg === null) return false;
      // `keys` is how cookie-session names its signing keys; express-session has
      // no such option, so `keys` there is some other value.
      return key === 'secret' || (pkg === 'cookie-session' && key === 'keys');
    }

    function reportCredential(
      node: TSESTree.Node,
      value: string,
      credentialType: string,
      envVarName: string,
    ): void {
      context.report({
        node,
        messageId: 'useEnvironmentVariable',
        data: { credentialType, envVarName },
        suggest: [
          {
            messageId: 'useEnvironmentVariable',
            data: { envVarName, credentialType },
            fix: (fixer: TSESLint.RuleFixer) => {
              return fixer.replaceText(
                node,
                `process.env.${envVarName} || '${value}'`,
              );
            },
          },
          {
            messageId: 'useSecretManager',
            fix: (fixer: TSESLint.RuleFixer) => {
              return fixer.replaceText(
                node,
                `await getSecret('${envVarName.toLowerCase()}')`,
              );
            },
          },
        ],
      });
    }

    /**
     * Check a string literal node
     */
    function checkStringLiteral(
      node: TSESTree.Literal,
      parent?: TSESTree.Node,
    ): void {
      if (typeof node.value !== 'string') {
        return;
      }

      const value = node.value;

      // Skip if in test files and allowed
      if (isTestFile) {
        return;
      }

      // A literal handed to a session middleware as its signing secret is
      // hardcoded whatever it looks like. Placeholders and the user's ignore
      // patterns still apply: `secret: '<your-secret>'` is documentation.
      if (
        value.length > 0 &&
        isSessionSecretLiteral(node, parent) &&
        !(
          allowPlaceholders &&
          isPlaceholderValue(value, placeholderWordSet) &&
          !knownSessionSecretSet.has(value.trim().toLowerCase())
        ) &&
        !compiledIgnorePatterns.some((pattern) => pattern.test(value))
      ) {
        reportCredential(node, value, 'Session secret', 'SESSION_SECRET');
        return;
      }

      // Skip the default in `process.env.X || 'value'` / `?? 'value'` — the
      // string is only used when the env var is absent (dev-mode default). The
      // real secret lives in the environment, not the source file. `??` was
      // once reported while `||` was not; both are the same fallback.
      //
      // No `right === node` check: a literal on the LEFT is `parent.left`
      // itself, which is a Literal and fails the member-read test below.
      if (parent?.type === 'LogicalExpression' && parent.operator !== '&&') {
        const left = parent.left;
        if (
          left.type === 'MemberExpression' &&
          left.object.type === 'MemberExpression' &&
          left.object.object.type === 'Identifier' &&
          left.object.object.name === 'process' &&
          propertyName(left.object) === 'env'
        ) {
          return; // safe — fallback to process.env value
        }
      }

      // Check if it looks like a credential
      const { isCredential, type, confidence } = looksLikeCredential(
        value,
        detectionOptions,
        compiledIgnorePatterns,
      );

      // Skip if used as a UI label / HTML attribute value (form-field name,
      // type tag, ARIA label, i18n key) — these aren't credentials. Gated to
      // non-structural findings like the placeholder and enum-echo exits: the
      // label test reads the SLOT's name, and Tier 1 is reported on the value's
      // shape alone. `const label = "sk_live_…"` is a live key in a badly
      // named variable, not a label.
      if (confidence !== 'structural' && isLabelContext(value, parent)) {
        return;
      }

      // Ambiguous matches require a credential-named context to fire.
      // Without this gate the rule reports type literals, error class
      // names, and test prompts as credentials (vercel/ai had 807 such
      // FPs before the gate landed).
      let finalIsCredential = isCredential;
      let finalType = type;
      if (isCredential && confidence === 'ambiguous') {
        const inContext = isCredentialContext(value, parent);
        // A "Common password" match is ambiguous about the STRING, not the
        // slot: `password` is a weak password, but it is also the keyword a
        // route-name list uses to label the login endpoint. The generic
        // secret-shaped-blob ambiguous match has no such second life, so any
        // credential-named slot is still enough for it — but a common
        // password word needs the slot's OWN category to actually say
        // "password" (or an unclassified-but-credential-ish name like
        // `credentials`/`auth`), not merely to end in some other credential
        // word like `tokens` (#1557: `SENSITIVE_ROUTE_TOKENS = [...,
        // 'password']` is a route-name list, not a password store).
        const categoryMismatch =
          inContext &&
          type === 'Common password' &&
          !['password', 'other'].includes(
            inferCredentialTypeFromContext(parent!),
          );
        if (!inContext || categoryMismatch) {
          finalIsCredential = false;
        }
      }

      // An enum member named after itself is a code, not a credential. Gated
      // to non-structural findings for the same reason placeholders are: a JWT
      // or an `sk_live_` key keeps its shape whatever it is called.
      //
      // Held in a const, not applied once: the context-positive branch below
      // re-enables a secret-shaped value in a credential-named slot, and an
      // error code sits in exactly such a slot — suppressing here alone would
      // have been undone three conditions later.
      const echoesSlot =
        confidence !== 'structural' &&
        parent !== undefined &&
        echoesItsOwnSlotName(value, slotNameOf(parent));
      if (echoesSlot) {
        finalIsCredential = false;
      }

      // Self-evident placeholders are not secrets. Gated to non-structural
      // findings only: a JWT, an `sk_live_` key, or a DB connection string
      // keeps its shape whatever words it contains, so those still report.
      const isPlaceholder =
        allowPlaceholders && isPlaceholderValue(value, placeholderWordSet);
      if (isPlaceholder && confidence !== 'structural') {
        finalIsCredential = false;
      }

      // Context-positive: a *secret-shaped* string assigned to a
      // credential-named variable/property is a credential, even when no
      // structural pattern matches. Catches passwords like 'aaAA@123' that
      // don't fit any known key format but are clearly secrets.
      //
      // `isSecretShaped` is the load-bearing half of this condition. Without
      // it the rule fires on every string ≥ minLength that happens to sit in
      // a credential-named slot — which is how `errors: { password:
      // 'incorrectPassword' }` (an i18n error key, 5 of 10 corpus findings)
      // got reported at CVSS 9.8. The name says what the slot is for; the
      // shape says whether the value is a secret.
      //
      // The detection-disable options (detectApiKeys / detectPasswords /
      // detectTokens / detectDatabaseStrings) MUST gate this path too —
      // otherwise `{ detectPasswords: false }` silently fires on
      // `const password = "..."` because the var-name match alone
      // bypasses the option. Map the var name back to its category and
      // honour the option.
      if (
        !finalIsCredential &&
        !isPlaceholder &&
        !echoesSlot &&
        !compiledIgnorePatterns.some((pattern) => pattern.test(value)) &&
        isCredentialContext(value, parent) &&
        // isCredentialContext(value, parent) just returned true, which
        // requires a truthy parent. Computed before isSecretShaped so the
        // slot's own category can veto the DI-token exemption (#1686).
        isSecretShaped(
          value,
          detectionOptions.minLength,
          inferCredentialTypeFromContext(parent!),
        )
      ) {
        const ctxType = inferCredentialTypeFromContext(parent!);
        const optionAllows =
          (ctxType === 'password' && detectionOptions.detectPasswords) ||
          (ctxType === 'token' && detectionOptions.detectTokens) ||
          (ctxType === 'database' && detectionOptions.detectDatabaseStrings) ||
          (ctxType === 'apikey' && detectionOptions.detectApiKeys) ||
          ctxType === 'other'; // "other" credential names always honoured
        if (optionAllows) {
          finalIsCredential = true;
          finalType = type || 'Credential value';
        }
      }

      if (!finalIsCredential) {
        return;
      }

      // A key that must ship to a browser to work is not a secret. See the
      // PUBLISHABLE KEYS note above — this runs last, so the value has already
      // been judged credential-shaped and credential-named, and all this can
      // do is say "…and that is by design for this vendor".
      //
      // `parent` is optional on this signature but ESLint always sets it on a
      // Literal, so the assertion is honest and an unreachable guard would not
      // be — see the same call shape on `inferCredentialTypeFromContext`.
      if (isPublishableKey(value, parent!)) {
        return;
      }

      // A sample inside an API description is documentation, not a credential.
      if (isDocumentedExample(node)) {
        return;
      }

      // Generate environment variable name suggestion
      let envVarName = 'API_KEY';
      if (
        parent &&
        parent.type === 'Property' &&
        parent.key.type === 'Identifier'
      ) {
        const keyName = parent.key.name;
        envVarName = keyName
          .replace(/([a-z])([A-Z])/g, '$1_$2')
          .toUpperCase()
          .replace(/[^A-Z0-9_]/g, '_');
      } else if (
        parent &&
        parent.type === 'VariableDeclarator' &&
        parent.id.type === 'Identifier'
      ) {
        const varName = parent.id.name;
        envVarName = varName
          .replace(/([a-z])([A-Z])/g, '$1_$2')
          .toUpperCase()
          .replace(/[^A-Z0-9_]/g, '_');
      }

      reportCredential(node, value, finalType, envVarName);
    }

    return {
      before() {
        const options = context.options[0] || {};
        // Lower-cased once: the list is compared case-insensitively, and doing it
        // per-lookup was the shape that made the old Set awkward to replace.
        credentialWords = new Set<string>(
          (options.credentialWords ?? [...CREDENTIAL_VARIABLE_NAMES]).map((w) =>
            w.toLowerCase(),
          ),
        );
        ({
          ignorePatterns = [],
          allowInTests = true,
          minLength = 8,
          detectApiKeys = true,
          detectPasswords = true,
          detectTokens = true,
          detectDatabaseStrings = true,
          customPatterns = [],
          allowPlaceholders = true,
          placeholderWords = DEFAULT_PLACEHOLDER_WORDS,
          additionalPlaceholderWords = [],
          knownSessionSecrets = DEFAULT_KNOWN_SESSION_SECRETS,
        } = options);

        knownSessionSecretSet = new Set(
          knownSessionSecrets.map((secret) => secret.trim().toLowerCase()),
        );

        placeholderWordSet = new Set([
          ...placeholderWords,
          ...additionalPlaceholderWords,
        ]);

        const filename = context.filename;
        isTestFile =
          allowInTests && (isTestFilePath(filename) || isTestsModule(filename));

        // Compile ignore patterns to regex
        // Guarded: a user pattern reaches `new RegExp` here. Measured before this
        // change: `(a+)+$` took 45-58s on a single file, and `[` threw
        // "Invalid regular expression" out of create(), killing the whole lint
        // run rather than just this rule. compileUserPattern degrades both to a
        // substring match.
        compiledIgnorePatterns = compileUserPatterns(
          ignorePatterns as string[],
        );

        detectionOptions = {
          minLength,
          detectApiKeys,
          detectPasswords,
          detectTokens,
          detectDatabaseStrings,
          customPatterns,
        };

        /**
         * The publishable-key vendors this file loads an SDK for. Computed at most
         * once per file, and only if something already looked like a credential —
         * seven tree walks are not worth doing for a file with no findings.
         */
        loadedVendors = null;
      },
      Literal(node: TSESTree.Literal) {
        checkStringLiteral(node, node.parent);
      },

      CallExpression(node: TSESTree.CallExpression) {
        if (isTestFile) return;
        const phrase = node.arguments[0];
        if (
          phrase === undefined ||
          !isMnemonicPhraseArgument(node, context.sourceCode.getScope(node))
        )
          return;
        const value = staticString(phrase);
        if (value === null || value === '') return;
        // A phrase committed to the file is public the moment the file is: the
        // wallet it unlocks must be treated as compromised, not just moved. No
        // suggestion: `process.env.X || '<phrase>'` would keep it committed.
        context.report({
          node: phrase,
          messageId: 'useEnvironmentVariable',
          data: {
            credentialType: 'blockchain mnemonic',
            envVarName: 'WALLET_MNEMONIC',
          },
        });
      },

      TemplateLiteral(node: TSESTree.TemplateLiteral) {
        if (isTestFile) return;
        // Check template literal parts for credentials
        // Only check if there are no interpolations (static template literal)
        if (node.expressions.length === 0) {
          const fullText = node.quasis
            .map((q: TSESTree.TemplateElement) => q.value.raw)
            .join('');
          const { type, confidence } = looksLikeCredential(
            fullText,
            detectionOptions,
            compiledIgnorePatterns,
          );

          // For template literals we don't have a Literal node to pass to
          // `isCredentialContext`. Skip ambiguous matches entirely — if the
          // user really has a credential in a template literal they should
          // use a regular string anyway. (A structural match is always a
          // credential — the no-match result is 'ambiguous' — so confidence
          // alone decides.)
          if (confidence === 'structural') {
            context.report({
              node,
              messageId: 'useEnvironmentVariable',
              data: {
                credentialType: type,
                envVarName: 'API_KEY',
              },
              suggest: [
                {
                  messageId: 'useEnvironmentVariable',
                  data: { envVarName: 'API_KEY', credentialType: type },
                  fix: (fixer: TSESLint.RuleFixer) => {
                    return fixer.replaceText(
                      node,
                      `process.env.API_KEY || \`${fullText}\``,
                    );
                  },
                },
                {
                  messageId: 'useSecretManager',
                  fix: (fixer: TSESLint.RuleFixer) => {
                    return fixer.replaceText(
                      node,
                      `await getSecret('api_key')`,
                    );
                  },
                },
              ],
            });
          }
        } else {
          // For template literals with interpolations, check each quasi part
          // An empty quasi ('' between two interpolations) matches nothing,
          // so it needs no guard of its own.
          for (const quasi of node.quasis) {
            const { type, confidence } = looksLikeCredential(
              quasi.value.raw,
              detectionOptions,
              compiledIgnorePatterns,
            );

            if (confidence === 'structural') {
              // Note: Template literals with interpolations are complex to fix automatically
              // So we report the error without suggestions
              context.report({
                node: quasi,
                messageId: 'useEnvironmentVariable',
                data: {
                  credentialType: type,
                  envVarName: 'API_KEY',
                },
              });
            }
          }
        }
      },
    };
  },
});
