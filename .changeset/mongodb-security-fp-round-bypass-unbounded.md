---
'eslint-plugin-mongodb-security': patch
---

fix: two adoption-scan false-positive classes, read from the schema module and the filter

`no-bypass-middleware` now reads the schema module the receiver's model comes from (the import behind `@InjectModel(X.name)`, the `X` of an injected `Model<X>`, or an imported binding) and every project module that imports, and stays silent when none registers a write hook the call skips. The call's own hook is not skipped (`findByIdAndDelete` runs `pre('findOneAndDelete')`), a `find` or `count` hook is not a write hook, and `schema.plugin(...)` or a hook whose event cannot be read keeps the report. A model that cannot be traced to a readable module keeps reporting. HeyForm, which registers no hook at all: 58 findings to 2. Checkmate, which registers one: 98 to 3.

`no-unbounded-find` no longer reports a filter bounded by `_id` (`{ _id: id }`, `{ _id: { $in: ids } }`, unless a later spread can overwrite it) or a result consumed as a cursor (`.cursor()`, `.stream()`, `.eachAsync()`, `.forEach()`, `.next()`, `for await`). Per-parent lookups such as `find({ projectId })` keep reporting: how many rows a parent owns is a fact about the data, not the code.

Remaining gap: a hook registered where the model's import graph does not reach, such as `MongooseModule.forFeatureAsync({ useFactory })` in a Nest module file or a global `mongoose.plugin(...)` in bootstrap code, is not seen, so a model whose only hook lives there is no longer reported.
