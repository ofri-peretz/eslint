const { tag } = require('../../lib.cjs');

module.exports = {
  rule: 'no-session-cookies-on-static-assets',
  domain: 24, // 3 orders x 2 scopes x 2 apps x 2 sources
  traces: 600,
  key: (s) => `o=${tag(s.o)} sc=${tag(s.sc)} w=${tag(s.w)} src=${tag(s.src)}`,
  code: (s) => {
    const pathed = tag(s.sc) === 'Pathed';
    const sessionApp = tag(s.w) === 'OtherApp' ? 'api' : 'app';
    const sessionLine = `${sessionApp}.use(${pathed ? "'/api', " : ''}session());`;
    const staticLine = "app.use(express.static('public'));";
    const o = tag(s.o);
    const body =
      o === 'SessionFirst'
        ? [sessionLine, staticLine]
        : o === 'StaticFirst'
          ? [staticLine, sessionLine]
          : [sessionLine];
    return [
      "import express from 'express';",
      tag(s.src) === 'Package'
        ? "import session from 'express-session';"
        : "import session from './my-session';",
      'const app = express();',
      'const api = express();',
      ...body,
      '',
    ].join('\n');
  },
};
