const { tag } = require('../../lib.cjs');

module.exports = {
  domain: 64,
  traces: 700,
  rule: 'no-sensitive-data-exposure',
  key: (s) =>
    `${tag(s.sink)}|${tag(s.value)}|console=${s.checkConsole}|errors=${s.checkErrors}`,
  config: (s) => ({
    checkConsoleLog: s.checkConsole,
    checkErrorMessages: s.checkErrors,
  }),
  code: (s) => {
    const v = {
      Password: 'password',
      ApiKey: 'apiKey',
      AccessToken: 'accessToken',
      Descriptor: 'passwordError',
      Handle: 'tokenId',
      Neutral: 'username',
      Endpoint: 'tokenEndpoint',
      Estimate: 'tokenEstimate',
    }[tag(s.value)];
    const stmt =
      tag(s.sink) === 'ConsoleLog'
        ? `console.log('login', ${v});`
        : `throw new Error('login failed: ' + ${v});`;
    return `export function login(password: string, apiKey: string, accessToken: string, passwordError: string, tokenId: string, username: string, tokenEndpoint: string, tokenEstimate: number) {\n  ${stmt}\n}\n`;
  },
};
