/**
 * The one rule for `meta.interop.runtimes`, shared by the codemod that writes
 * it, the lock that holds every rule to it, and docs/oxlint-runtimes.md.
 *
 *   - type-aware (`.agent/type-awareness-scan.tsv` status ≠ unaware)
 *     → ['eslint']: oxlint has no parser services (intent decision 4);
 *   - every case of the rule's own suite passed on oxlint's RuleTester
 *     (`.agent/oxlint-runtime-survey.json`) → ['eslint', 'oxlint'];
 *   - otherwise → ['eslint'], with the evidence as the reason.
 */
import fs from 'node:fs';
import path from 'node:path';

export interface SurveyEntry {
  cases: number;
  failed: number;
  examples: string[];
}

export interface Evidence {
  survey: { oxlint: string; rules: Record<string, SurveyEntry> };
  typeAware: Map<string, string>; // "<short>/<rule>" → TSV evidence
}

export function loadEvidence(root: string): Evidence {
  const survey = JSON.parse(
    fs.readFileSync(
      path.join(root, '.agent/oxlint-runtime-survey.json'),
      'utf8',
    ),
  ) as Evidence['survey'];
  const typeAware = new Map<string, string>();
  for (const line of fs
    .readFileSync(path.join(root, '.agent/type-awareness-scan.tsv'), 'utf8')
    .split('\n')
    .slice(1)) {
    const [plugin, rule, status, evidence = ''] = line.split('\t');
    if (plugin && rule && status && status.trim() !== 'unaware') {
      typeAware.set(`${plugin}/${rule}`, evidence.trim());
    }
  }
  return { survey, typeAware };
}

export type Runtimes = readonly ['eslint'] | readonly ['eslint', 'oxlint'];

/** `key` is `eslint-plugin-<short>/<rule>`. */
export function runtimesFor(
  evidence: Evidence,
  key: string,
): { runtimes: Runtimes; reason: string } {
  // The scan lists a namespaced rule (`react/x`) by its own name.
  const [pkg, ...path] = key.split('/');
  const rule = path.at(-1);
  const short = pkg.replace(/^eslint-plugin-/, '');
  const aware = evidence.typeAware.get(`${short}/${rule}`);
  if (aware !== undefined) {
    return {
      runtimes: ['eslint'],
      reason: `Type-aware: reads TypeScript parser services, which oxlint does not provide${aware ? ` (${aware.replace(/\s+/g, ' ').replace(/,$/, '')})` : ''}.`,
    };
  }
  const s = evidence.survey.rules[key];
  if (!s || s.cases === 0) {
    return {
      runtimes: ['eslint'],
      reason: 'No RuleTester cases to measure it on oxlint with.',
    };
  }
  if (s.failed > 0) {
    return {
      runtimes: ['eslint'],
      reason: `${s.failed} of ${s.cases} of its test cases fail on oxlint, e.g. ${(s.examples[0] ?? '').replace(/\s+/g, ' ').trim()}`,
    };
  }
  return {
    runtimes: ['eslint', 'oxlint'],
    reason: `All ${s.cases} test cases pass on oxlint.`,
  };
}

/** Every `eslint-plugin-<short>/<rule>` exported by a plugin's `rules` map, read statically. */
export async function allRuleKeys(root: string): Promise<string[]> {
  const { default: ts } = await import('typescript');
  const keys: string[] = [];
  for (const dir of fs
    .readdirSync(path.join(root, 'packages'))
    .filter((d) => d.startsWith('eslint-plugin-'))) {
    const file = path.join(root, 'packages', dir, 'src/index.ts');
    const sf = ts.createSourceFile(
      file,
      fs.readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    sf.forEachChild((statement) => {
      if (!ts.isVariableStatement(statement)) return;
      for (const d of statement.declarationList.declarations) {
        let init = d.initializer;
        while (
          init &&
          (ts.isSatisfiesExpression(init) || ts.isAsExpression(init))
        )
          init = init.expression;
        if (
          !ts.isIdentifier(d.name) ||
          d.name.text !== 'rules' ||
          !init ||
          !ts.isObjectLiteralExpression(init)
        )
          continue;
        for (const p of init.properties) {
          if (p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)))
            keys.push(`${dir}/${p.name.text}`);
        }
      }
    });
  }
  return keys.sort();
}

/** `<short>/<rule>` → oxlint built-in ID, for overlaps triaged `equivalent`. */
export function nativeEquivalents(root: string): Map<string, string> {
  const overlap = JSON.parse(
    fs.readFileSync(
      path.join(root, 'docs/oxlint-builtin-overlap.json'),
      'utf8',
    ),
  ) as { overlap: { id: string; builtin: string; verdict: string }[] };
  return new Map(
    overlap.overlap
      .filter((o) => o.verdict === 'equivalent')
      .map((o) => [o.id, o.builtin]),
  );
}

/**
 * Why a rule is ESLint-only, in one of a few classes. Type-aware and unmeasured
 * rules are classified from the evidence; a rule whose cases fail on oxlint is
 * classified by hand, from a diagnosis of its failing cases, in DIAGNOSES.
 */
