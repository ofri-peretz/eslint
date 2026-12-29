const { tag } = require('../../lib.cjs');

const CALL = {
  Keys: ['keys', 'o'],
  IsArray: ['isArray', 'o'],
  Uniq: ['uniq', 'o'],
  MapArray: ['map', '[1, 2], (n) => n'],
  MapUnknown: ['map', 'o, (n) => n'],
  MapShorthand: ['map', "[1, 2], 'name'"],
  MapObject: ['map', '{ a: 1 }, (n) => n'],
  IncludesString: ['includes', "'abc', 'a'"],
  IncludesUnknown: ['includes', 'o, 1'],
  Chunk: ['chunk', 'o, 2'],
  Debounce: ['debounce', 'o, 2'],
};
const FROM = {
  Member: (m) => [`import _ from 'lodash';`, `_.${m}`],
  Named: (m) => [`import { ${m} } from 'lodash-es';`, m],
  PerMethod: (m) => [`import ${m} from 'lodash/${m}';`, m],
  Required: (m) => [`const _ = require('lodash');`, `_.${m}`],
  Underscore: (m) => [`import _ from 'underscore';`, `_.${m}`],
  Alias: (m) => [`import _ from 'lodash'; const f = _.${m};`, 'f'],
  Local: (m) => [`import _ from './utils';`, `_.${m}`],
  Fp: (m) => [`import _ from 'lodash/fp';`, `_.${m}`],
};
module.exports = {
  rule: 'prefer-native-lodash-alternative',
  domain: 88, // 8 x 11
  traces: 704,
  key: (s) => ['from', 'call'].map((k) => `${k}=${tag(s[k])}`).join(' '),
  code: (s) => {
    const [method, args] = CALL[tag(s.call)];
    const [imp, callee] = FROM[tag(s.from)](method);
    return `${imp}\nexport const r = (o) => ${callee}(${args});\n`;
  },
};
