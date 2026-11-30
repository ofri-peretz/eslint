/**
 * @fileoverview Tests for no-unanchored-ws-origin-check (CWE-1385)
 *
 * The headline invalid case is the protocol-ctf ws-2 lab ("Cross-site
 * WebSocket hijack"): its upgrade handler admits any Origin that STARTS with
 * the console's, so `https://console.corp.local.attacker.example` passes.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { noUnanchoredWsOriginCheck } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const bad = [{ messageId: 'unanchoredOriginCheck' as const }];

/** The ws-2 lab server's upgrade path, verbatim apart from its local imports. */
const WS2_LAB = `import http from 'node:http';
import { WebSocketServer } from 'ws';
const ADMIN_SESSION = 'x';
const TRUSTED_ORIGIN = /^https:\\/\\/console\\.corp\\.local/;
const server = http.createServer((req, res) => { res.end(); });
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/live') return socket.destroy();
  const origin = req.headers.origin ?? '';
  const cookie = req.headers.cookie ?? '';
  const hasSession = cookie.split(/;\\s*/).includes(\`sid=\${ADMIN_SESSION}\`);
  const fromConsole = TRUSTED_ORIGIN.test(origin);
  if (!hasSession && !fromConsole) {
    socket.write('HTTP/1.1 403 Forbidden\\r\\n\\r\\n');
    return socket.destroy();
  }
  wss.handleUpgrade(req, socket, head, (ws) => { wss.emit('connection', ws, req); });
});`;

const upgrade = (check: string) => `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  if (!(${check})) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {});
});`;

