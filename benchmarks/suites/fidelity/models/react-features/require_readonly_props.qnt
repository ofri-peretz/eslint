// Model of eslint-plugin-react-features/require-readonly-props.
// A capitalised function declaration that returns JSX and takes one annotated
// parameter must not have a writable props member. Readonly<P>, readonly members
// and read-only mapped types pass. Documented as silent: arrows, intersections,
// unions, JSX returned only through a ternary.
module require_readonly_props {
  type Props = Iface | Inline | Mixed | Wrapped | Members | Mapped | InlineReadonly | Intersect | Union | Empty
  type Shape = Decl | Fragment | Arrow | Lowercase | NoJsx | TwoParams | Ternary

  pure def reports(props: Props, shape: Shape): bool =
    Set(Iface, Inline, Mixed).contains(props) and Set(Decl, Fragment).contains(shape)

  var props: Props
  var shape: Shape
  var verdict: bool

  action step = {
    nondet props0 = Set(Iface, Inline, Mixed, Wrapped, Members, Mapped, InlineReadonly, Intersect, Union, Empty).oneOf()
    nondet shape0 = Set(Decl, Fragment, Arrow, Lowercase, NoJsx, TwoParams, Ternary).oneOf()
    all { props' = props0, shape' = shape0, verdict' = reports(props0, shape0) }
  }

  action init = step
}
