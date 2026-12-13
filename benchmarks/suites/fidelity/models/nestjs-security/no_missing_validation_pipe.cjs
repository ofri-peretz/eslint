const { tag, withTestFile } = require('../../lib.cjs');

const TYPES = {
  DtoClass: ': CreateUserDto',
  AnyT: ': any',
  UnknownT: ': unknown',
  ObjectT: ': object',
  InlineLiteral: ': { name: string }',
  NoAnnotation: '',
};

const base = {
  rule: 'no-missing-validation-pipe',
  // route, whole-object: 2 deco x (6 types without a schema + 2 with) x 9 pipes
  // x 2 global x 2 explicit; keyed: 3 deco x 8 x 2 pipes x 2 global; NoDeco x 9
  // pipes; not a route: 1; x 2 metadata
  domain: (576 + 96 + 9 + 1) * 2,
  traces: 48000,
  key: (s) =>
    [
      'route',
      'deco',
      'paramType',
      'pipe',
      'schema',
      'globalPipe',
      'requireExplicit',
      'metadata',
    ]
      .map((k) => `${k}=${tag(s[k])}`)
      .join(' '),
  config: (s) => ({
    detectGlobalPipes: false,
    assumeGlobalPipes: s.globalPipe,
    requireExplicitPipe: s.requireExplicit,
    assumeDecoratorMetadata: tag(s.metadata) === 'MetaOn',
  }),
  // MetaOff lints inside a project whose build is plain tsc with no
  // `emitDecoratorMetadata`, so the verdict never depends on the checkout the
  // harness runs in. MetaOn needs no project: the option decides.
  files: (s) =>
    tag(s.metadata) === 'MetaOff'
      ? {
          'package.json': JSON.stringify({
            dependencies: { '@nestjs/core': '*' },
            scripts: { build: 'tsc' },
          }),
          'tsconfig.json': JSON.stringify({
            compilerOptions: { experimentalDecorators: true },
          }),
        }
      : undefined,
  code: (s) => {
    const pipe = tag(s.pipe);
    const deco = tag(s.deco);
    const pipeArg = [
      s.schema ? '{ schema: createUserSchema }' : '',
      pipe === 'ParamPipe' ? 'new ValidationPipe()' : '',
      pipe === 'SchemaParam' ? 'new StandardSchemaValidationPipe()' : '',
    ]
      .filter(Boolean)
      .join(', ');
    const DECO = {
      BodyDeco: ['Body', ''],
      QueryDeco: ['Query', ''],
      ParamKey: ['Param', "'id'"],
      QueryKey: ['Query', "'filter'"],
      BodyKey: ['Body', "'user'"],
    }[deco];
    const paramDeco = DECO
      ? `@${DECO[0]}(${[DECO[1], pipeArg].filter(Boolean).join(', ')}) `
      : '';
    const methodDecos = [
      s.route ? '@Post()' : '',
      pipe === 'HandlerNew' ? '@UsePipes(new ValidationPipe())' : '',
      pipe === 'HandlerRef' ? '@UsePipes(ValidationPipe)' : '',
      pipe === 'OtherPipe' ? '@UsePipes(new ParseIntPipe())' : '',
      pipe === 'SchemaHandler'
        ? '@UsePipes(new StandardSchemaValidationPipe())'
        : '',
    ].filter(Boolean);
    const classDecos = [
      "@Controller('users')",
      pipe === 'ClassLevel' ? '@UsePipes(new ValidationPipe())' : '',
      pipe === 'SchemaClass' ? '@UsePipes(StandardSchemaValidationPipe)' : '',
    ]
      .filter(Boolean)
      .join('\n');
    return [
      "import { Body, Controller, Param, ParseIntPipe, Post, Query, StandardSchemaValidationPipe, UsePipes, ValidationPipe } from '@nestjs/common';",
      "import { CreateUserDto, createUserSchema } from './create-user.dto';",
      classDecos,
      'export class UsersController {',
      ...methodDecos.map((d) => `  ${d}`),
      `  create(${paramDeco}dto${TYPES[tag(s.paramType)]}) { return dto; }`,
      '}',
      '',
    ].join('\n');
  },
  filename: 'src/users.controller.ts',
};

// Test-file dimension: x3 domain, see lib.cjs `withTestFile`.
module.exports = withTestFile(base, { option: 'allowInTests', flip: false });
