const { tag } = require('../../lib.cjs');
const { keyOf } = require('../../quality.cjs');
const CODE = {
  SameClass: 'export default class UserService {}',
  OtherClass: 'export default class Account {}',
  SameFn: 'export default function userService() {}',
  OtherName: 'const account = 1;\nexport default account;',
  Anonymous: 'export default class {}',
  Named: 'export class Account {}',
};

module.exports = {
  rule: 'file-name-differ-from-class',
  domain: 6,
  traces: 300,
  key: keyOf('shape'),
  filename: 'src/user-service.ts',
  code: (s) => CODE[tag(s.shape)] + '\n',
};
