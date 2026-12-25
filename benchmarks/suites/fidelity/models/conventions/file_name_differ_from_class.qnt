// Model of eslint-plugin-conventions/file-name-differ-from-class.
// A file's default export is named after the file.
module file_name_differ_from_class {
  type Shape = SameClass | OtherClass | SameFn | OtherName | Anonymous | Named

  pure def reports(shape: Shape): bool =
    Set(OtherClass, OtherName).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(SameClass, OtherClass, SameFn, OtherName, Anonymous, Named).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
