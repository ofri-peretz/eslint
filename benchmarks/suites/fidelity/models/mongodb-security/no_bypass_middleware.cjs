const { tag, withTestFile } = require('../../lib.cjs');
const { program, RECEIVERS } = require('../../mongodb.cjs');

// `this.UserRepository`: PascalCase, but a property reached through `this`.
const recv = {
  ...RECEIVERS,
  ThisPascal: {
    head: "import mongoose from 'mongoose';",
    pre: 'export const conn = mongoose.connection;',
    cls: 'export class UserService {\n  constructor(private readonly UserRepository: any) {}\n',
    callee: (m) => `this.UserRepository.${m}`,
  },
};

const CALLS = {
  UpdateOne: (c) =>
    `${c('updateOne')}({ _id: id }, { password: req.body.password })`,
  UpdateMany: (c) => `${c('updateMany')}({ role: 'user' }, { verified: true })`,
  FindOneAndUpdate: (c) =>
    `${c('findOneAndUpdate')}({ _id: id }, { password: req.body.password })`,
  FindByIdAndUpdate: (c) =>
    `${c('findByIdAndUpdate')}(id, { password: 'newpassword' })`,
  Save: (c) =>
    `${c('findById')}(id).then((doc: any) => { doc.password = req.body.password; return doc.save(); })`,
  Create: (c) => `${c('create')}({ email: req.body.email })`,
  FindById: (c) => `${c('findById')}(id)`,
};

// The event the method itself runs, for the `OwnHook` schema.
const OWN_EVENT = {
  UpdateOne: 'updateOne',
  UpdateMany: 'updateMany',
  FindOneAndUpdate: 'findOneAndUpdate',
  FindByIdAndUpdate: 'findOneAndUpdate',
  Save: 'save',
  Create: 'save',
  FindById: 'findOne',
};

// What the schema module registers, per hook shape.
const HOOK_LINE = (hook, method) =>
  ({
    NoHook: '',
    SaveHook: "UserSchema.pre('save', function () { /* hash */ });",
    OwnHook: `UserSchema.pre('${OWN_EVENT[method]}', function () { /* audit */ });`,
    OtherWriteHook:
      "UserSchema.pre('deleteMany', function () { /* cascade */ });",
    ReadHook: "UserSchema.pre('find', function () { /* soft delete */ });",
    PluginHook: 'UserSchema.plugin(auditTrail);',
  })[hook];

const SCHEMA_MODULE = (hook, method) =>
  [
    "import { Schema } from 'mongoose';",
    'export class UserModel { email!: string }',
    'export const UserSchema = new Schema({ email: String });',
    HOOK_LINE(hook, method),
  ].join('\n') + '\n';

// A Nest service whose model class lives in a readable schema module.
const IMPORTED_HEAD = [
  "import { Injectable } from '@nestjs/common';",
  "import { InjectModel } from '@nestjs/mongoose';",
  "import { Model } from 'mongoose';",
  "import { UserModel } from './user.model';",
].join('\n');

const base = {
  rule: 'no-bypass-middleware',
  domain: 98, // 8 receivers x 7 methods + Imported x 7 methods x 6 schema hooks
  traces: 1500,
  key: (s) => `${tag(s.receiver)}|${tag(s.method)}|${tag(s.hook)}`,
  files: (s) =>
    tag(s.receiver) === 'Imported'
      ? { 'src/user.model.ts': SCHEMA_MODULE(tag(s.hook), tag(s.method)) }
      : undefined,
  code: (s) => {
    const r = tag(s.receiver);
    const body = (c) => `return ${CALLS[tag(s.method)](c)};`;
    if (r === 'Imported') {
      const c = (m) => `this.userModel.${m}`;
      return `${IMPORTED_HEAD}\n@Injectable()\nexport class UserService {\n  constructor(@InjectModel(UserModel.name) private readonly userModel: Model<UserModel>) {}\n  async handle(req: any, res: any, id: string) {\n    ${body(c)}\n  }\n}\n`;
    }
    const c = (m) => recv[r].callee(m);
    if (recv[r] === RECEIVERS[r]) return program(r, body(c));
    const R = recv[r];
    return `${R.head}\n${R.pre}\n${R.cls}  async handle(req: any, res: any, id: string) {\n    ${body(c)}\n  }\n}\n`;
  },
};

module.exports = withTestFile(base, { option: 'allowInTests', flip: false });