export type Cause =
  | 'type-info' // needs parserServices, which oxlint does not provide
  | 'scope' // scope analysis answers differently on oxlint
  | 'ast-shape' // oxc's AST differs from typescript-estree's (null vs undefined, ranges)
  | 'unsupported-api' // a context/sourceCode API oxlint lacks or answers differently
  | 'harness' // only the test translation differs (filename, cwd), not the engine
  | 'mismatch' // a behaviour difference none of the above explains
  | 'unmeasured' // no RuleTester cases to run on oxlint
  | 'undiagnosed'; // fails on oxlint, cause not yet recorded in DIAGNOSES

export const CAUSE_LABEL: Record<Cause, string> = {
  'type-info': 'Needs type info (`parserServices`)',
  scope: 'Scope analysis differs',
  'ast-shape': "oxc's AST shape differs",
  'unsupported-api': 'Unsupported or different API',
  harness: 'Test translation only, not the engine',
  mismatch: 'Real behaviour mismatch',
  unmeasured: 'No RuleTester cases to measure',
  undiagnosed: 'Fails on oxlint, not yet diagnosed',
};

/** `<short>/<rule>` → diagnosed cause of its oxlint failures. A stale entry (the rule now passes) is ignored. */
export const DIAGNOSES: Record<string, { cause: Cause; note: string }> = {
  'conventions/filename-case': {
    cause: 'harness',
    note: "A RegExp option (`/^My/`) reaches oxlint's tester serialized, so `instanceof RegExp` fails; the rule works, the test translation loses the option",
  },
  'modularity/enforce-naming': {
    cause: 'harness',
    note: "A RegExp option (`/^My/`) reaches oxlint's tester serialized, so `instanceof RegExp` fails; the rule works, the test translation loses the option",
  },
  'conventions/no-blanket-eslint-disable': {
    cause: 'unsupported-api',
    note: 'Reports at column -1 on purpose, so the blanket directive cannot suppress its own report; oxlint rejects an out-of-range column',
  },
  'mcp-sdk-security/no-duplicate-tool-name': {
    cause: 'unsupported-api',
    note: 'Following a relative import needs `languageOptions.parser.parseForESLint` and a scope manager (`utils/module-resolver.ts`); oxlint exposes no parser, so cases that import a local module miss',
  },
  'mcp-sdk-security/no-sql-injection-in-tool': {
    cause: 'unsupported-api',
    note: 'Following a relative import needs `languageOptions.parser.parseForESLint` and a scope manager (`utils/module-resolver.ts`); oxlint exposes no parser, so cases that import a local module miss',
  },
  'mcp-sdk-security/no-ssrf-in-tool': {
    cause: 'unsupported-api',
    note: 'Following a relative import needs `languageOptions.parser.parseForESLint` and a scope manager (`utils/module-resolver.ts`); oxlint exposes no parser, so cases that import a local module miss',
  },
  'mcp-sdk-security/no-tool-description-injection': {
    cause: 'unsupported-api',
    note: 'Following a relative import needs `languageOptions.parser.parseForESLint` and a scope manager (`utils/module-resolver.ts`); oxlint exposes no parser, so cases that import a local module miss',
  },
  'mcp-sdk-security/no-unvalidated-tool-args': {
    cause: 'unsupported-api',
    note: 'Following a relative import needs `languageOptions.parser.parseForESLint` and a scope manager (`utils/module-resolver.ts`); oxlint exposes no parser, so cases that import a local module miss',
  },
  'modularity/ddd-anemic-domain-model': {
    cause: 'harness',
    note: 'The suite sets `defaultFilenames` to a domain path the rule requires; the dual tester ignores it and lints `file.ts`',
  },
  'nestjs-security/require-guards': {
    cause: 'harness',
    note: "The project scan starts at oxlint's tester cwd (`node_modules/oxlint`), finds no auth dependency there and abstains",
  },
  'postgresql-security/no-unsafe-query': {
    cause: 'ast-shape',
    note: "`member.initializer === undefined` misses oxc's `null` and the rule throws (`index.ts:1096`); a `== null` fix",
  },
  'vercel-ai-security/no-unsafe-output-handling': {
    cause: 'ast-shape',
    note: "`annotation !== undefined` misses oxc's `null` and the rule throws (`utils/sdk.ts:443`); a `!= null` fix",
  },
};

export function causeFor(evidence: Evidence, key: string): Cause | null {
  const [pkg, rule] = key.split('/');
  const short = pkg.replace(/^eslint-plugin-/, '');
  if (evidence.typeAware.has(`${short}/${rule}`)) return 'type-info';
  const s = evidence.survey.rules[key];
  if (!s || s.cases === 0) return 'unmeasured';
  if (s.failed === 0) return null;
  return DIAGNOSES[`${short}/${rule}`]?.cause ?? 'undiagnosed';
}

