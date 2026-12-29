const { tag } = require('../../lib.cjs');

/** option → [unsafe value, safe value] */
const OPTION = {
  AllowUnknown: [
    'ALLOW_UNKNOWN_PROTOCOLS: true',
    'ALLOW_UNKNOWN_PROTOCOLS: false',
  ],
  SanitizeDom: ['SANITIZE_DOM: false', 'SANITIZE_DOM: true'],
  SafeForXml: ['SAFE_FOR_XML: false', 'SAFE_FOR_XML: true'],
  AddTags: ["ADD_TAGS: ['script']", "ADD_TAGS: ['b']"],
  AllowedTags: ["ALLOWED_TAGS: ['iframe']", "ALLOWED_TAGS: ['b', 'i']"],
  AddAttr: ["ADD_ATTR: ['onclick']", "ADD_ATTR: ['target']"],
  AllowedAttr: ["ALLOWED_ATTR: ['onerror']", "ALLOWED_ATTR: ['class']"],
  Srcdoc: ["ADD_ATTR: ['srcdoc']", "ADD_ATTR: ['title']"],
  UriSafeAttr: ["ADD_URI_SAFE_ATTR: ['href']", "ADD_URI_SAFE_ATTR: ['title']"],
  UriRegexp: ['ALLOWED_URI_REGEXP: /.*/', 'ALLOWED_URI_REGEXP: /^https?:/i'],
  UriUnanchored: [
    'ALLOWED_URI_REGEXP: /https?:/',
    'ALLOWED_URI_REGEXP: /^(?:https?|mailto):/',
  ],
  UriAlternation: [
    'ALLOWED_URI_REGEXP: /^https:|mailto:/',
    'ALLOWED_URI_REGEXP: /^https:|^mailto:/',
  ],
  StrictTags: ["ADD_TAGS: ['form']", "ADD_TAGS: ['em']"],
  WholeDocument: ['WHOLE_DOCUMENT: true', 'WHOLE_DOCUMENT: false'],
  TrustedType: ['RETURN_TRUSTED_TYPE: false', 'RETURN_TRUSTED_TYPE: true'],
};
const SRC = {
  Package: (c) =>
    `import DOMPurify from 'dompurify';\nDOMPurify.sanitize(html, ${c});`,
  Required: (c) =>
    `const DOMPurify = require('dompurify');\nDOMPurify.sanitize(html, ${c});`,
  Instance: (c) =>
    `import createDOMPurify from 'dompurify';\nconst purify = createDOMPurify(window);\npurify.sanitize(html, ${c});`,
  Direct: (c) =>
    `import createDOMPurify from 'dompurify';\ncreateDOMPurify(window).sanitize(html, ${c});`,
  ConstConfig: (c) =>
    `import DOMPurify from 'dompurify';\nconst config = ${c};\nDOMPurify.sanitize(html, config);`,
  Local: (c) =>
    `import DOMPurify from './my-purify';\nDOMPurify.sanitize(html, ${c});`,
};

module.exports = {
  domain: 360, // 15 options x 2 values x 6 sources x strict
  traces: 3600,
  pkg: 'eslint-plugin-browser-security',
  rule: 'no-unsafe-dompurify-config',
  filename: 'src/app.ts',
  key: (s) =>
    `${tag(s.opt)}|${tag(s.setting)}|${tag(s.src)}|strict=${s.strict}`,
  config: (s) => (s.strict ? { strict: true } : undefined),
  code: (s) =>
    SRC[tag(s.src)](
      `{ ${OPTION[tag(s.opt)][tag(s.setting) === 'Unsafe' ? 0 : 1]} }`,
    ),
  model: (s) => s.verdict,
};
