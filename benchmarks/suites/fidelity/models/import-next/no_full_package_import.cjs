const { tag } = require('../../lib.cjs');
const { importOf, keyOf, src } = require('../../imports.cjs');

const SPEC = {
  Exact: 'big',
  Subpath: 'big/sub',
  PrefixTwin: 'bigger',
  ScopedExact: '@big/icons',
  Rambda: 'rambda',
  Validator: 'validator',
};

const line = (form, spec) => {
  const q = JSON.stringify(spec);
  if (form === 'TypeDefault') return `import type Big from ${q};`;
  if (form === 'DefaultAndNamed') return `import Big, { a } from ${q};`;
  return importOf(form, spec);
};

const only = (imports) => ({
  blockedPackages: ['big', '@big/icons'].map((name) => ({
    name,
    suggestion: 'Use subpaths',
    imports,
  })),
});

const CONFIG = {
  Builtin: undefined,
  DefaultOnly: only(['default']),
  NamespaceOnly: only(['namespace']),
  BothForms: only(['default', 'namespace']),
  Configured: {
    blockedPackages: [
      { name: 'big', suggestion: 'Use subpath imports' },
      { name: '@big/icons', suggestion: 'Import icons one by one' },
    ],
  },
  Empty: { blockedPackages: [] },
};

module.exports = {
  rule: 'no-full-package-import',
  domain: 12 * 6 * 6,
  traces: 4000,
  key: keyOf('form', 'spec', 'config'),
  config: (s) => CONFIG[tag(s.config)],
  code: (s) => src(line(tag(s.form), SPEC[tag(s.spec)])),
};
