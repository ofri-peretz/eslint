// Model of eslint-plugin-conventions/consistent-compound-words.
// Compound words are written as one word in identifiers.
module consistent_compound_words {
  type Shape = Split | Joined | Constant | Borrowed | Suffix | Longer

  pure def reports(shape: Shape): bool =
    Set(Split, Suffix).contains(shape)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet x_shape = Set(Split, Joined, Constant, Borrowed, Suffix, Longer).oneOf()
    all { shape' = x_shape, verdict' = reports(x_shape) }
  }

  action init = step
}