describe('no-unanchored-ws-origin-check', () => {
  ruleTester.run('no-unanchored-ws-origin-check', noUnanchoredWsOriginCheck, {
    valid: [
      ...[
        '/^https:\\/\\/a/.test(req.query.origin)',
        '/^https:\\/\\/a/.test(getReq().headers.origin)',
        '/^https:\\/\\/a/.test(x.y.headers.origin)',
        '/^https:\\/\\/a/.test(o.req.headers.origin)',
        '/^https:\\/\\/a/.test(socket.headers.origin)',
        '/^https:\\/\\/a/.test(info.origin)',
        "req.headers.origin.match('https://a')",
        'test(req.headers.origin)',
        '/^https:\\/\\/a/.test()',
        '/^https:\\/\\/a/.search(req.headers.origin)',
        '/^https:\\/\\/a\\.example\\\\$/.test(req.headers.origin)',
        '/^https:\\/\\/[a|b]\\.example$/.test(req.headers.origin)',
        'R.test(req.headers.origin)',
      ].map((check) => ({
        name: `not a finding: ${check}`,
        code: upgrade(check),
      })),
      {
        name: 'an origin more than four consts away is not followed',
        code: upgrade(
          '(() => { const a = req.headers.origin; const b = a; const c = b; const d = c; const e = d; return /^https:\\/\\/a/.test(e); })()',
        ),
      },
      {
        name: 'a request parameter of a function declaration',
        code: `function check(req) { return /^https:\\/\\/a/.test(req.headers.origin); }`,
      },
      ...[
        'new WebSocketServer({ [opt]: (info) => /^https:\\/\\/a/.test(info.origin) })',
        'new WebSocketServer({ handleProtocols: (info) => /^https:\\/\\/a/.test(info.origin) })',
        'new WebSocketServer({ verifyClient: (cb, info) => /^https:\\/\\/a/.test(info.origin) })',
        'make({ verifyClient: (info) => /^https:\\/\\/a/.test(info.origin) })',
        'new WebSocketServer(base, { verifyClient: (info) => /^https:\\/\\/a/.test(info.origin) })',
        'new Other({ verifyClient: (info) => /^https:\\/\\/a/.test(info.origin) })',
      ].map((server) => ({
        name: `not a ws verifyClient: ${server.slice(0, 40)}`,
        code: `import { WebSocketServer } from 'ws';\nconst wss = ${server};`,
      })),
      {
        name: 'ws-2 fixed: the allowlist regex is anchored at both ends',
        code: WS2_LAB.replace(
          'console\\.corp\\.local/',
          'console\\.corp\\.local$/',
        ),
      },
      {
        name: 'every alternative anchored',
        code: upgrade(
          '/^https:\\/\\/a\\.example$|^https:\\/\\/b\\.example$/.test(req.headers.origin)',
        ),
      },
      {
        name: 'one anchored group around the alternatives',
        code: upgrade(
          '/^https:\\/\\/(?:a|b)\\.example$/.test(req.headers.origin)',
        ),
      },
      {
        name: 'exact comparison',
        code: upgrade("req.headers.origin === 'https://console.example'"),
      },
      {
        name: 'a set of allowed origins',
        code: upgrade('ALLOWED.has(req.headers.origin)'),
      },
      {
        name: 'an unanchored regex on another header',
        code: upgrade('/^\\/live/.test(req.url)'),
      },
      {
        name: 'a dynamically built RegExp is not evaluated',
        code: upgrade('new RegExp(pattern).test(req.headers.origin)'),
      },
      {
        name: 'a request that is not an upgrade or ws connection',
        code: `app.get('/', (req, res) => { if (/^https:\\/\\/a\\.example/.test(req.headers.origin)) res.end(); });`,
      },
      {
        name: 'a connection listener on something that is not a ws server',
        code: `net.createServer().on('connection', (sock, req) => /^https:\\/\\/a/.test(req.headers.origin));`,
      },
      {
        name: 'an origin variable that is not a const',
        code: upgrade(
          '(() => { let o = req.headers.origin; o = clean(o); return /^https:\\/\\/a/.test(o); })()',
        ),
      },
    ],
    invalid: [
      {
        name: 'ws-2 lab: the allowlist regex has no $ anchor',
        code: WS2_LAB,
        errors: [{ messageId: 'unanchoredOriginCheck', line: 12 }],
      },
      {
        name: 'no ^ anchor: evilconsole.example passes',
        code: upgrade(
          '/https:\\/\\/console\\.example$/.test(req.headers.origin)',
        ),
        errors: bad,
      },
      {
        name: 'an escaped $ is a literal dollar, not an anchor',
        code: upgrade(
          '/^https:\\/\\/console\\.example\\$/.test(req.headers.origin)',
        ),
        errors: bad,
      },
      {
        name: 'one of the alternatives is unanchored',
        code: upgrade(
          '/^https:\\/\\/a\\.example$|^https:\\/\\/b\\.example/.test(req.headers["origin"])',
        ),
        errors: bad,
      },
      {
        name: 'String#match with the origin as receiver, optional chaining',
        code: upgrade('req.headers?.origin?.match(/^https:\\/\\/a\\.example/)'),
        errors: bad,
      },
      {
        name: 'optional call on the regex, optional origin read',
        code: upgrade('/^https:\\/\\/a/?.test((req.headers?.origin))'),
        errors: bad,
      },
      {
        name: 'RegExp#exec',
        code: upgrade('/^https:\\/\\/a\\.example/.exec(req.headers.origin)'),
        errors: bad,
      },
      {
        name: 'verifyClient reads info.origin',
        code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({
  port: 1,
  verifyClient: (info) => /^https:\\/\\/a\\.example/.test(info.origin),
});`,
        errors: bad,
      },
      {
        name: 'verifyClient reads info.req.headers.origin',
        code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({
  port: 1,
  verifyClient(info) { return /^https:\\/\\/a\\.example/.test(info.req.headers.origin); },
});`,
        errors: bad,
      },
      {
        name: 'a computed verifyClient key is the same option',
        code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ ['verifyClient']: (info) => /^https:\\/\\/a/.test(info.origin) });`,
        errors: bad,
      },
      {
        name: 'the connection request of a ws server',
        code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws, req) => {
  if (!/^https:\\/\\/a\\.example/.test(req.headers.origin)) ws.close();
});`,
        errors: bad,
      },
    ],
  });
});
