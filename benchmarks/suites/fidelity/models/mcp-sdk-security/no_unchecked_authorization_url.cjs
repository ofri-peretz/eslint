const { tag } = require('../../lib.cjs');
const { SDK, indent } = require('../../mcp-sdk.cjs');

/** Form tag -> { pre?, e }: statements, then an expression of the URL `u`. */
const FORMS = {
  Param: { e: 'u' },
  Href: { e: 'u.href' },
  ToString: { e: 'u.toString()' },
  Template: { e: '`${u}`' },
  Str: { pre: 'const s = String(u);', e: 's' },
  NewUrl: { pre: 'const v = new URL(u);', e: 'v.toString()' },
  Sanitized: { e: 'sanitizeUrl(u.toString())' },
  Literal: { e: "'https://example.com/login'" },
};

/** Sink tag -> (e) => statement. */
const SINKS = {
  Open: (e) => `await open(${e});`,
  Exec: (e) => `exec('xdg-open ' + ${e});`,
  SpawnArray: (e) => `spawn('cmd', ['/c', 'start', ${e}]);`,
  OpenExternal: (e) => `await shell.openExternal(${e});`,
  NonSink: (e) => `shell.showItemInFolder(${e});`,
  LocalOpen: (e) => `await open(${e});`,
};

/** Guard tag -> statement placed before the sink. */
const GUARDS = {
  NoGuard: '',
  ProtocolCheck: "if (u.protocol !== 'https:') throw new Error('scheme');",
  StartsWith: "if (!u.href.startsWith('https://')) throw new Error('scheme');",
  RegexTest: "if (!/^https:/.test(u.href)) throw new Error('scheme');",
  HasProtocol: "if (!ALLOWED.has(u.protocol)) throw new Error('scheme');",
  HostnameOnly: "if (u.hostname === '') throw new Error('host');",
};

module.exports = {
  rule: 'no-unchecked-authorization-url',
  // Flows: 8 forms x 6 sinks = 48. Guards: 2 forms x 6 guards = 12. Wiring: 2 forms x 2 files = 4.
  domain: 64,
  traces: 900,
  key: (s) => [s.part, s.form, s.snk, s.guard, s.file].map(tag).join('|'),
  code: (s) => {
    const form = FORMS[tag(s.form)];
    const sinkTag = tag(s.snk);
    const head = [
      tag(s.file) === 'Sdk'
        ? `import { OAuthClientProvider } from '${SDK}/client/auth.js';`
        : '',
      sinkTag === 'LocalOpen'
        ? "import open from './open';"
        : "import open from 'open';",
      "import { exec, spawn } from 'node:child_process';",
      "import { shell } from 'electron';",
      "import { sanitizeUrl } from 'strict-url-sanitise';",
      "const ALLOWED = new Set(['https:']);",
    ]
      .filter(Boolean)
      .join('\n');
    const body = [form.pre, GUARDS[tag(s.guard)], SINKS[sinkTag](form.e)]
      .filter(Boolean)
      .join('\n');
    return `${head}\nexport class Provider {\n  async redirectToAuthorization(u: URL): Promise<void> {\n${indent(body, 4)}\n  }\n}\n`;
  },
};
