const { tag } = require('../../lib.cjs');

module.exports = {
  rule: 'session-regeneration',
  domain: 32, // 4 regen x 2 values x 2 keys x 2 contexts
  traces: 800,
  key: (s) => `r=${tag(s.r)} v=${tag(s.v)} k=${tag(s.k)} c=${tag(s.c)}`,
  code: (s) => {
    const key = tag(s.k) === 'Identity' ? 'userId' : 'views';
    const value = tag(s.v) === 'Truthy' ? '1' : 'null';
    const assign = `req.session.${key} = ${value};`;
    const regen = 'req.session.regenerate(() => {});';
    const r = tag(s.r);
    const handler =
      r === 'Before'
        ? `function login(req) { ${regen} ${assign} }`
        : r === 'After'
          ? `function login(req) { ${assign} ${regen} }`
          : r === 'OtherHandler'
            ? `function other(req) { ${regen} }\nfunction login(req) { ${assign} }`
            : `function login(req) { ${assign} }`;
    return [
      tag(s.c) === 'Express'
        ? "import express from 'express';"
        : "import Koa from 'koa';",
      handler,
      '',
    ].join('\n');
  },
};
