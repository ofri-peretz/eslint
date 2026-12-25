// Model of eslint-plugin-modernization/prefer-array-from-async.
// Written from docs/rules/prefer-array-from-async.md: Prefer `Array.fromAsync()` over collecting a `for await` loop into an array by hand.
module prefer_array_from_async {
  type Shape = PushElement | PushAwaited | SyncLoop | TwoStatements | NonEmptyInit | LetArray | FromAsync

  pure def reports(s: Shape): bool =
    Set(PushElement, PushAwaited).contains(s)

  var shape: Shape
  var verdict: bool

  action step = {
    nondet s = Set(PushElement, PushAwaited, SyncLoop, TwoStatements, NonEmptyInit, LetArray, FromAsync).oneOf()
    all { shape' = s, verdict' = reports(s) }
  }

  action init = step
}
