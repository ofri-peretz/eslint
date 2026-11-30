/**
 * @fileoverview Tests for require-ws-message-authorization (CWE-639)
 *
 * The headline invalid case is the protocol-ctf ws-1 lab ("Eavesdrop"): its
 * `join` handler hands any room's history to any logged-in user, while its
 * `say` handler checks membership against `ws.user`. The fix in the valid
 * cases is the same membership check moved into `join`.
 */
import { RuleTester } from '@typescript-eslint/rule-tester';
import { describe, it, afterAll } from 'vitest';
import parser from '@typescript-eslint/parser';
import { requireWsMessageAuthorization } from './index';

RuleTester.afterAll = afterAll;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.describe = describe;

const ruleTester = new RuleTester({
  languageOptions: { parser, ecmaVersion: 2022, sourceType: 'module' },
});

const bad = [{ messageId: 'unauthorizedMessageAccess' as const }];

/** The ws-1 lab server, verbatim apart from its local imports. */
const WS1_LAB = `import { WebSocketServer } from 'ws';
import crypto from 'node:crypto';
const USERS = { guest: { password: 'guest', rooms: ['lobby'] }, alice: { password: crypto.randomUUID(), rooms: ['lobby', 'staff'] } };
const HISTORY = { lobby: [], staff: [] };
const sessions = new Map();
const wss = new WebSocketServer({ port: 41101 });
function broadcast(room, msg) {
  for (const client of wss.clients) if (client.rooms?.has(room)) client.send(JSON.stringify(msg));
}
wss.on('connection', (ws) => {
  ws.rooms = new Set();
  const send = (m) => ws.send(JSON.stringify(m));
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return send({ type: 'error', error: 'bad json' }); }
    if (msg.type === 'login') {
      const u = USERS[msg.user];
      if (!u || u.password !== msg.password) return send({ type: 'error', error: 'bad credentials' });
      const token = crypto.randomBytes(16).toString('hex');
      sessions.set(token, msg.user);
      ws.user = msg.user;
      send({ type: 'welcome', user: msg.user, token });
      return;
    }
    if (!ws.user) return send({ type: 'error', error: 'login first' });
    if (msg.type === 'rooms') return send({ type: 'rooms', rooms: USERS[ws.user].rooms });
    if (msg.type === 'join') {
      if (!HISTORY[msg.room]) return send({ type: 'error', error: 'no such room' });
      ws.rooms.add(msg.room);
      send({ type: 'joined', room: msg.room, history: HISTORY[msg.room] });
      return;
    }
    if (msg.type === 'say') {
      if (!USERS[ws.user].rooms.includes(msg.room)) return send({ type: 'error', error: 'not a member' });
      const m = { from: ws.user, text: String(msg.text).slice(0, 500) };
      HISTORY[msg.room].push(m);
      broadcast(msg.room, { type: 'message', room: msg.room, ...m });
      return;
    }
    send({ type: 'error', error: 'unknown command' });
  });
});`;

/** A ws server whose message handler runs `body` after parsing the frame into `msg`. */
const handler = (
  body: string,
  param = 'ws',
) => `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (${param}) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    ${body}
  });
});`;

