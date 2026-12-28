// Model of eslint-plugin-reliability/no-canvas-to-image.
// A canvas encoded or read back only to be drawn again can be drawn directly.
module no_canvas_to_image {
  type Input = DataUrl | Pixels | Bracket | Direct | QrCode | Edited

  pure def reports(i: Input): bool = Set(DataUrl, Pixels, Bracket).contains(i)

  var input: Input
  var verdict: bool

  action step = {
    nondet i = Set(DataUrl, Pixels, Bracket, Direct, QrCode, Edited).oneOf()
    all { input' = i, verdict' = reports(i) }
  }

  action init = step
}
