const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const INSIDE = {
  Chain: 'save().then(done)',
  Static: 'Promise.resolve(1)',
  PlainCall: 'save()',
};

module.exports = {
  rule: 'no-promise-in-callback',
  domain: 4 * 3 * 2,
  traces: 1500,
  key: keyOf('host', 'inside', 'returned'),
  code: (s) => {
    const stmt = `${tag(s.returned) === 'Ret' ? 'return ' : ''}${INSIDE[tag(s.inside)]};`;
    const host = {
      ErrFn: `function (err: Error | null, data: number) { ${stmt} }`,
      ErrorArrow: `(error: Error | null, data: number) => { ${stmt} }`,
      NoErr: `function (data: number) { ${stmt} }`,
      ThenHandler: null,
    }[tag(s.host)];
    return [
      'declare const p: Promise<number>;',
      'declare function save(): Promise<number>;',
      'declare function done(): void;',
      'declare function run(cb: (...a: any[]) => unknown): void;',
      tag(s.host) === 'ThenHandler'
        ? `p.then((err) => { ${stmt} });`
        : `run(${host});`,
      '',
    ].join('\n');
  },
};
