const { tag } = require('../../lib.cjs');

const FORM = {
  Assign: "document.cookie = 'a=b';",
  WindowAssign: "window.document.cookie = 'a=b';",
  Compound: "document.cookie += '; Secure';",
  Bracket: "document['cookie'] = 'a=b';",
  Read: 'const c = document.cookie;',
  OtherObject: "const o = {}; o.cookie = 'a=b';",
  CookieStore: "cookieStore.set({ name: 'a', value: 'b' });",
  OtherKey: "document.title = 'a=b';",
};

module.exports = {
  rule: 'no-document-cookie',
  domain: 8,
  traces: 400,
  key: (s) => `form=${tag(s.f)}`,
  code: (s) => FORM[tag(s.f)] + '\n',
};
