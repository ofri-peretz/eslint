const { tag } = require('../../lib.cjs');
const { keyOf, src } = require('../../quality.cjs');

module.exports = {
  rule: 'no-unnecessary-fetch-options',
  domain: 6,
  traces: 150,
  key: keyOf('scenario'),
  code: (s) => {
    const code = {
      DefaultMethod: src("fetch('/a', { method: 'GET' });"),
      EmptyOptions: src("fetch('/a', {});"),
      TemplateUrlDefault: src(
        'declare const id: string;',
        "fetch(`/a/${id}`, { credentials: 'same-origin' });",
      ),
      NonDefault: src("fetch('/a', { method: 'POST' });"),
      RequestObject: src(
        'declare const req: Request;',
        "fetch(req, { method: 'GET' });",
      ),
      SpreadOptions: src(
        'declare const o: object;',
        "fetch('/a', { ...o, method: 'GET' });",
      ),
    }[tag(s.scenario)];
    return code;
  },
};
