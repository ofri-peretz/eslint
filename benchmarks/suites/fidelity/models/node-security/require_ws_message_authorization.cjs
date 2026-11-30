const { tag } = require('../../lib.cjs');

module.exports = {
  rule: 'require-ws-message-authorization',
  domain: 80, // 5 guards x 4 uses x 2 stores x 2 emitters
  traces: 1000,
  key: (s) => `${tag(s.guard)}|${tag(s.use)}|${tag(s.store)}|${tag(s.emitter)}`,
  config: () => undefined,
  code: (s) => {
    const rec =
      tag(s.store) === 'ServerState'
        ? 'ROOMS[msg.room]'
        : 'ws.drafts[msg.room]';
    const use = {
      Send: `ws.send(JSON.stringify(${rec}));`,
      Push: `${rec}.push(msg.text);`,
      BoundOnly: `const record = ${rec};\n    log(record);`,
      TestOnly: `if (!${rec}) return;`,
    }[tag(s.use)];
    const body = {
      NoGuard: use,
      EarlyReturn: `if (!USERS[ws.user].rooms.includes(msg.room)) return;\n    ${use}`,
      WrapIf: `if (USERS[ws.user].rooms.includes(msg.room)) {\n      ${use}\n    }`,
      ExistenceOnly: `if (!ROOMS[msg.room]) return;\n    ${use}`,
      OtherKey: `if (!USERS[ws.user].rooms.includes(msg.other)) return;\n    ${use}`,
    }[tag(s.guard)];
    const server =
      tag(s.emitter) === 'WsServer'
        ? "import { WebSocketServer } from 'ws';\nconst wss = new WebSocketServer({ port: 8080 });"
        : "import { EventEmitter } from 'node:events';\nconst wss = new EventEmitter();";
    return `${server}\ndeclare const USERS: any;\ndeclare const ROOMS: any;\ndeclare function log(x: unknown): void;\nwss.on('connection', (ws: any) => {\n  ws.on('message', (raw: any) => {\n    const msg = JSON.parse(String(raw));\n    ${body}\n  });\n});\n`;
  },
  model: (s) => s.verdict,
};
