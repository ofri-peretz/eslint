// Model of eslint-plugin-react-features/no-leaked-number-render.
// A number or bigint left of && inside a JSX expression is rendered as is; in a
// file that imports or requires react-native, a string is too. Decided by type.
// Documented as silent: unions, and anything outside a JSX expression.
module no_leaked_number_render {
  type Kind = Num | Big | Length | Str | BoolVal | Obj | Compared | Coerced | Optional
  type Env = Web | NativeImport | NativeRequire
  type Pos = Child | Chained | Ternary | Outside

  pure def reports(kind: Kind, env: Env, pos: Pos): bool =
    and {
      Set(Child, Chained).contains(pos),
      Set(Num, Big, Length).contains(kind) or (kind == Str and env != Web),
    }

  var kind: Kind
  var env: Env
  var pos: Pos
  var verdict: bool

  action step = {
    nondet kind0 = Set(Num, Big, Length, Str, BoolVal, Obj, Compared, Coerced, Optional).oneOf()
    nondet env0 = Set(Web, NativeImport, NativeRequire).oneOf()
    nondet pos0 = Set(Child, Chained, Ternary, Outside).oneOf()
    all { kind' = kind0, env' = env0, pos' = pos0, verdict' = reports(kind0, env0, pos0) }
  }

  action init = step
}