describe('require-ws-message-authorization', () => {
  ruleTester.run(
    'require-ws-message-authorization',
    requireWsMessageAuthorization,
    {
      valid: [
        {
          name: 'the store access is a computed key, not a sent value',
          code: handler('send({ [HISTORY[msg.room]]: 1 });'),
        },
        {
          name: 'the store access is only a ternary test',
          code: handler("send(HISTORY[msg.room] ? 'yes' : 'no');"),
        },
        {
          name: 'the store access is only the left of ||',
          code: handler("send(HISTORY[msg.room] || 'none');"),
        },
        {
          name: 'a destructured connection parameter is not followed',
          code: handler('send(HISTORY[msg.room]);', '{ socket }'),
        },
        {
          name: 'a connection member passed as an extra listener argument',
          code: handler(
            "bus.on('message', (m) => send(HISTORY[m.room]), ws.ctx);",
          ),
        },
        {
          name: 'ws-1 fixed: join checks membership against the connection user first',
          code: WS1_LAB.replace(
            'ws.rooms.add(msg.room);',
            "if (!USERS[ws.user].rooms.includes(msg.room)) return send({ type: 'error', error: 'not a member' });\n      ws.rooms.add(msg.room);",
          ),
        },
        {
          name: 'the access sits inside an if whose test names the user and the key',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (ACL[msg.doc] === ws.user) { ws.send(DOCS[msg.doc]); }
  });
});`,
        },
        {
          name: 'a ternary guard, through a variable derived from the connection',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  const me = USERS[ws.user];
  ws.on('message', (raw) => {
    const { doc } = JSON.parse(raw);
    ws.send(me.docs.includes(doc) ? DOCS[doc] : null);
  });
});`,
        },
        {
          name: 'a guard that throws, through a helper taking both',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', function (ws) {
  ws.on('message', function (raw) {
    const msg = JSON.parse(raw);
    if (!canRead(ws.user, msg.doc)) { throw new Error('forbidden'); }
    ws.send(DOCS[msg.doc]);
  });
});`,
        },
        {
          name: 'a guard with a logical && in front of the access',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    OWNER[msg.doc] === ws.id && ws.send(DOCS[msg.doc]);
  });
});`,
        },
        {
          name: "state on the connection itself is not another user's record",
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    ws.send(ws.drafts[msg.slot]);
  });
});`,
        },
        {
          name: 'a lookup bound to a variable is not followed (the login credential check)',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    const u = USERS[msg.user];
    if (!u || u.password !== msg.password) return;
    ws.user = msg.user;
  });
});`,
        },
        {
          name: 'a key that does not come from the message',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', () => { ws.send(HISTORY[DEFAULT_ROOM]); });
});`,
        },
        {
          name: 'a connection listener on an emitter that is not a ws server',
          code: `import { Server } from 'socket.io';
const io = new Server();
io.on('connection', (socket) => {
  socket.on('message', (msg) => { socket.emit('doc', DOCS[msg.doc]); });
});`,
        },
        {
          name: 'a server not built in this file is not proven to be ws',
          code: `export function attach(wss) {
  wss.on('connection', (ws) => { ws.on('message', (m) => ws.send(DOCS[m])); });
}`,
        },
        {
          name: 'a handler passed by reference is not followed',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => { ws.on('message', onMessage); });`,
        },
        {
          name: 'a listener for another event is not a message handler',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => { ws.on('close', (code) => ws.send(DOCS[code])); });`,
        },
        {
          name: 'a guard that only checks the record exists does not count, but an existence check alone reads nothing out',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!HISTORY[msg.room]) return;
  });
});`,
        },
      ],
      invalid: [
        {
          name: 'the store access is a ternary branch',
          code: handler('send(msg.full ? HISTORY[msg.room] : null);'),
          errors: bad,
        },
        {
          name: 'the store access is spread into a template',
          code: handler('send(`${[...HISTORY[msg.room]]}`);'),
          errors: bad,
        },
        {
          name: 'ws-1 lab: join sends any room history to any logged-in user',
          code: WS1_LAB,
          errors: [{ messageId: 'unauthorizedMessageAccess', line: 30 }],
        },
        {
          name: 'an existence check on the key alone is not authorization',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!DOCS[msg.doc]) return;
    ws.send(DOCS[msg.doc]);
  });
});`,
          errors: bad,
        },
        {
          name: 'a login check that names the user but not the key is not authorization',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!ws.user) return;
    ws.send(DOCS[msg.doc]);
  });
});`,
          errors: bad,
        },
        {
          name: 'a write through a method call on the record',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.once('message', (raw) => {
    const msg = JSON.parse(raw);
    ROOMS[msg.room].push(msg.text);
  });
});`,
          errors: bad,
        },
        {
          name: 'a destructured key, a namespace import and a function handler',
          code: `import * as ws from 'ws';
const wss = new ws.WebSocketServer({ port: 1 });
wss.on('connection', function (sock) {
  sock.on('message', function (raw) {
    const { doc } = JSON.parse(raw);
    sock.send(JSON.stringify({ body: [DOCS[doc]] }));
  });
});`,
          errors: bad,
        },
        {
          name: 'the default export Server, required, with the raw buffer as key',
          code: `const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => { ws.send(\`\${DOCS[raw]}\`); });
});`,
          errors: bad,
        },
        {
          name: 'an if that guards a different key does not cover this one',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!USERS[ws.user].rooms.includes(msg.room)) return;
    ws.send(DOCS[msg.doc]);
  });
});`,
          errors: bad,
        },
        {
          name: 'a guard that does not exit does not protect what follows it',
          code: `import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 1 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (!canRead(ws.user, msg.doc)) log('denied');
    ws.send(DOCS[msg.doc]);
  });
});`,
          errors: bad,
        },
      ],
    },
  );
});
