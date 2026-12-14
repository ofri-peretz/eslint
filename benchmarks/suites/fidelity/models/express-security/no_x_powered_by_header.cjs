const { tag } = require('../../lib.cjs');

const HANDLING = {
  Nothing: () => '',
  Disable: () => "app.disable('x-powered-by');",
  DisableUpper: () => "app.disable('X-Powered-By');",
  SetFalse: () => "app.set('x-powered-by', false);",
  SetTrue: () => "app.set('x-powered-by', true);",
  DisableOther: () => "app.disable('etag');",
  HelmetDefault: () => 'app.use(helmet());',
  HelmetOtherOpt: () => 'app.use(helmet({ contentSecurityPolicy: false }));',
  HelmetHidePoweredBy: () => 'app.use(helmet.hidePoweredBy());',
  HelmetXOff: () => 'app.use(helmet({ xPoweredBy: false }));',
  HelmetHideOff: () => 'app.use(helmet({ hidePoweredBy: false }));',
  OtherAppDisable: () => "other.disable('x-powered-by');",
  HelmetOtherApp: () => 'other.use(helmet());',
  HelmetInVariable: () => 'const security = helmet();\napp.use(security);',
};

module.exports = {
  rule: 'no-x-powered-by-header',
  domain: 42, // 14 handlings x 3 contexts
  traces: 1500,
  key: (s) => `handling=${tag(s.h)} ctx=${tag(s.ctx)}`,
  code: (s) => {
    const ctx = tag(s.ctx);
    const head =
      ctx === 'Require'
        ? "const express = require('express');"
        : ctx === 'NoExpress'
          ? "import Koa from 'koa';"
          : "import express from 'express';";
    const decl =
      ctx === 'NoExpress'
        ? 'const app: any = new Koa();'
        : 'const app = express();';
    return [
      head,
      "import helmet from 'helmet';",
      decl,
      ctx !== 'NoExpress' &&
      (tag(s.h) === 'OtherAppDisable' || tag(s.h) === 'HelmetOtherApp')
        ? 'const other = express();'
        : '',
      HANDLING[tag(s.h)](),
      '',
    ].join('\n');
  },
};