const pct = (n: number, d: number) =>
  d === 0 ? '–' : `${Math.floor((1000 * n) / d) / 10}%`;

/** docs/oxlint-runtimes.md, generated from the evidence. */
export async function renderReport(root: string): Promise<string> {
  const evidence = loadEvidence(root);
  // A plugin may export one rule object under two IDs; each ID is counted once.
  const keys = [...new Set(await allRuleKeys(root))];
  const rows = keys.map((key) => ({
    key,
    ...runtimesFor(evidence, key),
    cause: causeFor(evidence, key),
    survey: evidence.survey.rules[key],
  }));
  const eslintOnly = rows.filter((r) => r.runtimes.length === 1);

  const byPlugin = new Map<string, typeof rows>();
  for (const r of rows) {
    const p = r.key.split('/')[0].replace('eslint-plugin-', '');
    byPlugin.set(p, [...(byPlugin.get(p) ?? []), r]);
  }
  const sum = (rs: typeof rows, f: (r: (typeof rows)[number]) => number) =>
    rs.reduce((n, r) => n + f(r), 0);
  const pluginRow = (name: string, rs: typeof rows) => {
    const on = rs.filter((r) => r.runtimes.length === 2).length;
    const cases = sum(rs, (r) => r.survey?.cases ?? 0);
    const failed = sum(rs, (r) => r.survey?.failed ?? 0);
    return `| ${name} | ${on} / ${rs.length} | ${pct(on, rs.length)} | ${cases - failed} / ${cases} | ${pct(cases - failed, cases)} |`;
  };

  const causes = Object.keys(CAUSE_LABEL) as Cause[];
  const causeRows = causes
    .map((c) => [c, eslintOnly.filter((r) => r.cause === c).length] as const)
    .filter(([, n]) => n > 0)
    .map(([c, n]) => `| ${CAUSE_LABEL[c]} | \`${c}\` | ${n} |`);

  const ruleRows = eslintOnly.map(({ key, reason, cause, survey }) => {
    const [pkg, rule] = key.split('/');
    const short = `${pkg.replace('eslint-plugin-', '')}/${rule}`;
    const note = cause === 'type-info' ? undefined : DIAGNOSES[short]?.note;
    const why = note
      ? `${note}. ${survey!.failed} of ${survey!.cases} cases fail.`
      : reason;
    return `| \`${short}\` | \`${cause}\` | ${why.replaceAll('|', '\\|')} |`;
  });

  const doc = `# Rules that do not run on oxlint

<!-- Generated by scripts/generate-oxlint-runtimes-report.mts. Do not edit by hand. -->

Every published rule's own \`RuleTester\` suite also runs on oxlint's \`RuleTester\`
(\`oxlint/plugins-dev\`, through \`vitest.dual-rule-tester.ts\`). A rule declares \`oxlint\` in
\`meta.interop.runtimes\` only when every one of its cases passes there and it is not
type-aware. Measured on oxlint \`${evidence.survey.oxlint}\`: **${keys.length - eslintOnly.length} of ${keys.length}**
rules (${pct(keys.length - eslintOnly.length, keys.length)}) run on both engines. The ${eslintOnly.length} below run on ESLint only.
In oxlint or Vite+ they still load, but nothing guarantees they report the same findings.

This is the evidence for whether oxlint can replace ESLint as the engine for our plugins.
How the plugins load in oxlint: [docs/oxlint-integration.md](./oxlint-integration.md). The
drop-in façade gated on the same kind of parity: [ADR 0008](./adr/0008-oxlint-plugin-security-is-a-parity-gated-facade.md).

- **Baseline:** \`.agent/oxlint-runtime-survey.json\` (per rule: cases run, cases failed, first failures).
- **Re-measure:** \`npm run oxlint:runtimes:survey\`, then \`npm run oxlint:runtimes\`.
- **Gate:** a rule that declares \`oxlint\` runs its suite on oxlint on every test run, so a
  regression fails that rule's own tests; \`scripts/__tests__/interop-runtimes.lock.test.ts\`
  holds each declaration to the baseline, and \`oxlint-runtimes-report.lock.test.ts\` holds
  this page to it.

## Pass rate per plugin

Rules: those that run on both engines. Cases: the plugin's RuleTester cases that pass on
oxlint (type-aware cases and input oxc cannot parse are not run).

| Plugin | Rules on oxlint | Rules % | Cases passing | Cases % |
| :--- | ---: | ---: | ---: | ---: |
${[...byPlugin].map(([p, rs]) => pluginRow(p, rs)).join('\n')}
${pluginRow('**all**', rows)}

## Why the rest are ESLint-only

| Cause | Class | Rules |
| :--- | :--- | ---: |
${causeRows.join('\n')}

| Rule | Class | Why it is ESLint-only |
| :--- | :--- | :--- |
${ruleRows.join('\n')}
`;
  const { formatFile } = await import('./format.js');
  const out = path.join(root, 'docs', 'oxlint-runtimes.md');
  return formatFile(out, doc);
}
