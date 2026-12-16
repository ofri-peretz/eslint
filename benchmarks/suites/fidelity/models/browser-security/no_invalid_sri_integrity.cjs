const { createHash } = require('node:crypto');
const { tag } = require('../../lib.cjs');

const d = (alg, input = 'x') =>
  `${alg}-${createHash(alg).update(input).digest('base64')}`;
const S256 = d('sha256');
const S384 = d('sha384');
const S512 = d('sha512');

const VALUE = {
  Sha256: S256,
  Sha384: S384,
  Sha512: S512,
  Sha256Options: `${S256}?ct=application/javascript`,
  TwoValid: `${S256} ${S512}`,
  Truncated: S256.slice(0, -8),
  WrongAlgorithm: `md5-${S256.slice(7)}`,
  Sha1: 'sha1-2jmj7l5rSw0yVb/vlWAYkK/YBwk=',
  Empty: '',
  NoAlgorithm: S256.slice(7),
  OneBad: `${S256} sha384-abc`,
  WrongLength: `sha256-${S384.slice(7)}`,
  BadPadding: `${S256}=`,
};

module.exports = {
  rule: 'no-invalid-sri-integrity',
  filename: 'src/app.tsx',
  domain: 70, // 14 values x 5 hosts
  traces: 2000,
  key: (s) => `value=${tag(s.v)} host=${tag(s.h)}`,
  code: (s) => {
    const dyn = tag(s.v) === 'Dynamic';
    const lit = dyn ? 'hash' : `'${VALUE[tag(s.v)]}'`;
    const attr = dyn ? '{hash}' : `{${lit}}`;
    const host = {
      ScriptJsx: `const a = <script src="a.js" integrity=${attr} />;`,
      LinkJsx: `const a = <link rel="stylesheet" integrity=${attr} />;`,
      DivJsx: `const a = <div integrity=${attr} />;`,
      AssignProp: `el.integrity = ${lit};`,
      SetAttr: `el.setAttribute('integrity', ${lit});`,
    };
    return host[tag(s.h)] + '\n';
  },
};
