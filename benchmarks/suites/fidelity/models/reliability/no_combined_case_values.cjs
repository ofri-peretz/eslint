const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../reliability.cjs');

const SWITCH = {
  Comma: ['switch (kind) {', "  case 'a', 'b':", '    return 1;', '}'],
  Or: ['switch (kind) {', "  case 'a' || 'b':", '    return 1;', '}'],
  And: ['switch (kind) {', "  case 'a' && 'b':", '    return 1;', '}'],
  Single: ['switch (kind) {', "  case 'a':", '    return 1;', '}'],
  Stacked: [
    'switch (kind) {',
    "  case 'a':",
    "  case 'b':",
    '    return 1;',
    '}',
  ],
  SwitchTrueOr: [
    'switch (true) {',
    "  case kind === 'a' || kind === 'b':",
    '    return 1;',
    '}',
  ],
};

module.exports = {
  rule: 'no-combined-case-values',
  domain: 6,
  traces: 100,
  key: keyOf('shape'),
  code: (s) =>
    `export function route(kind: string) {\n${SWITCH[tag(s.shape)].map((l) => `  ${l}`).join('\n')}\n  return 0;\n}\n`,
};
