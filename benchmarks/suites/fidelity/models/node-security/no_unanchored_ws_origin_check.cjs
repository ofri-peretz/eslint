const { tag } = require('../../lib.cjs');

const REGEX = {
  AnchoredBoth: String.raw`/^https:\/\/console\.example$/`,
  NoEnd: String.raw`/^https:\/\/console\.example/`,
  NoStart: String.raw`/https:\/\/console\.example$/`,
  OneAltUnanchored: String.raw`/^https:\/\/a\.example$|^https:\/\/b\.example/`,
  AllAltsAnchored: String.raw`/^https:\/\/a\.example$|^https:\/\/b\.example$/`,
  EscapedDollar: String.raw`/^https:\/\/console\.example\$/`,
  AnchoredGroup: String.raw`/^https:\/\/(?:a|b)\.example$/`,
};

module.exports = {
  rule: 'no-unanchored-ws-origin-check',
  domain: 126, // 6 sources x 7 regexes x 3 calls
  traces: 1500,
  key: (s) => `${tag(s.source)}|${tag(s.regex)}|${tag(s.call)}`,
  config: () => undefined,
  code: (s) => {
    const r = REGEX[tag(s.regex)];
    const check = (o) =>
      ({
        Test: `${r}.test(${o})`,
        Exec: `${r}.exec(${o}) !== null`,
        Match: `${o}.match(${r}) !== null`,
      })[tag(s.call)];
    const body = {
      UpgradeReq: `server.on('upgrade', (req: any, socket: any) => {\n  if (!(${check('req.headers.origin')})) socket.destroy();\n});`,
      WsConnectionReq: `const wss = new WebSocketServer({ port: 8080 });\nwss.on('connection', (ws: any, req: any) => {\n  if (!(${check('req.headers.origin')})) ws.close();\n});`,
      VerifyInfo: `export const wss = new WebSocketServer({\n  port: 8080,\n  verifyClient: (info: any) => ${check('info.origin')},\n});`,
      VerifyInfoReq: `export const wss = new WebSocketServer({\n  port: 8080,\n  verifyClient: (info: any) => ${check('info.req.headers.origin')},\n});`,
      HttpRequest: `server.on('request', (req: any, res: any) => {\n  if (!(${check('req.headers.origin')})) res.end();\n});`,
      NetConnection: `net.createServer().on('connection', (sock: any, req: any) => {\n  if (!(${check('req.headers.origin')})) sock.end();\n});`,
    }[tag(s.source)];
    return `import http from 'node:http';\nimport net from 'node:net';\nimport { WebSocketServer } from 'ws';\nconst server = http.createServer();\n${body}\nexport { server, net, WebSocketServer };\n`;
  },
  model: (s) => s.verdict,
};
