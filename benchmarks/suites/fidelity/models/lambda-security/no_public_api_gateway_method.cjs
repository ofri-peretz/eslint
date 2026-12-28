const { tag } = require('../../lib.cjs');

module.exports = {
  domain: 32, // 2 forms x 4 authorization values x 2 verbs x 2 sources
  traces: 600,
  pkg: 'eslint-plugin-lambda-security',
  rule: 'no-public-api-gateway-method',
  filename: 'lib/api.ts',
  key: (s) => `${tag(s.form)}|${tag(s.auth)}|${tag(s.verb)}|${tag(s.src)}`,
  code: (s) => {
    const form = tag(s.form);
    const auth = tag(s.auth);
    const verb = tag(s.verb) === 'Get' ? 'GET' : 'OPTIONS';
    const from =
      tag(s.src) === 'Cdk' ? 'aws-cdk-lib/aws-apigateway' : 'other-lib';
    const value =
      auth === 'Dynamic'
        ? 'x'
        : form === 'AddMethod'
          ? `m.AuthorizationType.${auth === 'None' ? 'NONE' : 'IAM'}`
          : `'${auth === 'None' ? 'NONE' : 'AWS_IAM'}'`;
    const prop = auth === 'Absent' ? '' : `authorizationType: ${value}`;
    return [
      "import 'aws-cdk-lib';",
      `import * as m from '${from}';`,
      'declare const x: any;',
      form === 'AddMethod'
        ? `res.addMethod('${verb}', integ, { ${prop} });`
        : `new m.CfnMethod(this, 'M', { httpMethod: '${verb}', ${prop} });`,
    ].join('\n');
  },
  model: (s) => s.verdict,
};
