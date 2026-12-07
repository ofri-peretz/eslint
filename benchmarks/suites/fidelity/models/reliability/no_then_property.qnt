// Model of eslint-plugin-reliability/no-then-property.
// A value that defines then is treated as a promise by await. Reported: an object
// then key (plain, quoted, computed string), a class then member, an exported then,
// Object.defineProperty with then. Not reported: calling or destructuring then, a
// local then variable, another key.
module no_then_property {
  type Shape = ObjMethod | Quoted | Computed | ClassMethod | Exported | Define | Call | Destructure | Local | Other

  pure def reports(s: Shape): bool = Set(ObjMethod, Quoted, Computed, ClassMethod, Exported, Define).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(ObjMethod, Quoted, Computed, ClassMethod, Exported, Define, Call, Destructure, Local, Other).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
