// Model of eslint-plugin-mongodb-security/no-bypass-middleware (CWE-284).
// `updateOne`, `updateMany`, `findOneAndUpdate` and `findByIdAndUpdate` write
// without running `save` middleware (password hashing, auditing); `save()`,
// `create()` and reads do not bypass it. Only a receiver that is plausibly a
// Mongoose model is judged: a module-level model in any spelling (import,
// require, named, bracket), an `@InjectModel()` `this.userModel`. A generic
// `this.birdRepository`, a PascalCase property reached through `this`
// (`this.UserRepository`) and a file with no Mongo are not. The native driver
// has no middleware to bypass and is left out of the domain.
//
// Middleware is registered in the schema module, not in the service that calls
// the model. A model the file imports from a readable schema module (`Imported`)
// is judged by the hooks that module and its imports register:
//   - NoHook         no `pre`/`post` anywhere: nothing to bypass
//   - SaveHook       `pre('save')`: every write method skips it
//   - OwnHook        the hook of the very method called (`pre('updateOne')` for
//                    `updateOne`; `findByIdAndUpdate` runs `findOneAndUpdate`'s):
//                    that method runs it, nothing is skipped
//   - OtherWriteHook a write hook for a different method (a bulk-delete hook)
//   - ReadHook       `pre('find')`: a write never ran it, so it is not bypassed
//   - PluginHook     `schema.plugin(...)` installs hooks that cannot be read
// Every other receiver has no readable schema module (NA), so the model cannot
// show the call is safe and the rule keeps reporting.
module no_bypass_middleware {
  type TestCtx = Prod | TestDefault | TestFlip
  pure def exempt(t: TestCtx): bool = t == TestDefault
  var testCtx: TestCtx

  type Receiver = Model | RequireModel | NamedModel | Bracket | Nest | NoImport | Repo | ThisPascal | Imported
  type Method = UpdateOne | UpdateMany | FindOneAndUpdate | FindByIdAndUpdate | Save | Create | FindById
  type Hook = NA | NoHook | SaveHook | OwnHook | OtherWriteHook | ReadHook | PluginHook

  pure def bypasses(m: Method): bool = match m {
    | UpdateOne => true
    | UpdateMany => true
    | FindOneAndUpdate => true
    | FindByIdAndUpdate => true
    | Save => false
    | Create => false
    | FindById => false
  }

  pure def modelRecv(r: Receiver): bool = r != NoImport and r != Repo and r != ThisPascal

  // Does a readable schema module register a write hook this call skips?
  pure def skipsHook(h: Hook): bool = match h {
    | NA => true
    | NoHook => false
    | SaveHook => true
    | OwnHook => false
    | OtherWriteHook => true
    | ReadHook => false
    | PluginHook => true
  }

  pure def reports(r: Receiver, m: Method, h: Hook): bool =
    modelRecv(r) and bypasses(m) and skipsHook(h)

  var receiver: Receiver
  var method: Method
  var hook: Hook
  var verdict: bool

  action step = {
    nondet r = Set(Model, RequireModel, NamedModel, Bracket, Nest, NoImport, Repo, ThisPascal, Imported).oneOf()
    nondet m = Set(UpdateOne, UpdateMany, FindOneAndUpdate, FindByIdAndUpdate, Save, Create, FindById).oneOf()
    nondet h = Set(NA, NoHook, SaveHook, OwnHook, OtherWriteHook, ReadHook, PluginHook).oneOf()
    nondet tc = Set(Prod, TestDefault, TestFlip).oneOf()
    all {
      (r == Imported) == (h != NA),
      receiver' = r,
      method' = m,
      hook' = h,
      testCtx' = tc,
      verdict' = (reports(r, m, h) and not(exempt(tc))),
    }
  }

  action init = step
}
