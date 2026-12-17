const { tag } = require('../../lib.cjs');

const POLICY = {
  None: "default-src 'self'",
  FrameAncestors: "default-src 'self'; frame-ancestors 'none'",
  ReportUri: "default-src 'self'; report-uri /r",
  ReportTo: 'report-to csp',
  Sandbox: 'sandbox allow-scripts',
  ScriptSrc: "script-src 'self'",
  SandboxLookalike: 'sandboxed-thing x',
};

module.exports = {
  rule: 'no-ineffective-csp-directive',
  filename: 'src/app.tsx',
  domain: 48, // 8 directives x 6 hosts
  traces: 1500,
  key: (s) => `directive=${tag(s.d)} host=${tag(s.h)}`,
  code: (s) => {
    const dyn = tag(s.d) === 'Dynamic';
    const policy = dyn ? null : POLICY[tag(s.d)];
    const attr = dyn ? '{policy}' : `"${policy}"`;
    const host = {
      MetaJsx: `const a = <meta httpEquiv="Content-Security-Policy" content=${attr} />;`,
      MetaJsxReportOnly: `const a = <meta httpEquiv="Content-Security-Policy-Report-Only" content=${attr} />;`,
      MetaDom: `const m = document.createElement('meta');\nm.httpEquiv = 'Content-Security-Policy';\nm.content = ${dyn ? 'policy' : JSON.stringify(policy)};`,
      MetaSetAttribute: `m.setAttribute('http-equiv', 'Content-Security-Policy');\nm.setAttribute('content', ${dyn ? 'policy' : JSON.stringify(policy)});`,
      MetaNoEquiv: `const a = <meta name="x" content=${attr} />;`,
      DivJsx: `const a = <div httpEquiv="Content-Security-Policy" content=${attr} />;`,
    };
    return host[tag(s.h)] + '\n';
  },
};
